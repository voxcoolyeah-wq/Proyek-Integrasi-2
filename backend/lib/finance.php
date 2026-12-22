<?php
// =========================================================
// KEUANGAN (Admin dan Mitra)
//
// Aturan mengikuti Bab 3.3 Monetisasi laporan Proyek Integrasi 1:
// - Pendapatan: langganan, konsultasi, biaya layanan per transaksi konsultasi,
//   registrasi mitra, dan tiket seminar/webinar.
// - Pengeluaran: bagi hasil konselor, payment gateway, dan biaya operasional.
//
// Angka dihitung dari tabel payments yang berstatus Lunas. Tarif disalin ke
// setiap tagihan saat dibuat, jadi mengubah tarif tidak mengubah riwayat.
// =========================================================

const PAYOUT_MIN = 10000;
const REGISTRATION_PAYMENT = 'Registrasi Mitra';
const ENTRY_CATEGORIES = [
    'Pemasukan' => ['Tiket Seminar/Webinar', 'Pemasukan Lain'],
    'Pengeluaran' => ['Gaji Operasional/Admin', 'Sewa Server & IT', 'Pemasaran', 'Pengeluaran Lain'],
];

// Dibuat otomatis agar database lama tidak perlu diimpor ulang.
// Dipanggil dari ensure_payments_table(). Struktur yang sama ada di database/calmmind.sql.
function ensure_finance_tables(): void
{
    if (!query("SHOW TABLES LIKE 'finance_settings'")->fetch()) {
        add_finance_column('payments', 'service_fee', 'INT NOT NULL DEFAULT 0');
        add_finance_column('payments', 'counselor_percent', 'INT NOT NULL DEFAULT 70');
        add_finance_column('payments', 'gateway_percent', 'DECIMAL(4,2) NOT NULL DEFAULT 2');
        add_finance_column('payments', 'refunded_at', 'DATETIME NULL');
        add_finance_column('consultations', 'counselor_percent', 'INT NULL');
        db()->exec("CREATE TABLE IF NOT EXISTS finance_payouts (
            id             VARCHAR(64)  NOT NULL PRIMARY KEY,
            mitra_id       VARCHAR(64)  NOT NULL,
            mitra_name     VARCHAR(120) NOT NULL,
            mitra_email    VARCHAR(160) NOT NULL,
            amount         INT          NOT NULL,
            bank_name      VARCHAR(60)  NOT NULL,
            account_number VARCHAR(40)  NOT NULL,
            account_name   VARCHAR(120) NOT NULL,
            status         VARCHAR(20)  NOT NULL DEFAULT 'Menunggu',
            note           VARCHAR(300) NOT NULL DEFAULT '',
            created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
            processed_at   DATETIME     NULL,
            INDEX (mitra_id)
        ) ENGINE=InnoDB");
        db()->exec("CREATE TABLE IF NOT EXISTS finance_entries (
            id         VARCHAR(64)  NOT NULL PRIMARY KEY,
            kind       VARCHAR(20)  NOT NULL,
            category   VARCHAR(60)  NOT NULL,
            amount     INT          NOT NULL,
            date       DATE         NOT NULL,
            note       VARCHAR(300) NOT NULL DEFAULT '',
            created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX (date)
        ) ENGINE=InnoDB");
        // Terakhir, karena keberadaan tabel ini menandai semuanya sudah siap.
        db()->exec("CREATE TABLE IF NOT EXISTS finance_settings (
            id                 INT          NOT NULL PRIMARY KEY,
            counselor_percent  INT          NOT NULL DEFAULT 70,
            service_fee        INT          NOT NULL DEFAULT 2000,
            registration_fee   INT          NOT NULL DEFAULT 50000,
            gateway_percent    DECIMAL(4,2) NOT NULL DEFAULT 2,
            registration_since DATETIME     NOT NULL
        ) ENGINE=InnoDB");
    }
    // Mitra yang bergabung sebelum fitur ini ada tidak dikenai biaya registrasi.
    if (!query('SELECT 1 FROM finance_settings WHERE id = 1')->fetch()) {
        query('INSERT IGNORE INTO finance_settings (id, registration_since) VALUES (1, UTC_TIMESTAMP())');
    }
}

function add_finance_column(string $table, string $column, string $type): void
{
    if (query("SHOW COLUMNS FROM $table LIKE '$column'")->fetch()) return;
    try {
        db()->exec("ALTER TABLE $table ADD COLUMN $column $type");
    } catch (PDOException $e) {
        // 1060: kolom baru saja ditambahkan permintaan lain.
        if (($e->errorInfo[1] ?? 0) !== 1060) throw $e;
    }
}

