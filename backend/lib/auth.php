<?php
// Endpoint akun: daftar, masuk, keluar, profil, dan lupa password.

// Akun baru User atau Mitra. $passwordHash kosong berarti akun hanya masuk lewat Google.
function create_account(string $name, string $email, string $passwordHash, string $role): array
{
    if (email_taken($email) || counselor_of($email)) {
        throw new ApiError('Email sudah terdaftar. Silakan gunakan email lain.', 409);
    }
    $id = new_id($role === 'mitra' ? 'MT' : 'CM');
    query(
        'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
        [$id, $name, $email, $passwordHash, $role]
    );
    if ($role === 'mitra') {
        // Mitra baru langsung masuk daftar konselor Admin.
        query(
            'INSERT INTO counselors (id, user_id, name, email, specialization, phone, status, experience, rating, sessions, available_days)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [(string) round(microtime(true) * 1000), $id, $name, $email, 'Konselor', '-', 'Aktif',
             'Mitra CalmMind', 'Baru', 'Mitra baru', '[]']
        );
    }
    return query('SELECT * FROM users WHERE id = ?', [$id])->fetch();
}

function require_active(array $user): void
{
    if ($user['status'] !== 'Aktif') {
        throw new ApiError('Akun kamu sedang dinonaktifkan. Hubungi Admin CalmMind.', 403);
    }
}

