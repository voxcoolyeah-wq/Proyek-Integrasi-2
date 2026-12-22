<?php
// Penghubung ke Midtrans: membuat transaksi Snap, cek status, dan batal.
// Server Key hanya dipakai di sini dan tidak pernah dikirim ke browser.

function require_midtrans(): void
{
    if (!config('midtrans_server_key') || !config('midtrans_client_key')) {
        throw new ApiError(
            'Pembayaran Midtrans belum diatur. Isi Client Key dan Server Key di file config.local.php (lihat README).',
            503
        );
    }
}

// Alamat Snap.js dan Client Key untuk browser. Client Key memang boleh terlihat publik.
function midtrans_browser_config(): array
{
    $host = config('midtrans_production') ? 'app.midtrans.com' : 'app.sandbox.midtrans.com';
    return [
        'url' => "https://$host/snap/snap.js",
        'clientKey' => (string) config('midtrans_client_key'),
    ];
}

// Hasil: [kode HTTP, isi jawaban].
function midtrans_request(string $method, string $url, ?array $body = null): array
{
    require_midtrans();
    if (!function_exists('curl_init')) {
        throw new ApiError('Ekstensi curl di PHP belum aktif. Aktifkan "extension=curl" di php.ini lalu Restart Apache.', 500);
    }

    $options = [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 25,
        CURLOPT_HTTPHEADER => [
            'Accept: application/json',
            'Content-Type: application/json',
            'Authorization: Basic ' . base64_encode(trim((string) config('midtrans_server_key')) . ':'),
        ],
    ];
    if ($body !== null) {
        $options[CURLOPT_POSTFIELDS] = json_encode($body, JSON_UNESCAPED_UNICODE);
    }
    // Di Windows, pakai daftar sertifikat milik Windows bila php.ini belum mengaturnya.
    if (PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA') && !ini_get('curl.cainfo')) {
        $options[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
    }

    $curl = curl_init($url);
    curl_setopt_array($curl, $options);
    $raw = curl_exec($curl);
    $error = curl_error($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);

    if ($raw === false) {
        throw new ApiError('Tidak bisa terhubung ke Midtrans: ' . $error, 502);
    }
    if ($status === 401) {
        throw new ApiError(
            'Midtrans menolak key. Pastikan Server Key benar, berasal dari mode yang sama (Sandbox), dan punya izin Snap Checkout: Write.',
            502
        );
    }
    $data = json_decode($raw, true);
    return [$status, is_array($data) ? $data : []];
}

// Buat transaksi Snap. Hasil: token untuk membuka jendela pembayaran.
function midtrans_create_snap(array $transaction): string
{
    $host = config('midtrans_production') ? 'app.midtrans.com' : 'app.sandbox.midtrans.com';
    [$status, $data] = midtrans_request('POST', "https://$host/snap/v1/transactions", $transaction);
    if (empty($data['token'])) {
        $reason = implode(' ', (array) ($data['error_messages'] ?? [])) ?: "kode $status";
        throw new ApiError('Midtrans tidak bisa membuat transaksi: ' . $reason, 502);
    }
    return $data['token'];
}

function midtrans_api_url(string $orderId, string $action): string
{
    $host = config('midtrans_production') ? 'api.midtrans.com' : 'api.sandbox.midtrans.com';
    return "https://$host/v2/" . rawurlencode($orderId) . "/$action";
}

// Status transaksi, atau null bila pembeli belum memilih cara bayar di Snap
// (Midtrans belum mencatat transaksinya).
function midtrans_status(string $orderId): ?array
{
    [$status, $data] = midtrans_request('GET', midtrans_api_url($orderId, 'status'));
    if ($status === 404 || (string) ($data['status_code'] ?? '') === '404') {
        return null;
    }
    if (empty($data['transaction_status'])) {
        throw new ApiError('Status pembayaran belum bisa dibaca dari Midtrans. Coba lagi sebentar.', 502);
    }
    return $data;
}

function midtrans_cancel(string $orderId): void
{
    [$status, $data] = midtrans_request('POST', midtrans_api_url($orderId, 'cancel'));
    $code = (string) ($data['status_code'] ?? $status);
    if (!in_array($code, ['200', '404'], true)) {
        throw new ApiError('Midtrans tidak bisa membatalkan pembayaran ini: ' . ($data['status_message'] ?? "kode $code"), 502);
    }
}

// Nama cara bayar yang mudah dibaca, misalnya "Virtual Account BCA".
function midtrans_method_label(array $status): string
{
    $type = strtolower((string) ($status['payment_type'] ?? ''));
    if ($type === 'bank_transfer') {
        $bank = $status['va_numbers'][0]['bank'] ?? (isset($status['permata_va_number']) ? 'permata' : '');
        return trim('Virtual Account ' . strtoupper($bank));
    }
    if ($type === 'cstore') {
        return ucfirst((string) ($status['store'] ?? 'Minimarket'));
    }
    $labels = [
        'credit_card' => 'Kartu Debit/Kredit',
        'echannel' => 'Mandiri Bill Payment',
        'qris' => 'QRIS',
        'gopay' => 'GoPay',
        'shopeepay' => 'ShopeePay',
        'dana' => 'DANA',
    ];
    return $labels[$type] ?? ($type === '' ? 'Midtrans' : ucwords(str_replace('_', ' ', $type)));
}
