<?php
// =========================================================
// PEMBAYARAN (Midtrans Snap)
//
// Alur:
// 1. User menekan Bayar -> tabel payments mencatat tagihan (harga dari database)
//    dan Midtrans memberi token untuk membuka jendela Snap.
// 2. Setelah User membayar, server MENANYAKAN status ke Midtrans. Kabar dari
//    browser atau webhook hanya jadi pemicu, bukan bukti pembayaran.
// 3. Bila lunas, barulah langganan aktif atau konsultasi dikirim ke Mitra.
// =========================================================

const PAYMENT_PENDING = 'Menunggu Pembayaran';
const SUBSCRIPTION_PAY_MINUTES = 24 * 60;
// Jam konsultasi ditahan selama batas waktu bayar ini.
const CONSULTATION_PAY_MINUTES = 60;

// Tabel dibuat otomatis agar database lama tidak perlu diimpor ulang.
// Struktur yang sama ada di database/calmmind.sql.
function ensure_payments_table(): void
{
    static $ready = false;
    if ($ready) return;
    if (!query("SHOW TABLES LIKE 'payments'")->fetch()) {
        db()->exec("CREATE TABLE IF NOT EXISTS payments (
            id              VARCHAR(50)  NOT NULL PRIMARY KEY,
            user_id         VARCHAR(64)  NOT NULL,
            type            VARCHAR(20)  NOT NULL,
            reference_id    VARCHAR(64)  NULL,
            item_name       VARCHAR(160) NOT NULL,
            amount          INT          NOT NULL,
            status          VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Pembayaran',
            payment_method  VARCHAR(60)  NULL,
            payload         JSON         NULL,
            counselor_email VARCHAR(160) NULL,
            slot_date       DATE         NULL,
            slot_time       VARCHAR(5)   NULL,
            snap_token      VARCHAR(100) NULL,
            expires_at      DATETIME     NOT NULL,
            paid_at         DATETIME     NULL,
            created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX (user_id),
            INDEX (counselor_email, slot_date)
        ) ENGINE=InnoDB");
    }
    ensure_finance_tables();
    $ready = true;
}

function handle_payments(string $method, ?string $id, string $action): void
{
    ensure_payments_table();

    // Webhook Midtrans (tanpa login). Isi kiriman tidak dipercaya begitu saja:
    // status selalu ditanyakan ulang ke Midtrans.
    if ($method === 'POST' && $id === 'notification') {
        $payment = find_payment((string) (request_body()['order_id'] ?? ''));
        if ($payment) sync_payment($payment);
        send_json(['ok' => true]);
    }

    // Mitra hanya membayar biaya registrasi; langganan dan konsultasi dibeli User.
    if ($method === 'POST' && $id === 'registration') {
        $payment = start_registration_payment(require_user(['mitra']));
        send_json(payment_response(['payment' => present_payment($payment)]), 201);
    }
    $me = require_user(in_array($id, ['subscription', 'consultation'], true) ? ['user'] : ['user', 'mitra']);

    if ($method === 'GET' && $id === null) {
        send_json(payment_response(['payments' => list_payments($me)]));
    }
    if ($method === 'POST' && $id === 'subscription') {
        $payment = start_subscription_payment($me, request_body());
        send_json(payment_response(['payment' => present_payment($payment)]), 201);
    }
    if ($method === 'POST' && $id === 'consultation') {
        send_json(payment_response(start_consultation_payment($me, request_body())), 201);
    }

    if ($method === 'POST' && $id !== null && in_array($action, ['sync', 'cancel'], true)) {
        $payment = find_payment($id);
        if (!$payment || $payment['user_id'] !== $me['id']) {
            throw new ApiError('Pembayaran tidak ditemukan.', 404);
        }
        $payment = sync_payment($payment);
        if ($action === 'cancel' && $payment['status'] === PAYMENT_PENDING) {
            midtrans_cancel($payment['id']);
            query('UPDATE payments SET status = ? WHERE id = ? AND status = ?', ['Dibatalkan', $payment['id'], PAYMENT_PENDING]);
            $payment = find_payment($payment['id']);
        }
        send_json(payment_response(['payment' => present_payment($payment)]));
    }

    throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
}