function finance_settings(): array
{
    $row = query('SELECT * FROM finance_settings WHERE id = 1')->fetch();
    return [
        'counselorPercent' => (int) $row['counselor_percent'],
        'serviceFee' => (int) $row['service_fee'],
        'registrationFee' => (int) $row['registration_fee'],
        'gatewayPercent' => (float) $row['gateway_percent'],
        'registrationSince' => $row['registration_since'],
    ];
}

// ---------------------------------------------------------
// ALAMAT API: /finance, /finance/payouts, /finance/entries,
// /finance/settings, /finance/transactions/{id}/refund|sync
// ---------------------------------------------------------

function handle_finance(string $method, string $section, ?string $id, string $action): void
{
    ensure_payments_table();
    $me = require_user(['admin', 'mitra']);

    if ($me['role'] === 'mitra') {
        if ($section === 'payouts' && $method === 'POST' && $id === null) {
            request_payout($me, request_body());
        } elseif ($section === 'payouts' && $method === 'PUT' && $id !== null) {
            cancel_payout($me, $id);
        } elseif ($section !== '' || $method !== 'GET') {
            throw new ApiError('Kamu tidak memiliki akses untuk tindakan ini.', 403);
        }
        send_json(mitra_finance($me));
    }

    $route = "$method $section";
    if ($route === 'PUT settings') {
        save_finance_settings(request_body());
    } elseif ($route === 'POST entries' && $id === null) {
        insert_row('finance_entries', ['id' => new_id('KAS')] + entry_columns(request_body()));
    } elseif ($route === 'PUT entries' && $id !== null) {
        $entry = entry_columns(request_body());
        query(
            'UPDATE finance_entries SET kind = ?, category = ?, amount = ?, date = ?, note = ? WHERE id = ?',
            [...array_values($entry), $id]
        );
    } elseif ($route === 'DELETE entries' && $id !== null) {
        query('DELETE FROM finance_entries WHERE id = ?', [$id]);
    } elseif ($route === 'PUT payouts' && $id !== null) {
        process_payout($id, request_body());
    } elseif ($route === 'POST transactions' && $id !== null && $action === 'refund') {
        refund_transaction($id);
    } elseif ($route === 'POST transactions' && $id !== null && $action === 'sync') {
        $payment = find_payment($id);
        if (!$payment) throw new ApiError('Transaksi tidak ditemukan.', 404);
        sync_payment($payment);
    } elseif ($route !== 'GET ') {
        throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
    }
    send_json(admin_finance());
}

// ---------------------------------------------------------
// TRANSAKSI
// ---------------------------------------------------------

// Semua pembayaran beserta pembagian uangnya. $email: hanya konsultasi milik satu Mitra.
function finance_transactions(?string $email = null): array
{
    $packages = (bool) query("SHOW COLUMNS FROM consultations LIKE 'package_sessions'")->fetch();
    $packageColumns = $packages
        ? "c.package_sessions, (SELECT COUNT(*) FROM consultations s WHERE s.package_id = c.id AND s.status = 'Selesai') AS package_done"
        : 'NULL AS package_sessions, 0 AS package_done';
    $where = $email === null ? '' : "WHERE p.status = 'Lunas' AND c.counselor_email = ?";
    $rows = query(
        "SELECT p.*, u.name AS account_name, u.email AS account_email,
                c.status AS consultation_status, c.user_name AS client_name, c.date AS session_date,
                c.counselor_name, c.counselor_email AS earner_email, $packageColumns
         FROM payments p
         LEFT JOIN users u ON u.id = p.user_id
         LEFT JOIN consultations c ON c.id = p.reference_id
         $where
         ORDER BY COALESCE(p.paid_at, p.created_at) DESC, p.id DESC",
        $email === null ? [] : [$email]
    )->fetchAll();
    return array_map('present_transaction', $rows);
}