function handle_auth(string $method, string $action): void
{
    $body = in_array($method, ['POST', 'PUT', 'DELETE'], true) ? request_body() : [];

    // POST /auth/register  { name, email, password, role: user|mitra }
    if ($action === 'register' && $method === 'POST') {
        $name = trim((string) ($body['name'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $role = ($body['role'] ?? 'user') === 'mitra' ? 'mitra' : 'user';

        if (mb_strlen($name) < 3) throw new ApiError('Nama minimal terdiri dari 3 karakter.');
        if (!valid_email($email)) throw new ApiError('Format email belum benar, contoh: nama@email.com.');
        validate_password($password);
        $birthDate = (string) ($body['birthDate'] ?? '');
        if ($birthDate !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $birthDate)) {
            throw new ApiError('Tanggal lahir belum benar.');
        }
        $user = create_account($name, $email, password_hash($password, PASSWORD_DEFAULT), $role);

        // Data diri opsional dari formulir Daftar.
        $phone = mb_substr(trim((string) ($body['phone'] ?? '')), 0, 20);
        $gender = mb_substr(trim((string) ($body['gender'] ?? '')), 0, 30);
        query('UPDATE users SET phone = ?, gender = ?, birth_date = ? WHERE id = ?', [$phone, $gender, $birthDate, $user['id']]);
        if ($role === 'mitra' && $phone !== '') {
            query('UPDATE counselors SET phone = ? WHERE user_id = ?', [$phone, $user['id']]);
        }
        $user = query('SELECT * FROM users WHERE id = ?', [$user['id']])->fetch();
        send_json(['user' => public_user($user)], 201);
    }

    // POST /auth/login  { email, password }
    if ($action === 'login' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();

        if ($user && $user['password_hash'] === '') {
            throw new ApiError('Akun ini dibuat dengan Google. Masuk lewat tombol Google, atau buat password lewat Lupa password.', 401);
        }
        if (!$user || !password_verify($password, $user['password_hash'])) {
            throw new ApiError('Email atau password tidak sesuai. Silakan periksa kembali.', 401);
        }
        require_active($user);
        send_json(['token' => issue_token($user['id']), 'user' => public_user($user)]);
    }

    // GET /auth/config -> Client ID Google untuk browser (memang boleh terlihat publik)
    if ($action === 'config' && $method === 'GET') {
        send_json(['googleClientId' => google_client_id()]);
    }

    // POST /auth/google { credential, role?, password? }
    if ($action === 'google' && $method === 'POST') {
        google_login($body);
    }

    // POST /auth/logout
    if ($action === 'logout' && $method === 'POST') {
        $token = bearer_token();
        if ($token !== '') {
            query('DELETE FROM auth_tokens WHERE token_hash = ?', [hash('sha256', $token)]);
        }
        send_json(['ok' => true]);
    }

    // GET /auth/me  |  PUT /auth/me { name, email, phone, gender, birthDate, bio, photo }
    if ($action === 'me') {
        $me = require_user();
        // DELETE /auth/me { password } -> hapus akun sendiri (hanya Mitra)
        if ($method === 'DELETE') {
            if ($me['role'] !== 'mitra') {
                throw new ApiError('Akun ini tidak bisa dihapus sendiri. Hubungi Admin CalmMind.', 403);
            }
            // Akun yang dibuat lewat Google belum punya password.
            if ($me['password_hash'] !== '' && !password_verify((string) ($body['password'] ?? ''), $me['password_hash'])) {
                throw new ApiError('Password tidak sesuai. Akun belum dihapus.');
            }
            delete_mitra_account($me);
            send_json(['ok' => true]);
        }
        if ($method === 'PUT') {
            $name = trim((string) ($body['name'] ?? $me['name']));
            $email = strtolower(trim((string) ($body['email'] ?? $me['email'])));
            if (mb_strlen($name) < 3) throw new ApiError('Nama minimal terdiri dari 3 karakter.');
            if (!valid_email($email)) throw new ApiError('Format email belum benar.');
            if (email_taken($email, $me['id'])) {
                throw new ApiError('Email sudah digunakan akun lain.', 409);
            }
            $photo = $body['photo'] ?? $me['photo'];
            if ($photo && strlen($photo) > 3 * 1024 * 1024) {
                throw new ApiError('Ukuran foto maksimal 2 MB.');
            }
            query(
                'UPDATE users SET name = ?, email = ?, phone = ?, gender = ?, birth_date = ?, bio = ?, photo = ? WHERE id = ?',
                [
                    $name, $email,
                    (string) ($body['phone'] ?? $me['phone']),
                    (string) ($body['gender'] ?? $me['gender']),
                    (string) ($body['birthDate'] ?? $me['birth_date']),
                    (string) ($body['bio'] ?? $me['bio']),
                    (string) $photo,
                    $me['id'],
                ]
            );
            query('UPDATE consultations SET user_name = ? WHERE user_id = ?', [$name, $me['id']]);
            query('UPDATE subscriptions SET user_name = ? WHERE user_id = ?', [$name, $me['id']]);
            query('UPDATE community_posts SET author = ? WHERE user_id = ?', [$name, $me['id']]);
            rename_email_references($me['email'], $email);
            $me = query('SELECT * FROM users WHERE id = ?', [$me['id']])->fetch();
        }
        send_json(['user' => public_user($me)]);
    }

    // PUT /auth/password { currentPassword, password } -> ganti password sendiri
    if ($action === 'password' && $method === 'PUT') {
        $me = require_user();
        $password = (string) ($body['password'] ?? '');
        // Akun yang dibuat lewat Google belum punya password lama.
        if ($me['password_hash'] !== '' && !password_verify((string) ($body['currentPassword'] ?? ''), $me['password_hash'])) {
            throw new ApiError('Password saat ini tidak sesuai.');
        }
        validate_password($password);
        if (password_verify($password, $me['password_hash'])) {
            throw new ApiError('Password baru tidak boleh sama dengan password lama.');
        }
        query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $me['id']]);
        // Perangkat lain dikeluarkan, sesi ini tetap masuk.
        query('DELETE FROM auth_tokens WHERE user_id = ? AND token_hash <> ?', [$me['id'], hash('sha256', bearer_token())]);
        send_json(['ok' => true]);
    }

    // POST /auth/forgot-password { email } -> membuat kode 6 angka (berlaku 10 menit)
    if ($action === 'forgot-password' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        if (!$user) {
            throw new ApiError('Email belum terdaftar di CalmMind. Periksa kembali atau daftar akun baru.', 404);
        }
        if ($user['role'] === 'admin') {
            throw new ApiError('Password akun Admin tidak dapat diatur ulang dari halaman ini.', 403);
        }
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        query(
            'REPLACE INTO password_resets (email, code_hash, reset_token, expires_at) VALUES (?, ?, NULL, ?)',
            [$email, password_hash($code, PASSWORD_DEFAULT), gmdate('Y-m-d H:i:s', time() + 600)]
        );
        $response = ['ok' => true, 'expiresInMinutes' => 10];
        if (config('show_reset_code')) {
            $response['demoCode'] = $code; // XAMPP tidak bisa mengirim email
        }
        send_json($response);
    }

    // POST /auth/verify-code { email, code } -> resetToken
    if ($action === 'verify-code' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $reset = query('SELECT * FROM password_resets WHERE email = ?', [$email])->fetch();
        if (!$reset) {
            throw new ApiError('Sesi atur ulang tidak ditemukan. Kirim ulang kode verifikasi.');
        }
        if (strtotime($reset['expires_at'] . ' UTC') < time()) {
            throw new ApiError('Kode verifikasi sudah kedaluwarsa. Kirim ulang kode baru.');
        }
        if (!password_verify(trim((string) ($body['code'] ?? '')), $reset['code_hash'])) {
            throw new ApiError('Kode verifikasi tidak sesuai.');
        }
        $resetToken = bin2hex(random_bytes(32));
        query('UPDATE password_resets SET reset_token = ? WHERE email = ?', [hash('sha256', $resetToken), $email]);
        send_json(['resetToken' => $resetToken]);
    }

    // POST /auth/reset-password { email, resetToken, password }
    if ($action === 'reset-password' && $method === 'POST') {
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $reset = query('SELECT * FROM password_resets WHERE email = ?', [$email])->fetch();
        $tokenOk = $reset && $reset['reset_token']
            && hash_equals($reset['reset_token'], hash('sha256', (string) ($body['resetToken'] ?? '')))
            && strtotime($reset['expires_at'] . ' UTC') >= time();
        if (!$tokenOk) {
            throw new ApiError('Sesi atur ulang sudah berakhir. Kirim ulang kode verifikasi.');
        }
        validate_password($password);
        $user = query('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        if (password_verify($password, $user['password_hash'])) {
            throw new ApiError('Password baru tidak boleh sama dengan password lama.');
        }
        query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $user['id']]);
        query('DELETE FROM password_resets WHERE email = ?', [$email]);
        query('DELETE FROM auth_tokens WHERE user_id = ?', [$user['id']]); // keluarkan sesi lama
        send_json(['ok' => true]);
    }

    throw new ApiError('Alamat API tidak ditemukan.', 404);
}
