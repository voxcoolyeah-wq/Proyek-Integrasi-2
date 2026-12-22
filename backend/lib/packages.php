<?php
// =========================================================
// PAKET BEBERAPA SESI (Konsultasi Khusus)
//
// Sesi pertama dibuat saat paket dibeli dan menjadi "induk" paket.
// Sesi berikutnya dijadwalkan User tanpa bayar lagi, dengan konselor yang sama.
// Sesi yang ditolak atau dibatalkan tidak mengurangi jatah.
// =========================================================

// Ditambahkan otomatis agar database lama tidak perlu diimpor ulang.
function ensure_package_columns(): void
{
    if (query("SHOW COLUMNS FROM consultations LIKE 'session_number'")->fetch()) return;

    if (add_column('special_services', 'session_count', 'INT NOT NULL DEFAULT 1')) {
        foreach (query('SELECT id, name, duration FROM special_services')->fetchAll() as $row) {
            $count = package_size_from_text($row['name'] . ' ' . $row['duration']);
            if ($count > 1) query('UPDATE special_services SET session_count = ? WHERE id = ?', [$count, $row['id']]);
        }
    }
    add_column('consultations', 'package_id', 'VARCHAR(64) NULL');
    add_column('consultations', 'package_sessions', 'INT NULL');
    add_column('consultations', 'session_number', 'INT NULL');

    // Paket yang sudah dibeli sebelum fitur ini ada ikut mendapat sisa sesinya.
    $rows = query("SELECT id, service_name, service_duration FROM consultations WHERE category = 'Khusus' AND package_id IS NULL")->fetchAll();
    foreach ($rows as $row) {
        $count = package_size_from_text($row['service_name'] . ' ' . $row['service_duration']);
        if ($count > 1) {
            query('UPDATE consultations SET package_id = id, package_sessions = ?, session_number = 1 WHERE id = ?', [$count, $row['id']]);
        }
    }
}

function package_size_from_text(string $text): int
{
    return preg_match('/(\d+)\s*sesi/i', $text, $match) ? min(12, (int) $match[1]) : 1;
}

// Hasil: true bila kolom baru saja ditambahkan.
function add_column(string $table, string $column, string $type): bool
{
    if (query("SHOW COLUMNS FROM $table LIKE '$column'")->fetch()) return false;
    try {
        db()->exec("ALTER TABLE $table ADD COLUMN $column $type");
        return true;
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0) === 1060) return false; // ditambahkan permintaan lain
        throw $e;
    }
}

// Nomor sesi paket yang sedang terpakai (tidak termasuk yang batal).
function used_session_numbers(string $packageId, string $exceptId = ''): array
{
    return array_map('intval', query(
        "SELECT session_number FROM consultations WHERE package_id = ? AND id <> ? AND status NOT IN ('Dibatalkan', 'Ditolak')",
        [$packageId, $exceptId]
    )->fetchAll(PDO::FETCH_COLUMN));
}

// Sesi batal tidak bisa diaktifkan lagi bila jatahnya sudah dijadwalkan ulang.
function require_package_room(array $item, array $old): void
{
    $closed = ['Dibatalkan', 'Ditolak'];
    if (empty($old['packageId']) || !in_array($old['status'], $closed, true) || in_array($item['status'], $closed, true)) return;
    if (count(used_session_numbers($old['packageId'], (string) $old['id'])) >= (int) $old['packageSessions']) {
        throw new ApiError('Jatah sesi paket ini sudah dijadwalkan ulang, jadi sesi lama tidak bisa diaktifkan lagi.', 409);
    }
}

// POST /packages/{idPaket}/sessions { date, time, description? }
function handle_packages(string $method, string $packageId, string $action): void
{
    if ($method !== 'POST' || $action !== 'sessions') {
        throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
    }
    $me = require_user(['user']);
    $body = request_body();
    ensure_payments_table();

    $id = in_transaction(function () use ($me, $packageId, $body) {
        // Dikunci agar dua klik bersamaan tidak melebihi jatah.
        $row = query('SELECT * FROM consultations WHERE id = ? AND package_id = id AND user_id = ? FOR UPDATE', [$packageId, $me['id']])->fetch();
        if (!$row) throw new ApiError('Paket tidak ditemukan.', 404);
        $total = (int) $row['package_sessions'];
        $free = array_diff(range(1, $total), used_session_numbers($packageId));
        if (!$free) throw new ApiError('Semua sesi di paket ini sudah dijadwalkan.', 409);

        $item = new_consultation($me, [
            'counselorEmail' => $row['counselor_email'],
            'date' => $body['date'] ?? '',
            'time' => $body['time'] ?? '',
            'method' => $row['method'],
            'topic' => $row['topic'],
            'description' => mb_substr(trim((string) ($body['description'] ?? '')), 0, 800) ?: $row['description'],
            'screening' => json_decode((string) $row['screening'], true),
        ]);
        return insert_paid_item('consultations', $me, array_merge($item, [
            'category' => 'Khusus',
            'serviceId' => $row['service_id'],
            'serviceName' => $row['service_name'],
            'serviceDuration' => $row['service_duration'],
            'price' => 0,
            'paymentMethod' => 'Termasuk paket',
            'paymentStatus' => 'Lunas',
            'packageId' => $packageId,
            'packageSessions' => $total,
            'sessionNumber' => min($free),
        ]));
    });
    send_json(find_item('consultations', $me, $id), 201);
}