function present_transaction(array $row): array
{
    $payload = json_decode((string) $row['payload'], true) ?: [];
    $isConsultation = strpos($row['type'], 'Konsultasi') === 0;
    $paid = $row['status'] === 'Lunas';
    $price = (int) $row['amount'] - (int) $row['service_fee'];
    $share = $isConsultation ? (int) round($price * (int) $row['counselor_percent'] / 100) : 0;

    // Paket beberapa sesi: hak konselor cair bertahap, dan sesi batal bisa dijadwalkan ulang.
    $sessions = (int) $row['package_sessions'];
    $isPackage = $sessions > 1;
    $session = $row['consultation_status'];
    $needsRefund = $paid && $isConsultation && !$row['refunded_at'] && !$isPackage
        && ($session === null || in_array($session, ['Ditolak', 'Dibatalkan'], true));
    $counted = $paid && !$row['refunded_at'] && !$needsRefund;

    $released = 0;
    if ($counted && $isPackage) {
        $released = intdiv($share * min($sessions, (int) $row['package_done']), $sessions);
    } elseif ($counted && $session === 'Selesai') {
        $released = $share;
    }

    $status = $row['status'];
    if ($row['refunded_at']) $status = 'Dikembalikan';
    elseif ($needsRefund) $status = 'Perlu Dikembalikan';

    return [
        'id' => $row['id'],
        'type' => $row['type'],
        'itemName' => $row['item_name'],
        'planMonths' => isset($payload['periodMonths']) ? (int) $payload['periodMonths'] : null,
        'customerName' => $row['client_name'] ?? $row['account_name'] ?? $payload['userName'] ?? 'Akun dihapus',
        'customerEmail' => $row['account_email'] ?? '',
        'counselorName' => $row['counselor_name'] ?? $payload['counselorName'] ?? '',
        'counselorEmail' => $row['earner_email'] ?? '',
        'sessionStatus' => $session,
        'sessionDate' => $row['session_date'],
        'amount' => (int) $row['amount'],
        'price' => $price,
        'serviceFee' => (int) $row['service_fee'],
        'counselorPercent' => (int) $row['counselor_percent'],
        'gatewayPercent' => (float) $row['gateway_percent'],
        'counselorShare' => $share,
        'releasedShare' => $released,
        // Pembayaran yang dicatat manual (tanpa token Snap) tidak dipotong Midtrans.
        'gatewayFee' => $row['snap_token'] ? (int) round((int) $row['amount'] * (float) $row['gateway_percent'] / 100) : 0,
        'status' => $status,
        'counted' => $counted,
        'paymentMethod' => $row['payment_method'],
        'createdAt' => iso_datetime($row['created_at']),
        'expiresAt' => iso_datetime($row['expires_at']),
        'paidAt' => $row['paid_at'] ? iso_datetime($row['paid_at']) : null,
        'refundedAt' => $row['refunded_at'] ? iso_datetime($row['refunded_at']) : null,
    ];
}

// Sesi anggota program perusahaan/sekolah: uangnya masuk sekali lewat pembayaran
// program, sedangkan bagian konselor dihitung per sesi dari nilai sesinya.
function program_sessions(?string $email = null): array
{
    $rows = query(
        "SELECT * FROM consultations WHERE category = 'Instansi' AND base_price > 0
         AND status NOT IN ('Ditolak', 'Dibatalkan')" . ($email === null ? '' : ' AND counselor_email = ?')
        . ' ORDER BY created_at DESC',
        $email === null ? [] : [$email]
    )->fetchAll();
    $percent = finance_settings()['counselorPercent'];
    return array_map(function ($row) use ($percent) {
        $used = (int) ($row['counselor_percent'] ?? $percent);
        $share = (int) round((int) $row['base_price'] * $used / 100);
        return [
            'id' => $row['id'],
            'type' => 'Sesi Program',
            'itemName' => 'Sesi program perusahaan/sekolah',
            'customerName' => $row['user_name'],
            'counselorName' => $row['counselor_name'],
            'counselorEmail' => $row['counselor_email'],
            'sessionStatus' => $row['status'],
            'sessionDate' => $row['date'],
            'price' => (int) $row['base_price'],
            'counselorPercent' => $used,
            'counselorShare' => $share,
            'releasedShare' => $row['status'] === 'Selesai' ? $share : 0,
            'status' => 'Lunas',
            'counted' => true,
            'paidAt' => iso_datetime($row['created_at']),
        ];
    }, $rows);
}

// Uangnya dikirim lewat dashboard Midtrans atau transfer; di sini Admin mencatatnya.
function refund_transaction(string $id): void
{
    in_transaction(function () use ($id) {
        query('SELECT id FROM payments WHERE id = ? FOR UPDATE', [$id]);
        $match = array_filter(finance_transactions(), fn($item) => $item['id'] === $id);
        $item = reset($match);
        if (!$item) throw new ApiError('Transaksi tidak ditemukan.', 404);
        if ($item['status'] !== 'Perlu Dikembalikan') {
            throw new ApiError('Hanya konsultasi lunas yang ditolak atau dibatalkan yang dananya bisa dikembalikan.');
        }
        query('UPDATE payments SET refunded_at = UTC_TIMESTAMP() WHERE id = ?', [$id]);
    });
}

