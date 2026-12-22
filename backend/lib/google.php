<?php
// Masuk dan daftar dengan akun Google (Google Identity Services).
// Browser mengirim ID token dari Google; keasliannya selalu diperiksa di sini.

const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v1/certs';

function google_client_id(): string
{
    return trim((string) config('google_client_id'));
}

// Tabel dibuat otomatis agar database lama tidak perlu diimpor ulang.
function ensure_google_table(): void
{
    if (query("SHOW TABLES LIKE 'google_accounts'")->fetch()) return;
    db()->exec('CREATE TABLE IF NOT EXISTS google_accounts (
        google_id  VARCHAR(64) NOT NULL PRIMARY KEY,
        user_id    VARCHAR(64) NOT NULL UNIQUE,
        created_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
    ) ENGINE=InnoDB');
}

// Kunci publik Google, berganti berkala sehingga diambil saat dibutuhkan.
function google_certs(): array
{
    if (!function_exists('curl_init') || !function_exists('openssl_verify')) {
        throw new ApiError('Aktifkan "extension=curl" dan "extension=openssl" di php.ini lalu Restart Apache.', 500);
    }
    $options = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
    ];
    // Di Windows, pakai daftar sertifikat milik Windows bila php.ini belum mengaturnya.
    if (PHP_OS_FAMILY === 'Windows' && defined('CURLSSLOPT_NATIVE_CA') && !ini_get('curl.cainfo')) {
        $options[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
    }
    $curl = curl_init(GOOGLE_CERTS_URL);
    curl_setopt_array($curl, $options);
    $raw = curl_exec($curl);
    if ($raw === false) {
        throw new ApiError('Tidak bisa terhubung ke Google: ' . curl_error($curl), 502);
    }
    $certs = json_decode($raw, true);
    if (curl_getinfo($curl, CURLINFO_RESPONSE_CODE) !== 200 || !is_array($certs)) {
        throw new ApiError('Google belum bisa dihubungi. Coba lagi sebentar.', 502);
    }
    return $certs;
}

function base64url_decode(string $value): string
{
    return (string) base64_decode(strtr($value, '-_', '+/'));
}

// Periksa tanda tangan, penerima, penerbit, dan masa berlaku token. Hasil: isi token.
function verify_google_token(string $token): array
{
    if (google_client_id() === '') {
        throw new ApiError('Login Google belum diatur. Isi google_client_id di file config.local.php (lihat README).', 503);
    }
    $invalid = new ApiError('Login Google tidak valid atau sudah kedaluwarsa. Silakan coba lagi.');

    $parts = explode('.', $token);
    if (count($parts) !== 3) throw $invalid;
    $header = json_decode(base64url_decode($parts[0]), true);
    $claims = json_decode(base64url_decode($parts[1]), true);
    if (!is_array($header) || !is_array($claims) || ($header['alg'] ?? '') !== 'RS256') throw $invalid;

    $cert = google_certs()[(string) ($header['kid'] ?? '')] ?? null;
    if (!$cert || openssl_verify("$parts[0].$parts[1]", base64url_decode($parts[2]), $cert, OPENSSL_ALGO_SHA256) !== 1) {
        throw $invalid;
    }
    if (($claims['aud'] ?? '') !== google_client_id()) throw $invalid;
    if (!in_array($claims['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)) throw $invalid;
    // Toleransi 5 menit untuk jam laptop yang sedikit meleset.
    if ((int) ($claims['exp'] ?? 0) < time() - 300) throw $invalid;
    if (empty($claims['sub'])) throw $invalid;
    if (!valid_email((string) ($claims['email'] ?? '')) || ($claims['email_verified'] ?? false) !== true) {
        throw new ApiError('Email akun Google ini belum terverifikasi.');
    }
    return $claims;
}

// POST /auth/google { credential, role?, password? }
// Hasil: { token, user }, atau { needs: 'role' | 'password', name, email } bila perlu satu langkah lagi.
function google_login(array $body): void
{
    $claims = verify_google_token((string) ($body['credential'] ?? ''));
    ensure_google_table();
    $googleId = (string) $claims['sub'];
    $email = strtolower($claims['email']);
    $name = trim((string) ($claims['name'] ?? ''));
    if (mb_strlen($name) < 3) $name = str_pad(strstr($email, '@', true), 3, '_');
    $name = mb_substr($name, 0, 120);

    $user = query(
        'SELECT u.* FROM google_accounts g JOIN users u ON u.id = g.user_id WHERE g.google_id = ?',
        [$googleId]
    )->fetch();

    if (!$user) {
        $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        if ($user) {
            link_google_account($user, $googleId, $name, $body);
        } else {
            $role = $body['role'] ?? '';
            if (!in_array($role, ['user', 'mitra'], true)) {
                send_json(['needs' => 'role', 'name' => $name, 'email' => $email]);
            }
            // Tanpa password: pemilik akun bisa membuatnya nanti dari halaman profil.
            db()->beginTransaction();
            $user = create_account($name, $email, '', $role);
            save_google_account($googleId, $user['id']);
            db()->commit();
        }
    }

    // Akun Admin tetap hanya bisa dibuka dengan password.
    if ($user['role'] === 'admin') {
        throw new ApiError('Akun Admin hanya bisa masuk dengan email dan password.', 403);
    }
    require_active($user);
    send_json(['token' => issue_token($user['id']), 'user' => public_user($user)]);
}

// Email saat mendaftar biasa tidak diverifikasi, jadi akun lama baru dihubungkan
// setelah passwordnya benar. Tanpa ini, orang lain bisa mendaftar lebih dulu memakai
// email korban lalu ikut masuk ke akun yang dipakai korban lewat Google.
function link_google_account(array $user, string $googleId, string $name, array $body): void
{
    if ($user['role'] === 'admin') return; // ditolak oleh google_login
    require_active($user);
    if (query('SELECT 1 FROM google_accounts WHERE user_id = ?', [$user['id']])->fetch()) {
        throw new ApiError('Email ini sudah terhubung dengan akun Google lain.', 409);
    }
    $password = (string) ($body['password'] ?? '');
    if ($password === '') {
        send_json(['needs' => 'password', 'name' => $name, 'email' => $user['email']]);
    }
    if (!password_verify($password, $user['password_hash'])) {
        throw new ApiError('Password tidak sesuai. Akun Google belum dihubungkan.');
    }
    save_google_account($googleId, $user['id']);
}

function save_google_account(string $googleId, string $userId): void
{
    query('INSERT INTO google_accounts (google_id, user_id) VALUES (?, ?)', [$googleId, $userId]);
}
