<?php
// Ruang panggilan konsultasi (Video Call dan Voice Call).
//
// Gambar dan suara mengalir langsung antar-browser (WebRTC), tidak lewat server
// dan tidak direkam. Server ini hanya mencatat siapa yang ada di ruang dan
// meneruskan pesan "signal" yang dibutuhkan kedua browser untuk tersambung.
//
// POST /calls/{idKonsultasi}  { action: join | poll | leave, sessionId, ... }

const CALL_METHODS = ['Video Call', 'Voice Call'];
// Peserta dianggap terputus bila tidak memberi kabar selama ini (detik).
const CALL_STALE_SECONDS = 15;
const CALL_SIGNAL_TYPES = ['offer', 'answer', 'candidate'];

// Dibuat otomatis agar database lama tidak perlu diimpor ulang.
function ensure_call_tables(): void
{
    static $ready = false;
    if ($ready) return;
    if (!query("SHOW TABLES LIKE 'call_signals'")->fetch()) {
        db()->exec("CREATE TABLE IF NOT EXISTS call_participants (
            consultation_id VARCHAR(64) NOT NULL,
            role            VARCHAR(10) NOT NULL,
            session_id      VARCHAR(64) NOT NULL,
            state           TEXT        NOT NULL,
            last_seen       DATETIME    NOT NULL,
            PRIMARY KEY (consultation_id, role)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        db()->exec("CREATE TABLE IF NOT EXISTS call_signals (
            id              BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
            consultation_id VARCHAR(64) NOT NULL,
            from_session    VARCHAR(64) NOT NULL,
            to_session      VARCHAR(64) NOT NULL,
            type            VARCHAR(10) NOT NULL,
            payload         MEDIUMTEXT  NOT NULL,
            created_at      DATETIME    NOT NULL,
            KEY idx_signal_target (to_session, id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    }
    $ready = true;
}

function handle_calls(string $method, string $consultationId): void
{
    if ($method !== 'POST') {
        throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
    }
    $me = require_user(['user', 'mitra']);
    ensure_call_tables();

    $consultation = query('SELECT * FROM consultations WHERE id = ?', [$consultationId])->fetch();
    $isParticipant = $consultation && ($me['role'] === 'mitra'
        ? $consultation['counselor_email'] === $me['email']
        : $consultation['user_id'] === $me['id']);
    if (!$isParticipant) {
        throw new ApiError('Kamu bukan peserta konsultasi ini.', 403);
    }

    $body = request_body();
    $action = (string) ($body['action'] ?? '');
    $sessionId = (string) ($body['sessionId'] ?? '');
    if (!preg_match('/^[A-Za-z0-9-]{16,64}$/', $sessionId)) {
        throw new ApiError('Sesi video call tidak valid.');
    }

    if ($action === 'leave') {
        query(
            'DELETE FROM call_participants WHERE consultation_id = ? AND role = ? AND session_id = ?',
            [$consultationId, $me['role'], $sessionId]
        );
        send_json(['ok' => true]);
    }

    if (!in_array($consultation['method'], CALL_METHODS, true)) {
        throw new ApiError('Konsultasi ini tidak memakai panggilan.', 409);
    }
    if ($consultation['status'] !== 'Dikonfirmasi') {
        throw new ApiError(
            $consultation['status'] === 'Menunggu Konfirmasi'
                ? 'Ruang panggilan dibuka setelah konselor mengonfirmasi sesi.'
                : 'Sesi konsultasi ini sudah ditutup.',
            409
        );
    }

    if ($action === 'join') {
        query('DELETE FROM call_signals WHERE created_at < UTC_TIMESTAMP() - INTERVAL 1 HOUR');
        save_call_presence($consultationId, $me['role'], $sessionId, $body['state'] ?? []);
        send_json(['iceServers' => config('ice_servers') ?? []] + call_update($consultation, $me, $sessionId, 0));
    }

    if ($action === 'poll') {
        $current = query(
            'SELECT session_id FROM call_participants WHERE consultation_id = ? AND role = ?',
            [$consultationId, $me['role']]
        )->fetchColumn();
        // Akun yang sama masuk lagi dari tab atau perangkat lain: tab terbaru yang dipakai.
        if ($current !== false && $current !== $sessionId) {
            send_json(['replaced' => true]);
        }
        save_call_presence($consultationId, $me['role'], $sessionId, $body['state'] ?? []);
        save_call_signals($consultationId, $sessionId, (array) ($body['signals'] ?? []));
        send_json(call_update($consultation, $me, $sessionId, (int) ($body['after'] ?? 0)));
    }

    throw new ApiError('Tindakan video call tidak dikenal.');
}

function save_call_presence(string $consultationId, string $role, string $sessionId, $state): void
{
    $state = (array) $state;
    $clean = [];
    foreach (['mic', 'cam', 'screen', 'hand'] as $key) {
        $clean[$key] = !empty($state[$key]);
    }
    query(
        'INSERT INTO call_participants (consultation_id, role, session_id, state, last_seen)
         VALUES (?, ?, ?, ?, UTC_TIMESTAMP())
         ON DUPLICATE KEY UPDATE session_id = VALUES(session_id), state = VALUES(state), last_seen = VALUES(last_seen)',
        [$consultationId, $role, $sessionId, json_encode($clean)]
    );
}

function save_call_signals(string $consultationId, string $sessionId, array $signals): void
{
    foreach (array_slice($signals, 0, 100) as $signal) {
        $type = $signal['type'] ?? '';
        $to = $signal['to'] ?? '';
        $payload = json_encode($signal['payload'] ?? null);
        if (!in_array($type, CALL_SIGNAL_TYPES, true) || !is_string($to) || $to === ''
            || strlen($to) > 64 || strlen($payload) > 100000) {
            throw new ApiError('Data video call tidak valid.');
        }
        query(
            'INSERT INTO call_signals (consultation_id, from_session, to_session, type, payload, created_at)
             VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())',
            [$consultationId, $sessionId, $to, $type, $payload]
        );
    }
}

// Kabar terbaru untuk satu peserta: lawan bicara, signal baru, dan pesan chat terakhir.
function call_update(array $consultation, array $me, string $sessionId, int $after): array
{
    // Signal dibaca lebih dulu: pengirimnya pasti sudah tercatat sebagai peserta.
    $signals = query(
        'SELECT id, from_session, type, payload FROM call_signals
         WHERE consultation_id = ? AND to_session = ? AND id > ? ORDER BY id',
        [$consultation['id'], $sessionId, $after]
    )->fetchAll();
    $peer = query(
        'SELECT session_id, state, last_seen < UTC_TIMESTAMP() - INTERVAL ' . CALL_STALE_SECONDS . ' SECOND AS stale
         FROM call_participants WHERE consultation_id = ? AND role <> ?',
        [$consultation['id'], $me['role']]
    )->fetch();
    $lastMessage = query(
        'SELECT id FROM chat_messages WHERE consultation_id = ? ORDER BY created_at DESC, id DESC LIMIT 1',
        [$consultation['id']]
    )->fetchColumn();

    return [
        'peer' => $peer ? [
            'sessionId' => $peer['session_id'],
            'state' => json_decode($peer['state'], true),
            'stale' => (bool) $peer['stale'],
        ] : null,
        'signals' => array_map(fn($row) => [
            'id' => (int) $row['id'],
            'from' => $row['from_session'],
            'type' => $row['type'],
            'payload' => json_decode($row['payload'], true),
        ], $signals),
        'lastMessageId' => $lastMessage ?: null,
    ];
}

// Konsultasi yang ruangnya sedang ditunggu oleh lawan bicara.
function active_calls(array $me): array
{
    if (!is_role($me, 'user', 'mitra')) return [];
    ensure_call_tables();
    $owner = $me['role'] === 'mitra' ? 'c.counselor_email = ?' : 'c.user_id = ?';
    $rows = query(
        "SELECT c.id FROM consultations c
         WHERE $owner AND c.status = 'Dikonfirmasi' AND c.id IN (
             SELECT consultation_id FROM call_participants
             WHERE role <> ? AND last_seen >= UTC_TIMESTAMP() - INTERVAL " . CALL_STALE_SECONDS . ' SECOND
         )',
        [$me['role'] === 'mitra' ? $me['email'] : $me['id'], $me['role']]
    )->fetchAll();
    return array_column($rows, 'id');
}