// Konsultasi yang sudah dibayar adalah catatan keuangan, jadi tidak boleh hilang.
function require_deletable_consultation(string $id): void
{
    ensure_payments_table();
    if (query("SELECT 1 FROM payments WHERE reference_id = ? AND status = 'Lunas'", [$id])->fetch()) {
        throw new ApiError('Konsultasi ini sudah dibayar, jadi tidak bisa dihapus. Ubah statusnya menjadi Dibatalkan.', 409);
    }
}

// ---------------------------------------------------------
// PENGHASILAN DAN PENCAIRAN MITRA
// ---------------------------------------------------------

function mitra_earnings(string $email): array
{
    return array_merge(finance_transactions($email), program_sessions($email));
}

function mitra_balance(array $transactions, array $payouts): array
{
    $sum = fn(array $rows, string $key) => array_sum(array_column($rows, $key));
    $counted = array_filter($transactions, fn($item) => $item['counted']);
    $released = $sum($counted, 'releasedShare');
    $requested = $sum(array_filter($payouts, fn($item) => $item['status'] === 'Menunggu'), 'amount');
    $paid = $sum(array_filter($payouts, fn($item) => $item['status'] === 'Dibayar'), 'amount');
    return [
        'released' => $released,
        'pending' => $sum($counted, 'counselorShare') - $released,
        'requested' => $requested,
        'paid' => $paid,
        'available' => $released - $requested - $paid,
    ];
}

function finance_payouts(?string $mitraId = null): array
{
    $rows = query(
        'SELECT p.*, u.name AS current_name, u.email AS current_email
         FROM finance_payouts p LEFT JOIN users u ON u.id = p.mitra_id '
        . ($mitraId === null ? '' : 'WHERE p.mitra_id = ? ') . 'ORDER BY p.created_at DESC, p.id DESC',
        $mitraId === null ? [] : [$mitraId]
    )->fetchAll();
    return array_map(fn($row) => [
        'id' => $row['id'],
        'mitraId' => $row['mitra_id'],
        'mitraName' => $row['current_name'] ?? $row['mitra_name'],
        'mitraEmail' => $row['current_email'] ?? $row['mitra_email'],
        'amount' => (int) $row['amount'],
        'bankName' => $row['bank_name'],
        'accountNumber' => $row['account_number'],
        'accountName' => $row['account_name'],
        'status' => $row['status'],
        'note' => $row['note'],
        'createdAt' => iso_datetime($row['created_at']),
        'processedAt' => $row['processed_at'] ? iso_datetime($row['processed_at']) : null,
    ], $rows);
}

function mitra_finance(array $me): array
{
    $transactions = mitra_earnings($me['email']);
    $payouts = finance_payouts($me['id']);
    return [
        // Mitra tidak perlu melihat email User maupun bagian platform.
        'transactions' => array_map(fn($item) => array_diff_key($item, array_flip(
            ['customerEmail', 'serviceFee', 'amount', 'gatewayFee', 'gatewayPercent']
        )), $transactions),
        'payouts' => $payouts,
        'balance' => mitra_balance($transactions, $payouts),
        'registration' => registration_status($me),
        'counselorPercent' => finance_settings()['counselorPercent'],
        'payoutMin' => PAYOUT_MIN,
    ];
}