function payment_response(array $data): array
{
    return $data + ['snap' => midtrans_browser_config(), 'serviceFee' => finance_settings()['serviceFee']];
}

function find_payment(string $id): ?array
{
    return query('SELECT * FROM payments WHERE id = ?', [$id])->fetch() ?: null;
}

function present_payment(array $row): array
{
    return [
        'id' => $row['id'],
        'type' => $row['type'],
        'referenceId' => $row['reference_id'],
        'itemName' => $row['item_name'],
        'amount' => (int) $row['amount'],
        'status' => $row['status'],
        'paymentMethod' => $row['payment_method'],
        'counselorEmail' => $row['counselor_email'],
        'slotDate' => $row['slot_date'],
        'slotTime' => $row['slot_time'],
        'snapToken' => $row['status'] === PAYMENT_PENDING ? $row['snap_token'] : null,
        'expiresAt' => iso_datetime($row['expires_at']),
        'createdAt' => iso_datetime($row['created_at']),
    ];
}

function list_payments(array $me): array
{
    $rows = query('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [$me['id']])->fetchAll();
    return array_map(function ($row) {
        if ($row['status'] === PAYMENT_PENDING) {
            try {
                $row = sync_payment($row);
            } catch (ApiError $e) {
                error_log('[CalmMind API] Cek status ' . $row['id'] . ': ' . $e->getMessage());
            }
        }
        return present_payment($row);
    }, $rows);
}

// ---------------------------------------------------------
// MEMBUAT TAGIHAN
// ---------------------------------------------------------

function start_subscription_payment(array $me, array $body): array
{
    $plan = query('SELECT * FROM plans WHERE id = ? AND active = 1 AND price > 0', [$body['planId'] ?? ''])->fetch();
    if (!$plan) {
        throw new ApiError('Paket langganan tidak ditemukan.');
    }

    // Pelanggan yang naik ke paket lebih mahal cukup membayar selisihnya.
    $current = active_subscription($me);
    $credit = upgrade_credit($plan, $current);
    $amount = (int) $plan['price'] - $credit;

    // Menekan Bayar dua kali untuk paket yang sama membuka tagihan yang sama.
    $pending = query(
        'SELECT * FROM payments WHERE user_id = ? AND type = ? AND status = ? AND expires_at > UTC_TIMESTAMP()',
        [$me['id'], 'Langganan', PAYMENT_PENDING]
    )->fetchAll();
    foreach ($pending as $payment) {
        $payload = json_decode($payment['payload'], true);
        if ($payload['planId'] !== $plan['id']) continue;
        $sameUpgrade = ($payload['upgradeFrom'] ?? null) === ($credit > 0 ? $current['id'] : null);
        if ((int) $payment['amount'] === $amount && $sameUpgrade && $payment['snap_token']) {
            return $payment;
        }
        // Harganya sudah berubah: tutup tagihan lama agar tidak terbayar dua kali.
        if (sync_payment($payment)['status'] === 'Lunas') {
            throw new ApiError('Pembayaran untuk paket ini sudah lunas. Muat ulang halaman ini.', 409);
        }
        midtrans_cancel($payment['id']);
        query('UPDATE payments SET status = ? WHERE id = ? AND status = ?', ['Dibatalkan', $payment['id'], PAYMENT_PENDING]);
    }

    return create_payment($me, [
        'type' => 'Langganan',
        'item_name' => $credit > 0 ? "{$plan['name']} (upgrade dari {$current['plan_name']})" : $plan['name'],
        'amount' => $amount,
        'payload' => [
            'planId' => $plan['id'],
            'planName' => $plan['name'],
            'price' => $amount,
            'upgradeCredit' => $credit,
            'upgradeFrom' => $credit > 0 ? $current['id'] : null,
            'periodLabel' => $plan['period_label'],
            'periodMonths' => max(1, (int) $plan['period_months']),
            'sessionQuota' => (int) $plan['session_quota'],
            'discount' => (int) $plan['discount'],
        ],
    ], SUBSCRIPTION_PAY_MINUTES, '/berlangganan');
}

// Potongan upgrade: harga penuh paket yang sedang berjalan, bila paket baru lebih mahal.
// Sama dengan getUpgradeCredit() di src/utils/subscriptionData.js.
function upgrade_credit(array $plan, ?array $current): int
{
    if (!$current || $current['plan_id'] === $plan['id']) return 0;
    $value = (int) $current['price'] + (int) $current['upgrade_credit'];
    return $value < (int) $plan['price'] ? $value : 0;
}

// Pesan sesi konsultasi. Dengan serviceId: Konsultasi Khusus (harga layanan,
// diskon, dan kuota langganan). Tanpa serviceId: konsultasi biasa (tarif konselor).
// Hasil: ['payment' => ...] bila perlu dibayar, atau ['consultation' => ...] bila gratis.
function start_consultation_payment(array $me, array $body): array
{
    $own = query(
        'SELECT id FROM payments WHERE user_id = ? AND counselor_email = ? AND slot_date = ? AND slot_time = ? AND status = ? AND expires_at > UTC_TIMESTAMP()',
        [$me['id'], strtolower((string) ($body['counselorEmail'] ?? '')), (string) ($body['date'] ?? ''), (string) ($body['time'] ?? ''), PAYMENT_PENDING]
    )->fetch();
    if ($own) {
        throw new ApiError('Kamu masih punya pembayaran untuk jadwal ini. Lanjutkan atau batalkan lewat bagian Menunggu pembayaran.', 409);
    }

    return empty($body['serviceId'])
        ? start_regular_consultation($me, $body)
        : start_special_consultation($me, $body);
}

// Aturan umum konsultasi (konselor aktif, jadwal kosong, pemilik) berlaku untuk keduanya.
function new_consultation(array $me, array $body): array
{
    $input = array_intersect_key($body, array_flip(
        ['counselorEmail', 'date', 'time', 'method', 'topic', 'description', 'screening']
    ));
    return resource('consultations')['prepare']($me, $input, null);
}

function start_regular_consultation(array $me, array $body): array
{
    if (!in_array($body['method'] ?? '', ['Video Call', 'Chat'], true)) {
        throw new ApiError('Pilih metode konsultasi Video Call atau Chat.');
    }
    unset($body['screening']);
    // Tarif per sesi diambil dari data konselor yang diatur Admin.
    $item = new_consultation($me, $body);
    $item['paymentStatus'] = 'Lunas';

    if ($item['price'] <= 0) {
        $item['paymentMethod'] = 'Gratis';
        $id = insert_paid_item('consultations', $me, $item);
        return ['consultation' => find_item('consultations', $me, $id)];
    }
    return create_consultation_payment(
        $me, $item, 'Konsultasi Reguler', 'Konsultasi dengan ' . $item['counselorName'], '/konsultasi'
    );
}

function start_special_consultation(array $me, array $body): array
{
    $service = query('SELECT * FROM special_services WHERE id = ? AND active = 1', [$body['serviceId']])->fetch();
    if (!$service) {
        throw new ApiError('Layanan Konsultasi Khusus tidak ditemukan.');
    }
    $item = new_consultation($me, array_merge($body, ['method' => $service['method']]));

    $subscription = active_subscription($me);
    $price = special_price($service, $subscription);
    $item = array_merge($item, [
        'category' => 'Khusus',
        'serviceId' => $service['id'],
        'serviceName' => $service['name'],
        'serviceDuration' => $service['duration'],
        'basePrice' => $price['base'],
        'discount' => $price['discount'],
        'price' => $price['total'],
        'usesQuota' => $price['usesQuota'],
        'subscriptionId' => $subscription['id'] ?? null,
        'packageSessions' => (int) $service['session_count'] > 1 ? (int) $service['session_count'] : null,
        'paymentStatus' => 'Lunas',
    ]);

    if ($price['total'] === 0) {
        $item['paymentMethod'] = $price['usesQuota'] ? 'Kuota langganan' : 'Diskon langganan';
        $id = in_transaction(function () use ($me, $item, $price, $subscription) {
            if ($price['usesQuota']) {
                $used = query(
                    'UPDATE subscriptions SET quota_used = quota_used + 1 WHERE id = ? AND quota_used < session_quota',
                    [$subscription['id']]
                )->rowCount();
                if (!$used) throw new ApiError('Kuota sesi sudah habis. Muat ulang halaman ini.', 409);
            }
            return insert_paid_item('consultations', $me, $item);
        });
        return ['consultation' => find_item('consultations', $me, $id)];
    }

    return create_consultation_payment(
        $me, $item, 'Konsultasi', 'Konsultasi Khusus: ' . $service['name'], '/konsultasi-khusus'
    );
}

// Tagihan konsultasi menahan jam konselor sampai batas waktu bayar.
// Biaya layanan ditambahkan di luar harga sesi dan tidak ikut dibagi ke konselor.
function create_consultation_payment(array $me, array $item, string $type, string $name, string $page): array
{
    $serviceFee = finance_settings()['serviceFee'];
    $payment = create_payment($me, [
        'type' => $type,
        'item_name' => $name,
        'amount' => $item['price'] + $serviceFee,
        'service_fee' => $serviceFee,
        'payload' => $item,
        'counselor_email' => $item['counselorEmail'],
        'slot_date' => $item['date'],
        'slot_time' => $item['time'],
    ], CONSULTATION_PAY_MINUTES, $page);
    return ['payment' => present_payment($payment)];
}

function create_payment(array $me, array $data, int $minutes, string $page): array
{
    require_midtrans();
    $now = time();
    $id = 'CM-' . gmdate('ymd', $now) . '-' . bin2hex(random_bytes(6));
    $settings = finance_settings();
    $serviceFee = $data['service_fee'] ?? 0;
    $row = array_merge($data, [
        // Tarif saat ini disalin agar riwayat keuangan tidak berubah nanti.
        'counselor_percent' => $settings['counselorPercent'],
        'gateway_percent' => $settings['gatewayPercent'],
        'id' => $id,
        'user_id' => $me['id'],
        'item_name' => mb_substr($data['item_name'], 0, 160),
        'payload' => json_encode($data['payload'], JSON_UNESCAPED_UNICODE),
        'status' => PAYMENT_PENDING,
        'expires_at' => gmdate('Y-m-d H:i:s', $now + $minutes * 60),
    ]);
    // Dicatat lebih dulu supaya jam konsultasi langsung tertahan.
    insert_row('payments', $row);

    $transaction = [
        'transaction_details' => ['order_id' => $id, 'gross_amount' => $data['amount']],
        'item_details' => array_merge([[
            'id' => str_replace(' ', '-', strtolower($data['type'])),
            'name' => mb_substr($data['item_name'], 0, 50),
            'price' => $data['amount'] - $serviceFee,
            'quantity' => 1,
        ]], $serviceFee > 0 ? [[
            'id' => 'biaya-layanan',
            'name' => 'Biaya layanan',
            'price' => $serviceFee,
            'quantity' => 1,
        ]] : []),
        'customer_details' => ['first_name' => $me['name'], 'email' => $me['email']],
        'credit_card' => ['secure' => true],
        'expiry' => [
            'start_time' => gmdate('Y-m-d H:i:s', $now + 7 * 3600) . ' +0700',
            'unit' => 'minute',
            'duration' => $minutes,
        ],
    ];
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if (in_array($origin, config('allowed_origins'), true)) {
        $transaction['callbacks'] = ['finish' => $origin . $page];
    }

    try {
        $token = midtrans_create_snap($transaction);
    } catch (ApiError $e) {
        query('DELETE FROM payments WHERE id = ?', [$id]);
        throw $e;
    }
    query('UPDATE payments SET snap_token = ? WHERE id = ?', [$token, $id]);
    return find_payment($id);
}

// Langganan yang masih berjalan milik User.
function active_subscription(array $me): ?array
{
    return query(
        "SELECT * FROM subscriptions WHERE user_id = ? AND status <> 'Dibatalkan' AND end_date >= ? ORDER BY created_at DESC LIMIT 1",
        [$me['id'], date_wib()]
    )->fetch() ?: null;
}

// Sama dengan calculateSpecialPrice() di src/utils/subscriptionData.js.
function special_price(array $service, ?array $subscription): array
{
    $base = (int) $service['price'];
    $quotaLeft = $subscription ? (int) $subscription['session_quota'] - (int) $subscription['quota_used'] : 0;
    // Kuota hanya berlaku untuk satu sesi, bukan paket beberapa sesi.
    if ($quotaLeft > 0 && (int) $service['session_count'] <= 1) {
        return ['base' => $base, 'discount' => $base, 'total' => 0, 'usesQuota' => true];
    }
    $discount = (int) round($base * (int) ($subscription['discount'] ?? 0) / 100);
    return ['base' => $base, 'discount' => $discount, 'total' => max(0, $base - $discount), 'usesQuota' => false];
}

function date_wib(string $modify = 'now'): string
{
    return (new DateTime($modify, new DateTimeZone('Asia/Jakarta')))->format('Y-m-d');
}

// ---------------------------------------------------------
// MEMERIKSA DAN MENYELESAIKAN PEMBAYARAN
// ---------------------------------------------------------

// Samakan status di database dengan status di Midtrans.
function sync_payment(array $payment): array
{
    if ($payment['status'] === 'Lunas') return $payment;

    $status = midtrans_status($payment['id']);
    $next = payment_status_from($status, $payment);
    if ($next === 'Lunas') {
        if ((int) round((float) ($status['gross_amount'] ?? 0)) !== (int) $payment['amount']) {
            throw new ApiError('Jumlah pembayaran di Midtrans tidak sesuai dengan tagihan.', 409);
        }
        complete_payment($payment['id'], midtrans_method_label($status));
    } elseif ($payment['status'] === PAYMENT_PENDING && $next !== PAYMENT_PENDING) {
        query('UPDATE payments SET status = ? WHERE id = ? AND status = ?', [$next, $payment['id'], PAYMENT_PENDING]);
    }
    return find_payment($payment['id']);
}

function payment_status_from(?array $status, array $payment): string
{
    if ($status === null) {
        return strtotime($payment['expires_at'] . ' UTC') < time() ? 'Kedaluwarsa' : PAYMENT_PENDING;
    }
    switch ($status['transaction_status']) {
        case 'settlement':
            return 'Lunas';
        case 'capture': // kartu: "challenge" masih perlu ditinjau di dashboard Midtrans
            return ($status['fraud_status'] ?? 'accept') === 'accept' ? 'Lunas' : PAYMENT_PENDING;
        case 'expire':
            return 'Kedaluwarsa';
        case 'cancel':
            return 'Dibatalkan';
        case 'failure':
            return 'Gagal';
        default: // pending, atau deny (User masih bisa mencoba cara bayar lain)
            return strtotime($payment['expires_at'] . ' UTC') + 300 < time() && $status['transaction_status'] === 'deny'
                ? 'Gagal'
                : PAYMENT_PENDING;
    }
}

// Aktifkan pembelian tepat satu kali, walau webhook dan browser datang bersamaan.
function complete_payment(string $id, string $methodLabel): void
{
    in_transaction(function () use ($id, $methodLabel) {
        $payment = query('SELECT * FROM payments WHERE id = ? FOR UPDATE', [$id])->fetch();
        if (!$payment || $payment['status'] === 'Lunas') return;

        $user = query('SELECT * FROM users WHERE id = ?', [$payment['user_id']])->fetch();
        $referenceId = null;
        // Biaya registrasi Mitra cukup ditandai lunas, tidak ada yang perlu diaktifkan.
        if ($user && $payment['type'] !== REGISTRATION_PAYMENT) {
            $item = json_decode($payment['payload'], true);
            $item['userEmail'] = $user['email'];
            $item['userName'] = $user['name'];
            $item['paymentMethod'] = $methodLabel;
            if ($payment['type'] === ORG_PAYMENT_TYPE) {
                $referenceId = activate_organization_program($item);
            } else {
                $referenceId = $payment['type'] === 'Langganan'
                    ? activate_subscription($user, $item)
                    : insert_paid_item('consultations', $user, $item);
            }
        }
        query(
            "UPDATE payments SET status = 'Lunas', payment_method = ?, reference_id = ?, paid_at = UTC_TIMESTAMP() WHERE id = ?",
            [$methodLabel, $referenceId, $id]
        );
    });
}

function activate_subscription(array $user, array $item): string
{
    $today = date_wib();
    $months = (int) $item['periodMonths'];
    $start = $today;
    $end = date_wib("+$months months");
    $quotaUsed = 0;

    // Upgrade membayar selisih, jadi masa aktif dihitung sejak paket lama dimulai
    // dan kuota yang sudah terpakai tetap terhitung.
    $previous = empty($item['upgradeFrom']) ? null : query(
        "SELECT * FROM subscriptions WHERE id = ? AND user_id = ? AND status <> 'Dibatalkan' FOR UPDATE",
        [$item['upgradeFrom'], $user['id']]
    )->fetch();
    if ($previous) {
        $start = $previous['start_date'];
        $end = max(date_wib("$start +$months months"), $previous['end_date']);
        $quotaUsed = min((int) $previous['quota_used'], (int) $item['sessionQuota']);
    }

    // Paket lama yang masih berjalan digantikan paket baru.
    query(
        "UPDATE subscriptions SET status = 'Dibatalkan', auto_renew = 0, replaced_at = ? WHERE user_id = ? AND status <> 'Dibatalkan' AND end_date >= ?",
        [$today, $user['id'], $today]
    );
    $id = insert_paid_item('subscriptions', $user, array_merge($item, [
        'quotaUsed' => $quotaUsed,
        'startDate' => $start,
        'endDate' => $end,
        'autoRenew' => true,
        'status' => 'Aktif',
    ]));
    if ($previous) {
        // Sesi yang batal setelah upgrade mengembalikan kuota ke paket baru.
        query('UPDATE consultations SET subscription_id = ? WHERE subscription_id = ?', [$id, $previous['id']]);
    }
    return $id;
}

// Simpan langganan/konsultasi yang sudah lunas dengan id baru.
function insert_paid_item(string $name, array $user, array $item): string
{
    $res = resource($name);
    $id = new_id(($item['category'] ?? '') === 'Khusus' ? 'KSK' : $res['prefix']);
    unset($item['createdAt']);
    if (!empty($item['packageSessions']) && empty($item['packageId'])) {
        $item['packageId'] = $id; // sesi pertama menjadi induk paket
        $item['sessionNumber'] = 1;
    }
    $columns = array_filter(write_columns($res, $item), fn($value) => $value !== null);
    insert_row($res['table'], ['id' => $id, 'user_id' => $user['id']] + $columns);
    return $id;
}

function insert_row(string $table, array $columns): void
{
    $names = implode(', ', array_keys($columns));
    $marks = implode(', ', array_fill(0, count($columns), '?'));
    query("INSERT INTO $table ($names) VALUES ($marks)", array_values($columns));
}

function in_transaction(callable $work)
{
    db()->beginTransaction();
    try {
        $result = $work();
        db()->commit();
        return $result;
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

// ---------------------------------------------------------
// JAM YANG SEDANG MENUNGGU PEMBAYARAN
// ---------------------------------------------------------

// Tambahan 5 menit memberi waktu untuk pembayaran di detik terakhir.
const HELD_SLOT_SQL = "status = 'Menunggu Pembayaran' AND expires_at > UTC_TIMESTAMP() - INTERVAL 5 MINUTE";

function slot_held(string $counselorEmail, string $date, string $time): bool
{
    ensure_payments_table();
    return (bool) query(
        "SELECT 1 FROM payments WHERE counselor_email = ? AND slot_date = ?
         AND ABS(TIME_TO_SEC(CONCAT(slot_time, ':00')) - TIME_TO_SEC(CONCAT(?, ':00'))) < 3600 AND " . HELD_SLOT_SQL,
        [$counselorEmail, $date, $time]
    )->fetch();
}

function held_slots(): array
{
    ensure_payments_table();
    return query(
        'SELECT counselor_email, slot_date AS date, slot_time AS time FROM payments WHERE counselor_email IS NOT NULL AND ' . HELD_SLOT_SQL
    )->fetchAll();
}
