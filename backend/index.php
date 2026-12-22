<?php
// =========================================================
// REST API CALMMIND (PHP + MySQL)
//
// Contoh alamat (folder ini disalin ke C:\xampp\htdocs\calmmind-api):
//   GET    http://localhost/calmmind-api/              -> cek API berjalan
//   POST   http://localhost/calmmind-api/auth/login
//   GET    http://localhost/calmmind-api/bootstrap     -> semua data untuk pengguna yang login
//   GET    http://localhost/calmmind-api/consultations
//   POST   http://localhost/calmmind-api/consultations
//   PUT    http://localhost/calmmind-api/consultations/KNS001
//   DELETE http://localhost/calmmind-api/consultations/KNS001
// =========================================================

require __DIR__ . '/lib/core.php';
require __DIR__ . '/lib/resources.php';
require __DIR__ . '/lib/organizations.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/google.php';
require __DIR__ . '/lib/community.php';
require __DIR__ . '/lib/reminders.php';
require __DIR__ . '/lib/midtrans.php';
require __DIR__ . '/lib/finance.php';
require __DIR__ . '/lib/payments.php';
require __DIR__ . '/lib/calls.php';
require __DIR__ . '/lib/packages.php';
require __DIR__ . '/lib/upgrades.php';

try {
    handle_cors();
    ensure_organization_tables();

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $route = $_GET['route'] ?? ($_SERVER['PATH_INFO'] ?? '');
    if ($route === '') {
        // Tanpa .htaccess: ambil jalur dari URL, misalnya /calmmind-api/index.php/consultations
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
        $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
        if ($base !== '' && strpos($path, $base) === 0) {
            $path = substr($path, strlen($base));
        }
        $route = preg_replace('#^/index\.php#', '', $path);
    }
    $parts = array_values(array_filter(explode('/', trim($route, '/')), 'strlen'));
    $name = $parts[0] ?? '';
    $id = isset($parts[1]) ? urldecode($parts[1]) : null;

    // Cek API
    if ($name === '' || $name === 'health') {
        $tables = (int) query(
            'SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = ?',
            [config('db_name')]
        )->fetchColumn();
        send_json([
            'ok' => true,
            'message' => 'API CalmMind berjalan dan terhubung ke database.',
            'tables' => $tables,
        ]);
    }

    if ($name === 'auth') {
        handle_auth($method, $parts[1] ?? '');
    }

    ensure_package_columns();
    ensure_extra_columns();

    // Semua data yang boleh dilihat pengguna, sekali panggil.
    // ?only=consultations,chats untuk mengambil sebagian saja.
    if ($name === 'bootstrap' && $method === 'GET') {
        $me = current_user();
        $only = array_filter(explode(',', $_GET['only'] ?? ''));
        $collections = [];
        foreach (array_keys(resources()) as $resource) {
            if ($only && !in_array($resource, $only, true)) {
                continue;
            }
            $items = list_items($resource, $me);
            if ($items !== null) {
                $collections[$resource] = $items;
            }
        }
        if (!$only || in_array('bookedSlots', $only, true)) {
            $collections['bookedSlots'] = booked_slots();
        }
        if (!$only || in_array('bookmarks', $only, true)) {
            $collections['bookmarks'] = $me ? bookmark_ids($me) : [];
        }
        if ($me && (!$only || in_array('activeCalls', $only, true))) {
            $collections['activeCalls'] = active_calls($me);
        }
        if (is_role($me, 'user') && (!$only || in_array('reminders', $only, true))) {
            $collections['reminders'] = list_reminders($me);
            $collections['reminderSettings'] = reminder_settings($me);
        }
        send_json([
            'user' => $me ? public_user($me) : null,
            'collections' => $collections,
        ]);
    }

    // Keuangan Admin dan Mitra: /finance, /finance/payouts, /finance/entries, dst.
    if ($name === 'finance') {
        handle_finance($method, $parts[1] ?? '', isset($parts[2]) ? urldecode($parts[2]) : null, $parts[3] ?? '');
    }

    // Bookmark artikel: daftar id artikel yang disimpan pengguna.
    if ($name === 'bookmarks') {
        $me = require_user();
        if ($method === 'PUT') {
            $ids = request_body()['ids'] ?? [];
            query('DELETE FROM article_bookmarks WHERE user_id = ?', [$me['id']]);
            foreach (array_unique(array_map('strval', (array) $ids)) as $articleId) {
                query('INSERT INTO article_bookmarks (user_id, article_id) VALUES (?, ?)', [$me['id'], $articleId]);
            }
        }
        send_json(bookmark_ids($me));
    }

    // Suka dan komentar: /communityPosts/{id}/like dan /communityPosts/{id}/comments[/{idKomentar}]
    if ($name === 'communityPosts' && isset($parts[2])) {
        handle_community($method, $id, $parts[2], isset($parts[3]) ? urldecode($parts[3]) : null);
    }

    // Program perusahaan & sekolah: /instansi/join, /instansi/sessions, /instansi/code
    if ($name === 'instansi') {
        handle_organizations($method, (string) $id);
    }
    if ($name === 'payments' && $id === 'organization' && $method === 'POST') {
        ensure_payments_table();
        $payment = start_organization_payment(require_user(['user']), request_body());
        send_json(payment_response(['payment' => present_payment($payment)]), 201);
    }

    // Pembayaran Midtrans: /payments, /payments/subscription, /payments/{id}/sync, dst.
    if ($name === 'payments') {
        handle_payments($method, $id, $parts[2] ?? '');
    }

    // Jadwalkan sesi berikutnya dari paket: /packages/{idPaket}/sessions
    if ($name === 'packages' && $id !== null) {
        handle_packages($method, $id, $parts[2] ?? '');
    }

    // Ruang panggilan: /calls/{idKonsultasi}
    if ($name === 'calls' && $id !== null) {
        handle_calls($method, $id);
    }

    // Pengingat User: /reminders, /reminders/read, /reminders/settings
    if ($name === 'reminders') {
        handle_reminders($method, $id);
    }

    // CRUD umum untuk setiap resource.
    resource($name);
    $me = current_user();

    if ($method === 'GET' && $id === null) {
        $items = list_items($name, $me);
        if ($items === null) {
            throw new ApiError('Silakan masuk terlebih dahulu.', 401);
        }
        send_json($items);
    }
    if ($method === 'GET') {
        $item = find_item($name, $me, $id);
        if (!$item) {
            throw new ApiError('Data tidak ditemukan.', 404);
        }
        send_json($item);
    }
    if ($method === 'POST' && $id === null) {
        send_json(create_item($name, $me, request_body()), 201);
    }
    if ($method === 'PUT' && $id !== null) {
        send_json(update_item($name, $me, $id, request_body()));
    }
    if ($method === 'DELETE' && $id !== null) {
        if ($name === 'consultations' && is_role($me, 'admin')) {
            require_deletable_consultation($id);
        }
        delete_item($name, $me, $id);
        send_json(['ok' => true]);
    }

    throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
} catch (ApiError $e) {
    send_json(['error' => $e->getMessage()], $e->status);
} catch (Throwable $e) {
    error_log('[CalmMind API] ' . $e);
    send_json(['error' => 'Terjadi kesalahan di server: ' . $e->getMessage()], 500);
}

function bookmark_ids(array $me): array
{
    $rows = query('SELECT article_id FROM article_bookmarks WHERE user_id = ?', [$me['id']])->fetchAll();
    return array_map(fn($row) => $row['article_id'], $rows);
}

// Jam yang sudah dipesan (tanpa data pribadi) agar User tidak memilih jam yang sama.
function booked_slots(): array
{
    $rows = query(
        "SELECT counselor_email, date, time FROM consultations
         WHERE status IN ('Menunggu Konfirmasi', 'Dikonfirmasi') AND date >= UTC_DATE()"
    )->fetchAll();
    // Jam yang sedang menunggu pembayaran juga tidak bisa dipilih.
    // Begitu juga jam yang dipakai agenda pribadi Mitra.
    $agendas = query(
        'SELECT mitra_email AS counselor_email, date, start_time AS time, end_time AS end
         FROM mitra_schedules WHERE date >= UTC_DATE() AND ' . OWN_AGENDA_SQL
    )->fetchAll();
    return array_map(fn($row) => [
        'counselorEmail' => $row['counselor_email'],
        'date' => $row['date'],
        'time' => $row['time'],
        'end' => $row['end'] ?? null,
    ], array_merge($rows, held_slots(), $agendas));
}