function request_payout(array $me, array $body): void
{
    $amount = filter_var($body['amount'] ?? null, FILTER_VALIDATE_INT);
    $bank = trim((string) ($body['bankName'] ?? ''));
    $number = preg_replace('/[\s-]/', '', (string) ($body['accountNumber'] ?? ''));
    $holder = trim((string) ($body['accountName'] ?? ''));
    if ($amount === false || $amount < PAYOUT_MIN) {
        throw new ApiError('Pencairan minimal Rp' . number_format(PAYOUT_MIN, 0, ',', '.') . '.');
    }
    if ($bank === '' || $holder === '' || mb_strlen($bank) > 60 || mb_strlen($holder) > 120) {
        throw new ApiError('Isi nama bank atau e-wallet dan nama pemilik rekening.');
    }
    if (!preg_match('/^\d{6,30}$/', $number)) {
        throw new ApiError('Nomor rekening harus 6 sampai 30 angka.');
    }
    if (registration_status($me)['required']) {
        throw new ApiError('Bayar biaya registrasi mitra terlebih dahulu sebelum mencairkan penghasilan.');
    }

    in_transaction(function () use ($me, $amount, $bank, $number, $holder) {
        // Dikunci agar dua permintaan bersamaan tidak melebihi saldo.
        query('SELECT id FROM users WHERE id = ? FOR UPDATE', [$me['id']]);
        $balance = mitra_balance(mitra_earnings($me['email']), finance_payouts($me['id']));
        if ($amount > $balance['available']) {
            throw new ApiError('Jumlah pencairan melebihi saldo yang tersedia.', 409);
        }
        insert_row('finance_payouts', [
            'id' => new_id('CAIR'),
            'mitra_id' => $me['id'],
            'mitra_name' => $me['name'],
            'mitra_email' => $me['email'],
            'amount' => $amount,
            'bank_name' => $bank,
            'account_number' => $number,
            'account_name' => $holder,
        ]);
    });
}

function cancel_payout(array $me, string $id): void
{
    $changed = query(
        "UPDATE finance_payouts SET status = 'Dibatalkan', processed_at = UTC_TIMESTAMP()
         WHERE id = ? AND mitra_id = ? AND status = 'Menunggu'",
        [$id, $me['id']]
    )->rowCount();
    if (!$changed) throw new ApiError('Pencairan ini sudah diproses.', 409);
}

function process_payout(string $id, array $body): void
{
    $status = $body['status'] ?? '';
    $note = trim((string) ($body['note'] ?? ''));
    if (!in_array($status, ['Dibayar', 'Ditolak'], true)) {
        throw new ApiError('Status pencairan tidak dikenal.');
    }
    if ($status === 'Ditolak' && $note === '') {
        throw new ApiError('Tuliskan alasan penolakan agar Mitra bisa memperbaikinya.');
    }
    in_transaction(function () use ($id, $status, $note) {
        $row = query('SELECT * FROM finance_payouts WHERE id = ? FOR UPDATE', [$id])->fetch();
        if (!$row || $row['status'] !== 'Menunggu') {
            throw new ApiError('Pencairan ini sudah diproses.', 409);
        }
        if ($status === 'Dibayar') {
            // Saldo bisa berkurang bila konsultasi dibatalkan setelah pengajuan.
            $payouts = finance_payouts($row['mitra_id']);
            $balance = mitra_balance(mitra_earnings($payouts[0]['mitraEmail']), $payouts);
            if ($balance['available'] < 0) {
                throw new ApiError('Saldo Mitra sudah tidak mencukupi untuk pencairan ini.', 409);
            }
        }
        query(
            'UPDATE finance_payouts SET status = ?, note = ?, processed_at = UTC_TIMESTAMP() WHERE id = ?',
            [$status, mb_substr($note, 0, 300), $id]
        );
    });
}

// ---------------------------------------------------------
// BIAYA REGISTRASI MITRA (sekali, saat bergabung)
// ---------------------------------------------------------

function registration_status(array $me): array
{
    $settings = finance_settings();
    $paidAt = query(
        "SELECT paid_at FROM payments WHERE user_id = ? AND type = ? AND status = 'Lunas' ORDER BY paid_at LIMIT 1",
        [$me['id'], REGISTRATION_PAYMENT]
    )->fetchColumn();
    return [
        'fee' => $settings['registrationFee'],
        'paidAt' => $paidAt ? iso_datetime($paidAt) : null,
        'required' => !$paidAt && $settings['registrationFee'] > 0
            && $me['created_at'] > $settings['registrationSince'],
    ];
}

function start_registration_payment(array $me): array
{
    $status = registration_status($me);
    if (!$status['required']) {
        throw new ApiError('Tidak ada biaya registrasi yang perlu dibayar.', 409);
    }
    $pending = query(
        'SELECT * FROM payments WHERE user_id = ? AND type = ? AND status = ? AND amount = ?
         AND snap_token IS NOT NULL AND expires_at > UTC_TIMESTAMP()',
        [$me['id'], REGISTRATION_PAYMENT, PAYMENT_PENDING, $status['fee']]
    )->fetch();
    return $pending ?: create_payment($me, [
        'type' => REGISTRATION_PAYMENT,
        'item_name' => 'Biaya Registrasi Mitra CalmMind',
        'amount' => $status['fee'],
        'payload' => ['userName' => $me['name']],
    ], SUBSCRIPTION_PAY_MINUTES, '/mitra/keuangan');
}

