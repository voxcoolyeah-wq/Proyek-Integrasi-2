<?php
// =========================================================
// PENGINGAT UNTUK USER
//
// Pengingat tidak disimpan satu per satu. Setiap kali diminta, daftar ini
// dihitung dari data yang sudah ada (konsultasi, mood, refleksi, langganan,
// tagihan), sehingga selalu cocok dengan keadaan terbaru.
// Yang disimpan hanya pengaturan User dan tanda "sudah dibaca".
// Semua jam memakai WIB.
// =========================================================

const REMINDER_DEFAULTS = [
    ['id' => 'consultation', 'enabled' => true],
    ['id' => 'mood', 'enabled' => true, 'time' => '19:00'],
    ['id' => 'assessment', 'enabled' => true],
    ['id' => 'payment', 'enabled' => true],
];
const ASSESSMENT_EVERY_DAYS = 7;
const SUBSCRIPTION_REMIND_DAYS = 7;
const PAYMENT_REMIND_AFTER_MINUTES = 10;

// Dibuat otomatis agar database lama tidak perlu diimpor ulang.
function ensure_reminder_tables(): void
{
    static $ready = false;
    if ($ready) return;
    if (!query("SHOW TABLES LIKE 'reminder_reads'")->fetch()) {
        db()->exec("CREATE TABLE IF NOT EXISTS reminder_settings (
            user_id  VARCHAR(64) NOT NULL PRIMARY KEY,
            settings TEXT        NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        db()->exec("CREATE TABLE IF NOT EXISTS reminder_reads (
            user_id      VARCHAR(64)  NOT NULL,
            reminder_key VARCHAR(160) NOT NULL,
            read_at      DATETIME     NOT NULL,
            PRIMARY KEY (user_id, reminder_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    }
    $ready = true;
}

function handle_reminders(string $method, ?string $action): void
{
    $me = require_user(['user']);

    // GET /reminders
    if ($method === 'GET' && $action === null) {
        send_json(['reminders' => list_reminders($me), 'reminderSettings' => reminder_settings($me)]);
    }
    // PUT /reminders/settings { settings: [{ id, enabled, time? }] }
    if ($method === 'PUT' && $action === 'settings') {
        save_reminder_settings($me, (array) (request_body()['settings'] ?? []));
        send_json(['reminders' => list_reminders($me), 'reminderSettings' => reminder_settings($me)]);
    }
    // PUT /reminders/read { ids: [...] }
    if ($method === 'PUT' && $action === 'read') {
        $ids = array_map('strval', array_filter((array) (request_body()['ids'] ?? []), 'is_scalar'));
        foreach (list_reminders($me) as $reminder) {
            if (in_array($reminder['id'], $ids, true)) {
                query(
                    'INSERT IGNORE INTO reminder_reads (user_id, reminder_key, read_at) VALUES (?, ?, UTC_TIMESTAMP())',
                    [$me['id'], $reminder['id']]
                );
            }
        }
        query('DELETE FROM reminder_reads WHERE user_id = ? AND read_at < UTC_TIMESTAMP() - INTERVAL 90 DAY', [$me['id']]);
        send_json(['reminders' => list_reminders($me), 'reminderSettings' => reminder_settings($me)]);
    }

    throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
}

// ---------------------------------------------------------
// PENGATURAN
// ---------------------------------------------------------

function reminder_settings(array $me): array
{
    ensure_reminder_tables();
    $json = query('SELECT settings FROM reminder_settings WHERE user_id = ?', [$me['id']])->fetchColumn();
    return merge_reminder_settings(json_decode((string) $json, true) ?: []);
}

// Lengkapi dengan nilai bawaan dan buang isian yang tidak dikenal.
function merge_reminder_settings(array $saved): array
{
    $byId = array_column(array_filter($saved, 'is_array'), null, 'id');
    return array_map(function ($default) use ($byId) {
        $item = $byId[$default['id']] ?? [];
        $default['enabled'] = (bool) ($item['enabled'] ?? $default['enabled']);
        if (isset($default['time']) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) ($item['time'] ?? ''))) {
            $default['time'] = $item['time'];
        }
        return $default;
    }, REMINDER_DEFAULTS);
}

function save_reminder_settings(array $me, array $settings): void
{
    ensure_reminder_tables();
    query(
        'REPLACE INTO reminder_settings (user_id, settings) VALUES (?, ?)',
        [$me['id'], json_encode(merge_reminder_settings($settings))]
    );
}

// ---------------------------------------------------------
// MENGHITUNG PENGINGAT
// ---------------------------------------------------------

function list_reminders(array $me): array
{
    $settings = array_column(reminder_settings($me), null, 'id');
    $now = new DateTimeImmutable('now', new DateTimeZone('Asia/Jakarta'));

    $reminders = [];
    if ($settings['consultation']['enabled']) array_push($reminders, ...consultation_reminders($me, $now));
    if ($settings['payment']['enabled']) {
        array_push($reminders, ...payment_reminders($me, $now), ...subscription_reminders($me, $now));
    }
    if ($settings['mood']['enabled']) array_push($reminders, ...mood_reminders($me, $now, $settings['mood']['time']));
    if ($settings['assessment']['enabled']) array_push($reminders, ...assessment_reminders($me, $now));

    $read = query('SELECT reminder_key FROM reminder_reads WHERE user_id = ?', [$me['id']])->fetchAll(PDO::FETCH_COLUMN);
    return array_map(fn($item) => $item + ['read' => in_array($item['id'], $read, true)], $reminders);
}

// id berisi tahap pengingat, jadi tahap berikutnya muncul lagi sebagai belum dibaca.
function reminder(string $id, string $type, string $title, string $message, string $link): array
{
    return [
        'id' => $id,
        'type' => $type,
        'title' => $title,
        'message' => $message,
        'link' => $link,
    ];
}

function date_label(DateTimeInterface $date): string
{
    $days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    $months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return $days[(int) $date->format('w')] . ', ' . $date->format('j') . ' ' . $months[(int) $date->format('n') - 1];
}

// Sesi yang sudah dikonfirmasi: terjadwal, 24 jam lagi, 1 jam lagi, lalu berlangsung.
function consultation_reminders(array $me, DateTimeImmutable $now): array
{
    $rows = query(
        "SELECT id, counselor_name, date, time, method FROM consultations
         WHERE user_id = ? AND status = 'Dikonfirmasi' AND hidden_by_user = 0 AND date >= ?
         ORDER BY date, time",
        [$me['id'], $now->modify('-1 hour')->format('Y-m-d')]
    )->fetchAll();

    $reminders = [];
    foreach ($rows as $row) {
        $start = DateTimeImmutable::createFromFormat('!Y-m-d H:i', $row['date'] . ' ' . $row['time'], $now->getTimezone());
        if (!$start) continue;
        $minutes = (int) ceil(($start->getTimestamp() - $now->getTimestamp()) / 60);
        if ($minutes <= -60) continue;

        $with = $row['method'] . ' dengan ' . $row['counselor_name'];
        $clock = 'pukul ' . $row['time'] . ' WIB';
        $key = "consultation:{$row['id']}:{$row['date']}T{$row['time']}";
        $history = '/konsultasi?tab=history';
        $room = $row['method'] === 'Video Call' ? '/ruang-video/' . rawurlencode($row['id']) : $history;

        if ($minutes <= 0) {
            $reminders[] = reminder("$key:mulai", 'consultation', 'Sesi konsultasimu sedang berlangsung', "$with, mulai $clock.", $room);
        } elseif ($minutes <= 60) {
            $reminders[] = reminder("$key:1jam", 'consultation', "Konsultasi dimulai $minutes menit lagi", "$with, $clock. Siapkan tempat yang nyaman.", $room);
        } elseif ($minutes <= 24 * 60) {
            $day = $row['date'] === $now->format('Y-m-d') ? 'hari ini' : 'besok';
            $reminders[] = reminder("$key:24jam", 'consultation', "Kamu punya konsultasi $day", "$with, $day $clock.", $history);
        } else {
            $reminders[] = reminder("$key:terjadwal", 'consultation', 'Konsultasimu sudah dikonfirmasi', "$with, " . date_label($start) . " $clock.", $history);
        }
    }
    return $reminders;
}

function payment_reminders(array $me, DateTimeImmutable $now): array
{
    ensure_payments_table();
    $rows = query(
        'SELECT id, type, item_name, created_at, expires_at FROM payments
         WHERE user_id = ? AND status = ? AND expires_at > UTC_TIMESTAMP() ORDER BY expires_at',
        [$me['id'], PAYMENT_PENDING]
    )->fetchAll();
    $links = ['Langganan' => '/berlangganan', 'Konsultasi' => '/konsultasi-khusus'];

    $reminders = [];
    foreach ($rows as $row) {
        $at = (new DateTimeImmutable($row['created_at'] . ' UTC'))->modify('+' . PAYMENT_REMIND_AFTER_MINUTES . ' minutes');
        if ($at > $now) continue;
        $expires = (new DateTimeImmutable($row['expires_at'] . ' UTC'))->setTimezone($now->getTimezone());
        $reminders[] = reminder(
            "payment:{$row['id']}", 'payment', 'Pembayaranmu belum selesai',
            "{$row['item_name']}. Bayar sebelum " . date_label($expires) . ' pukul ' . $expires->format('H:i') . ' WIB.',
            $links[$row['type']] ?? '/konsultasi'
        );
    }
    return $reminders;
}

// Mengikuti tombol "Aktifkan Pengingat" di halaman Berlangganan (auto_renew).
function subscription_reminders(array $me, DateTimeImmutable $now): array
{
    $today = $now->setTime(0, 0);
    $rows = query(
        "SELECT id, plan_name, end_date FROM subscriptions
         WHERE user_id = ? AND status = 'Aktif' AND auto_renew = 1 AND hidden_by_user = 0 AND end_date BETWEEN ? AND ?
         ORDER BY end_date",
        [$me['id'], $today->format('Y-m-d'), $today->modify('+' . SUBSCRIPTION_REMIND_DAYS . ' days')->format('Y-m-d')]
    )->fetchAll();

    return array_map(function ($row) use ($today) {
        $end = new DateTimeImmutable($row['end_date'], $today->getTimezone());
        $days = (int) $today->diff($end)->days;
        $when = $days === 0 ? 'hari ini' : ($days === 1 ? 'besok' : "dalam $days hari");
        $stage = $days <= 1 ? 1 : SUBSCRIPTION_REMIND_DAYS;
        return reminder(
            "subscription:{$row['id']}:{$row['end_date']}:$stage", 'payment', "Langgananmu berakhir $when",
            "{$row['plan_name']} aktif sampai " . date_label($end) . '. Beli paket lagi bila ingin melanjutkan.',
            '/berlangganan'
        );
    }, $rows);
}

function mood_reminders(array $me, DateTimeImmutable $now, string $time): array
{
    [$hour, $minute] = array_map('intval', explode(':', $time));
    $at = $now->setTime($hour, $minute);
    if ($now < $at) return [];

    $startOfDay = $now->setTime(0, 0)->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d H:i:s');
    if (query('SELECT 1 FROM mood_entries WHERE user_id = ? AND created_at >= ? LIMIT 1', [$me['id'], $startOfDay])->fetch()) {
        return [];
    }
    return [reminder(
        'mood:' . $now->format('Y-m-d'), 'mood', 'Bagaimana perasaanmu hari ini?',
        'Kamu belum mencatat mood hari ini. Luangkan satu menit untuk dirimu.', '/mood-tracker'
    )];
}

function assessment_reminders(array $me, DateTimeImmutable $now): array
{
    $last = query('SELECT id, created_at FROM self_assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [$me['id']])->fetch();
    if (!$last) {
        return [reminder(
            'assessment:pertama', 'assessment', 'Coba Self Assessment pertamamu',
            'Jawab beberapa pertanyaan singkat untuk mengenali kondisimu.', '/self-assessment'
        )];
    }
    $at = (new DateTimeImmutable($last['created_at'] . ' UTC'))->modify('+' . ASSESSMENT_EVERY_DAYS . ' days');
    if ($at > $now) return [];
    return [reminder(
        "assessment:{$last['id']}", 'assessment', 'Waktunya refleksi mingguan',
        'Sudah seminggu sejak Self Assessment terakhirmu. Lihat apa yang berubah.', '/self-assessment'
    )];
}
