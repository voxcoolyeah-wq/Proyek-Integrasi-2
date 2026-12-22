<?php
// Fungsi dasar: koneksi database, respons JSON, CORS, dan login.

date_default_timezone_set('UTC');

class ApiError extends Exception
{
    public int $status;

    public function __construct(string $message, int $status = 400)
    {
        parent::__construct($message);
        $this->status = $status;
    }
}

function config(string $key)
{
    static $config = null;
    if ($config === null) {
        $config = require __DIR__ . '/../config.php';
        // Key rahasia (Midtrans) disimpan terpisah agar tidak masuk GitHub.
        $local = __DIR__ . '/../config.local.php';
        if (is_file($local)) {
            $config = array_merge($config, (array) require $local);
        }
    }
    return $config[$key] ?? null;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
            config('db_host'),
            config('db_port'),
            config('db_name')
        );
        try {
            $pdo = new PDO($dsn, config('db_user'), config('db_pass'), [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            throw new ApiError(
                'Tidak bisa terhubung ke database. Pastikan MySQL di XAMPP sudah Start dan file calmmind.sql sudah diimpor.',
                500
            );
        }
        $pdo->exec("SET time_zone = '+00:00'");
    }
    return $pdo;
}

function query(string $sql, array $params = []): PDOStatement
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function send_json($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function handle_cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && in_array($origin, config('allowed_origins'), true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token');
        header('Access-Control-Max-Age: 86400');
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function request_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        throw new ApiError('Data yang dikirim bukan JSON yang valid.');
    }
    return $data;
}

function new_id(string $prefix): string
{
    return $prefix . '-' . substr(str_replace('.', '', uniqid('', true)), 0, 18);
}

// ---------------------------------------------------------
// LOGIN DENGAN TOKEN
// ---------------------------------------------------------

function bearer_token(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';
    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = array_change_key_case(apache_request_headers(), CASE_LOWER);
        $header = $headers['authorization'] ?? '';
    }
    if (preg_match('/Bearer\s+(\S+)/i', $header, $match)) {
        return $match[1];
    }
    return $_SERVER['HTTP_X_AUTH_TOKEN'] ?? '';
}

function issue_token(string $userId): string
{
    $token = bin2hex(random_bytes(32));
    $expires = date('Y-m-d H:i:s', time() + 86400 * (int) config('token_days'));
    query(
        'INSERT INTO auth_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
        [hash('sha256', $token), $userId, $expires]
    );
    // Bersihkan token yang sudah kedaluwarsa.
    query('DELETE FROM auth_tokens WHERE expires_at < UTC_TIMESTAMP()');
    return $token;
}

// Pengguna yang sedang login, atau null bila belum login.
function current_user(): ?array
{
    static $loaded = false;
    static $user = null;
    if ($loaded) {
        return $user;
    }
    $loaded = true;

    $token = bearer_token();
    if ($token === '') {
        return null;
    }

    $user = query(
        'SELECT u.* FROM auth_tokens t JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > UTC_TIMESTAMP() AND u.status = ?',
        [hash('sha256', $token), 'Aktif']
    )->fetch() ?: null;

    return $user;
}

function require_user(array $roles = []): array
{
    $user = current_user();
    if (!$user) {
        throw new ApiError('Sesi login berakhir. Silakan masuk kembali.', 401);
    }
    if ($roles && !in_array($user['role'], $roles, true)) {
        throw new ApiError('Kamu tidak memiliki akses untuk tindakan ini.', 403);
    }
    return $user;
}

function public_user(array $user): array
{
    return [
        'id' => $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'role' => $user['role'],
        'phone' => $user['phone'],
        'gender' => $user['gender'],
        'birthDate' => $user['birth_date'],
        'bio' => $user['bio'] ?? '',
        'photo' => $user['photo'] ?? '',
        'status' => $user['status'],
        'hasPassword' => $user['password_hash'] !== '',
        'createdAt' => iso_datetime($user['created_at']),
    ];
}

function iso_datetime(?string $value): ?string
{
    if ($value === null || $value === '') {
        return null;
    }
    return gmdate('Y-m-d\TH:i:s.000\Z', strtotime($value . ' UTC'));
}

function db_datetime($value): string
{
    $time = is_numeric($value) ? (int) ($value / 1000) : strtotime((string) $value);
    return gmdate('Y-m-d H:i:s', $time ?: time());
}

// ---------------------------------------------------------
// VALIDASI
// ---------------------------------------------------------

function valid_email(string $email): bool
{
    return (bool) filter_var($email, FILTER_VALIDATE_EMAIL);
}

function validate_password(string $password): void
{
    if (strlen($password) < 8 || !preg_match('/[A-Za-z]/', $password) || !preg_match('/\d/', $password)) {
        throw new ApiError('Password minimal 8 karakter dan memuat huruf serta angka.');
    }
}

function email_taken(string $email, ?string $exceptUserId = null): bool
{
    $row = query('SELECT id FROM users WHERE email = ?', [strtolower($email)])->fetch();
    return $row && $row['id'] !== $exceptUserId;
}