// ---------------------------------------------------------
// ADMIN
// ---------------------------------------------------------

function admin_finance(): array
{
    $transactions = finance_transactions();
    $programSessions = program_sessions();
    $earnings = array_merge($transactions, $programSessions);
    $payouts = finance_payouts();

    $mitras = [];
    foreach (query("SELECT id, name, email FROM users WHERE role = 'mitra' ORDER BY name")->fetchAll() as $row) {
        $mitras[$row['email']] = $row['name'];
    }
    // Akun Mitra yang sudah dihapus tetap tampil bila masih punya catatan uang.
    foreach ($earnings as $item) {
        if ($item['counselorEmail'] !== '') $mitras += [$item['counselorEmail'] => $item['counselorName']];
    }
    $balances = [];
    foreach ($mitras as $email => $name) {
        $balances[] = ['email' => $email, 'name' => $name] + mitra_balance(
            array_filter($earnings, fn($item) => $item['counselorEmail'] === $email),
            array_filter($payouts, fn($item) => $item['mitraEmail'] === $email)
        );
    }

    return [
        'transactions' => $transactions,
        'programSessions' => $programSessions,
        'payouts' => $payouts,
        'balances' => $balances,
        'entries' => array_map(fn($row) => [
            'id' => $row['id'],
            'kind' => $row['kind'],
            'category' => $row['category'],
            'amount' => (int) $row['amount'],
            'date' => $row['date'],
            'note' => $row['note'],
        ], query('SELECT * FROM finance_entries ORDER BY date DESC, created_at DESC')->fetchAll()),
        'entryCategories' => ENTRY_CATEGORIES,
        'settings' => array_diff_key(finance_settings(), ['registrationSince' => true]),
        'articleSaves' => array_map(fn($row) => ['id' => $row['article_id'], 'count' => (int) $row['total']], query(
            'SELECT article_id, COUNT(*) AS total FROM article_bookmarks GROUP BY article_id ORDER BY total DESC'
        )->fetchAll()),
    ];
}

function entry_columns(array $body): array
{
    $kind = (string) ($body['kind'] ?? '');
    $category = (string) ($body['category'] ?? '');
    $amount = filter_var($body['amount'] ?? null, FILTER_VALIDATE_INT);
    $date = (string) ($body['date'] ?? '');
    if (!in_array($category, ENTRY_CATEGORIES[$kind] ?? [], true)) {
        throw new ApiError('Pilih jenis dan kategori catatan kas.');
    }
    if ($amount === false || $amount < 1 || $amount > 1000000000) {
        throw new ApiError('Jumlah harus antara Rp1 dan Rp1.000.000.000.');
    }
    $parsed = DateTime::createFromFormat('!Y-m-d', $date);
    if (!$parsed || $parsed->format('Y-m-d') !== $date) {
        throw new ApiError('Tanggal belum benar.');
    }
    return [
        'kind' => $kind,
        'category' => $category,
        'amount' => $amount,
        'date' => $date,
        'note' => mb_substr(trim((string) ($body['note'] ?? '')), 0, 300),
    ];
}

function save_finance_settings(array $body): void
{
    $limits = [
        'counselorPercent' => ['Bagi hasil konselor (%)', 100],
        'serviceFee' => ['Biaya layanan', 100000],
        'registrationFee' => ['Biaya registrasi mitra', 10000000],
        'gatewayPercent' => ['Biaya payment gateway (%)', 10],
    ];
    $values = [];
    foreach ($limits as $key => [$label, $max]) {
        $type = $key === 'gatewayPercent' ? FILTER_VALIDATE_FLOAT : FILTER_VALIDATE_INT;
        $value = filter_var($body[$key] ?? null, $type);
        if ($value === false || $value < 0 || $value > $max) {
            throw new ApiError("$label harus antara 0 dan " . number_format($max, 0, ',', '.') . '.');
        }
        $values[] = $value;
    }
    // Sesi program yang sudah dipesan tetap memakai persentase lama.
    query(
        "UPDATE consultations SET counselor_percent = ? WHERE category = 'Instansi' AND counselor_percent IS NULL",
        [finance_settings()['counselorPercent']]
    );
    query(
        'UPDATE finance_settings SET counselor_percent = ?, service_fee = ?, registration_fee = ?, gateway_percent = ? WHERE id = 1',
        $values
    );
}
