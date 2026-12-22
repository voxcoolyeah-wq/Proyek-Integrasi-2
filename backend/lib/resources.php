<?php
// =========================================================
// DAFTAR DATA (RESOURCE) CALMMIND
// Setiap resource = satu tabel MySQL + aturan siapa boleh membaca/mengubah.
// Kunci "fields": nama kolom di JSON frontend => [kolom tabel, tipe].
// Tipe: id, str, int, bool, json, date, datetime.
// =========================================================

function is_role(?array $me, string ...$roles): bool
{
    return $me !== null && in_array($me['role'], $roles, true);
}

function counselor_of(string $email): ?array
{
    return query('SELECT * FROM counselors WHERE email = ?', [strtolower($email)])->fetch() ?: null;
}

const ACTIVE_BOOKING = ['Menunggu Konfirmasi', 'Dikonfirmasi'];
const BOOKING_STATUSES = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Selesai', 'Ditolak', 'Dibatalkan'];

// ---------------------------------------------------------
// ATURAN KONSULTASI
// ---------------------------------------------------------

function user_account(string $email): array
{
    $user = query("SELECT * FROM users WHERE email = ? AND role = 'user'", [strtolower(trim($email))])->fetch();
    if (!$user) {
        throw new ApiError('Pengguna tidak ditemukan. Pilih pengguna yang terdaftar.');
    }
    return $user;
}

// Jam konsultasi di CalmMind memakai WIB.
function require_future_slot(array $item): void
{
    $start = DateTime::createFromFormat('Y-m-d H:i', $item['date'] . ' ' . $item['time'], new DateTimeZone('Asia/Jakarta'));
    if (!$start) {
        throw new ApiError('Tanggal atau jam konsultasi belum benar.');
    }
    if ($start->getTimestamp() <= time()) {
        throw new ApiError('Pilih jadwal di waktu mendatang.');
    }
}

// Agenda yang ditulis sendiri oleh Mitra (bukan dari konsultasi) menutup jamnya.
const OWN_AGENDA_SQL = "type = 'Konsultasi' AND consultation_id IS NULL AND status <> 'Dibatalkan'";

function agenda_blocks(array $item): bool
{
    [$hour, $minute] = explode(':', $item['time']);
    $end = sprintf('%02d:%02d', (int) $hour + 1, (int) $minute);
    return (bool) query(
        'SELECT 1 FROM mitra_schedules WHERE mitra_email = ? AND date = ? AND start_time < ? AND end_time > ? AND ' . OWN_AGENDA_SQL,
        [$item['counselorEmail'], $item['date'], $end, $item['time']]
    )->fetch();
}

function require_free_slot(array $item, ?array $old): void
{
    if (!in_array($item['status'], ACTIVE_BOOKING, true)) return;
    // Satu sesi memakan waktu 60 menit, jadi jam yang berhimpitan juga dianggap terisi.
    $taken = query(
        "SELECT id FROM consultations WHERE counselor_email = ? AND date = ? AND status IN (?, ?) AND id <> ?
         AND ABS(TIME_TO_SEC(CONCAT(time, ':00')) - TIME_TO_SEC(CONCAT(?, ':00'))) < 3600",
        [$item['counselorEmail'], $item['date'], ...ACTIVE_BOOKING, ...[(string) ($old['id'] ?? ''), $item['time']]]
    )->fetch();
    if ($taken || agenda_blocks($item) || slot_held($item['counselorEmail'], $item['date'], $item['time'])) {
        throw new ApiError('Jadwal tersebut sudah tidak tersedia. Pilih waktu lain.', 409);
    }
}

// User: ubah jadwal/topik atau batalkan, selama belum dikonfirmasi Mitra.
function prepare_user_booking_change(array $item, array $old): array
{
    if ($old['status'] !== 'Menunggu Konfirmasi') {
        throw new ApiError('Pengajuan ini sudah diproses, jadi tidak bisa diubah atau dibatalkan lagi.');
    }
    if (($item['status'] ?? '') === 'Dibatalkan') {
        return array_merge($old, ['status' => 'Dibatalkan']);
    }
    $next = $old;
    // Metode Konsultasi Khusus mengikuti layanan yang sudah dibayar.
    $editable = $old['category'] === 'Khusus'
        ? ['date', 'time', 'description']
        : ['date', 'time', 'method', 'topic', 'description'];
    foreach ($editable as $key) {
        if (array_key_exists($key, $item)) $next[$key] = $item[$key];
    }
    if (empty($next['date']) || empty($next['time']) || empty($next['method']) || trim((string) $next['topic']) === '') {
        throw new ApiError('Lengkapi tanggal, waktu, dan topik konsultasi.');
    }
    if ($next['date'] !== $old['date'] || $next['time'] !== $old['time']) {
        require_future_slot($next);
        require_free_slot($next, $old);
    }
    return $next;
}

// Mitra: ubah status dan tulis catatan hasil sesi.
function prepare_mitra_booking_change(array $item, array $old): array
{
    $status = $item['status'] ?? $old['status'];
    if (!in_array($status, BOOKING_STATUSES, true)) {
        throw new ApiError('Status konsultasi tidak dikenal.');
    }
    $note = trim((string) ($item['counselorNote'] ?? ''));
    if ($note !== (string) $old['counselorNote'] && !in_array($status, ['Dikonfirmasi', 'Selesai'], true)) {
        throw new ApiError('Catatan sesi hanya bisa ditulis untuk konsultasi yang dikonfirmasi atau selesai.');
    }
    $next = array_merge($old, ['status' => $status, 'counselorNote' => mb_substr($note, 0, 2000)]);
    if (!in_array($old['status'], ACTIVE_BOOKING, true)) {
        require_free_slot($next, $old);
    }
    return $next;
}

// Jadwal dari konsultasi yang masih berjalan diatur lewat halaman Konsultasi.
function require_unlocked_schedule(array $schedule): void
{
    if (empty($schedule['consultationId'])) return;
    $status = query('SELECT status FROM consultations WHERE id = ?', [$schedule['consultationId']])->fetchColumn();
    if ($status === 'Dikonfirmasi') {
        throw new ApiError('Jadwal ini berasal dari konsultasi aktif. Ubah lewat halaman Konsultasi.');
    }
}

// Jadwal Mitra selalu mengikuti konsultasi yang dikonfirmasi.
function sync_booking_schedule(array $item): void
{
    $id = (string) $item['id'];
    if ($item['status'] === 'Menunggu Konfirmasi') {
        query('DELETE FROM mitra_schedules WHERE consultation_id = ?', [$id]);
        return;
    }
    if (in_array($item['status'], ['Dibatalkan', 'Ditolak'], true)) {
        query("UPDATE mitra_schedules SET status = 'Dibatalkan' WHERE consultation_id = ?", [$id]);
        return;
    }
    $end = date('H:i', strtotime($item['time'] . ' +1 hour'));
    $status = $item['status'] === 'Selesai' ? 'Selesai' : 'Terjadwal';
    if (query('SELECT id FROM mitra_schedules WHERE consultation_id = ?', [$id])->fetch()) {
        query(
            'UPDATE mitra_schedules SET mitra_email = ?, date = ?, start_time = ?, end_time = ?, status = ? WHERE consultation_id = ?',
            [$item['counselorEmail'], $item['date'], $item['time'], $end, $status, $id]
        );
    } elseif ($status === 'Terjadwal') {
        query(
            'INSERT INTO mitra_schedules (id, mitra_email, consultation_id, title, date, start_time, end_time, type, status, note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [new_id('JD'), $item['counselorEmail'], $id, 'Konsultasi ' . $item['userName'],
             $item['date'], $item['time'], $end, 'Konsultasi', $status, $item['topic']]
        );
    }
}

// Kembalikan kuota langganan bila sesi yang memakai kuota batal.
function release_quota(array $item): void
{
    if (!empty($item['usesQuota']) && !empty($item['subscriptionId'])) {
        query('UPDATE subscriptions SET quota_used = GREATEST(0, quota_used - 1) WHERE id = ?', [$item['subscriptionId']]);
    }
}

// Pakai kuota lagi bila sesi yang sudah batal diaktifkan kembali.
function retake_quota(array $item): void
{
    if (!empty($item['usesQuota']) && !empty($item['subscriptionId'])) {
        query('UPDATE subscriptions SET quota_used = LEAST(session_quota, quota_used + 1) WHERE id = ?', [$item['subscriptionId']]);
    }
}

// Dipakai saat akun dihapus agar jam konsultasinya terbuka kembali.
function cancel_active_consultations(string $column, string $value): void
{
    if (!in_array($column, ['user_id', 'counselor_email'], true)) return;
    $rows = query(
        "SELECT * FROM consultations WHERE $column = ? AND status IN (?, ?)",
        [$value, ...ACTIVE_BOOKING]
    )->fetchAll();
    foreach ($rows as $row) {
        query("UPDATE consultations SET status = 'Dibatalkan' WHERE id = ?", [$row['id']]);
        query("UPDATE mitra_schedules SET status = 'Dibatalkan' WHERE consultation_id = ?", [$row['id']]);
        release_quota(['usesQuota' => $row['uses_quota'], 'subscriptionId' => $row['subscription_id']]);
    }
}

// Hapus akun Mitra beserta data pribadinya. Akun User hanya dihapus oleh Admin.
function delete_mitra_account(array $user): void
{
    cancel_active_consultations('counselor_email', $user['email']);
    query('DELETE FROM mitra_schedules WHERE mitra_email = ?', [$user['email']]);
    query('DELETE FROM counselors WHERE email = ?', [$user['email']]);
    query('DELETE FROM users WHERE id = ?', [$user['id']]);
}

// Artikel yang ditulis Mitra ini.
function owns_article(?array $me, array $article): bool
{
    return is_role($me, 'mitra') && $article['authorId'] !== '' && $article['authorId'] === $me['id'];
}

function resources(): array
{
    static $resources = null;
    if ($resources !== null) {
        return $resources;
    }

    $resources = [

        // ---------------- PENGGUNA (dikelola Admin) ----------------
        'users' => [
            'table' => 'users',
            'prefix' => 'CM',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'email' => ['email', 'str'],
                'phone' => ['phone', 'str'],
                'status' => ['status', 'str'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => fn($me) => is_role($me, 'admin') ? ["role = 'user'", []] : null,
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin'),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                $item['email'] = strtolower(trim($item['email'] ?? ''));
                if (!valid_email($item['email'])) {
                    throw new ApiError('Format email belum benar.');
                }
                if (email_taken($item['email'], $old['id'] ?? $item['id'])) {
                    throw new ApiError('Email sudah digunakan akun lain.', 409);
                }
                if (!empty($item['password'])) {
                    validate_password((string) $item['password']);
                }
                unset($item['createdAt']);
                return $item;
            },
            'extraInsert' => fn($me, $item) => [
                'role' => 'user',
                'password_hash' => password_hash(($item['password'] ?? '') ?: config('default_user_password'), PASSWORD_DEFAULT),
            ],
            'afterSave' => function ($me, array $item, ?array $old) {
                if (!$old) return;
                // Admin boleh mengatur ulang password; sesi login lama dikeluarkan.
                if (!empty($item['password'])) {
                    query('UPDATE users SET password_hash = ? WHERE id = ?', [password_hash($item['password'], PASSWORD_DEFAULT), $old['id']]);
                    query('DELETE FROM auth_tokens WHERE user_id = ?', [$old['id']]);
                }
                query('UPDATE consultations SET user_name = ? WHERE user_id = ?', [$item['name'], $old['id']]);
                query('UPDATE subscriptions SET user_name = ? WHERE user_id = ?', [$item['name'], $old['id']]);
                query('UPDATE community_posts SET author = ? WHERE user_id = ?', [$item['name'], $old['id']]);
                rename_email_references($old['email'], $item['email']);
            },
            'beforeDelete' => fn($me, $old) => cancel_active_consultations('user_id', (string) $old['id']),
        ],

        // ---------------- KONSELOR / MITRA ----------------
        'partners' => [
            'table' => 'counselors',
            'prefix' => 'KS',
            'order' => 'created_at ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'email' => ['email', 'str'],
                'specialization' => ['specialization', 'str'],
                'phone' => ['phone', 'str'],
                'status' => ['status', 'str'],
                'experience' => ['experience', 'str'],
                'rating' => ['rating', 'str'],
                'sessions' => ['sessions', 'str'],
                'price' => ['price', 'int'],
                'description' => ['description', 'str'],
                'availableDays' => ['available_days', 'json'],
                'gender' => ['gender', 'str'],
                'education' => ['education', 'str'],
                'biography' => ['biography', 'str'],
                'photo' => ['photo', 'str'],
            ],
            // Semua orang boleh melihat daftar konselor (untuk halaman Konsultasi).
            'scope' => fn($me) => ['1 = 1', []],
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin')
                || (is_role($me, 'mitra') && $old['email'] === $me['email']),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                $item['email'] = strtolower(trim($item['email'] ?? ''));
                if (!valid_email($item['email'])) {
                    throw new ApiError('Format email konselor belum benar.');
                }
                $other = counselor_of($item['email']);
                if ($other && (string) $other['id'] !== (string) ($old['id'] ?? $item['id'])) {
                    throw new ApiError('Email konselor sudah terdaftar.', 409);
                }
                // Email milik akun User, Admin, atau Mitra lain tidak bisa dipakai konselor.
                $account = query('SELECT role FROM users WHERE email = ?', [$item['email']])->fetch();
                $conflict = $old ? $old['email'] !== $item['email'] : ($account['role'] ?? '') !== 'mitra';
                if ($account && $conflict) {
                    throw new ApiError('Email sudah digunakan akun lain.', 409);
                }
                if ($old && is_role($me, 'mitra')) {
                    // Mitra hanya boleh mengubah profilnya, bukan status/harga/rating.
                    foreach (['status', 'price', 'rating', 'sessions', 'availableDays'] as $locked) {
                        $item[$locked] = $old[$locked];
                    }
                }
                return $item;
            },
            'afterSave' => function ($me, array $item, ?array $old) {
                $user = query('SELECT * FROM users WHERE email = ?', [$old['email'] ?? $item['email']])->fetch();
                if ($user && $user['role'] === 'mitra') {
                    // Sinkronkan akun mitra dengan data konselor.
                    query(
                        'UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?',
                        [$item['name'], $item['email'], $item['phone'] === '-' ? '' : $item['phone'], $user['id']]
                    );
                    if ($old && $old['email'] !== $item['email']) {
                        rename_email_references($old['email'], $item['email']);
                    }
                    query('UPDATE counselors SET user_id = ? WHERE id = ?', [$user['id'], $item['id']]);
                } elseif (!$user) {
                    // Admin menambah konselor baru: buatkan akun Mitra dengan password awal.
                    $userId = new_id('MT');
                    query(
                        'INSERT INTO users (id, name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?, ?)',
                        [$userId, $item['name'], $item['email'],
                         password_hash(config('default_mitra_password'), PASSWORD_DEFAULT), 'mitra',
                         $item['phone'] === '-' ? '' : $item['phone']]
                    );
                    query('UPDATE counselors SET user_id = ? WHERE id = ?', [$userId, $item['id']]);
                }
                if ($old && $old['name'] !== $item['name']) {
                    query('UPDATE consultations SET counselor_name = ? WHERE counselor_email = ?', [$item['name'], $item['email']]);
                }
            },
            // Menghapus konselor juga menghapus akun Mitra dan jadwalnya.
            'beforeDelete' => function ($me, $old) {
                cancel_active_consultations('counselor_email', $old['email']);
                query('DELETE FROM mitra_schedules WHERE mitra_email = ?', [$old['email']]);
                query("DELETE FROM users WHERE email = ? AND role = 'mitra'", [$old['email']]);
            },
            'present' => function ($me, array $item) {
                // Nomor HP konselor hanya untuk Admin dan pemiliknya.
                if (!is_role($me, 'admin') && !(is_role($me, 'mitra') && $me['email'] === $item['email'])) {
                    $item['phone'] = '-';
                }
                return $item;
            },
        ],

        // ---------------- KONSULTASI ----------------
        'consultations' => [
            'table' => 'consultations',
            'prefix' => 'KNS',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'userEmail' => ['user_email', 'str'],
                'userName' => ['user_name', 'str'],
                'counselorId' => ['counselor_id', 'str'],
                'counselorEmail' => ['counselor_email', 'str'],
                'counselorName' => ['counselor_name', 'str'],
                'specialty' => ['specialty', 'str'],
                'category' => ['category', 'str'],
                'serviceId' => ['service_id', 'str'],
                'serviceName' => ['service_name', 'str'],
                'serviceDuration' => ['service_duration', 'str'],
                'date' => ['date', 'date'],
                'time' => ['time', 'str'],
                'method' => ['method', 'str'],
                'topic' => ['topic', 'str'],
                'description' => ['description', 'str'],
                'screening' => ['screening', 'json'],
                'basePrice' => ['base_price', 'int'],
                'discount' => ['discount', 'int'],
                'price' => ['price', 'int'],
                'usesQuota' => ['uses_quota', 'bool'],
                'subscriptionId' => ['subscription_id', 'str'],
                'paymentMethod' => ['payment_method', 'str'],
                'paymentStatus' => ['payment_status', 'str'],
                'status' => ['status', 'str'],
                'counselorNote' => ['counselor_note', 'str'],
                'packageId' => ['package_id', 'str'],
                'packageSessions' => ['package_sessions', 'int'],
                'sessionNumber' => ['session_number', 'int'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'select' => "*, (SELECT COUNT(*) FROM consultations p WHERE p.package_id = t.package_id
                AND p.status NOT IN ('Dibatalkan', 'Ditolak')) AS package_used",
            // Sisa sesi paket yang belum dijadwalkan.
            'present' => function ($me, array $item, array $row) {
                $item['packageLeft'] = max(0, (int) $row['package_sessions'] - (int) $row['package_used']);
                return $item;
            },
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'mitra')) return ['counselor_email = ?', [$me['email']]];
                if (is_role($me, 'user')) return ['user_id = ? AND hidden_by_user = 0', [$me['id']]];
                return null;
            },
            // User memesan lewat /payments/consultation agar sesi dibayar lebih dulu.
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin')
                || (is_role($me, 'mitra') && $old['counselorEmail'] === $me['email'])
                || (is_role($me, 'user') && $old['userEmail'] === $me['email']),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if ($old) require_package_room($item, $old);
                if ($old && is_role($me, 'user')) return prepare_user_booking_change($item, $old);
                if ($old && is_role($me, 'mitra')) return prepare_mitra_booking_change($item, $old);

                // Pengajuan baru dari User, atau data yang dibuat/diubah Admin.
                foreach (['date', 'time', 'method', 'topic', 'counselorEmail'] as $required) {
                    if (empty($item[$required])) {
                        throw new ApiError('Data konsultasi belum lengkap.');
                    }
                }
                $counselor = counselor_of($item['counselorEmail']);
                $counselorChanged = !$old || $old['counselorEmail'] !== strtolower($item['counselorEmail']);
                if ($counselorChanged) {
                    if (!$counselor || $counselor['status'] !== 'Aktif') {
                        throw new ApiError('Konselor tidak ditemukan atau sedang tidak aktif.');
                    }
                    $item['counselorId'] = $counselor['email'];
                    $item['counselorEmail'] = $counselor['email'];
                    $item['counselorName'] = $counselor['name'];
                    $item['specialty'] = $counselor['specialization'];
                }

                if (is_role($me, 'admin')) {
                    $item['status'] = $item['status'] ?? 'Menunggu Konfirmasi';
                    if (!in_array($item['status'], BOOKING_STATUSES, true)) {
                        throw new ApiError('Status konsultasi tidak dikenal.');
                    }
                    $owner = $old ? null : user_account($item['userEmail'] ?? '');
                } else {
                    // Dipanggil dari lib/payments.php. Harga dan pembayaran tidak
                    // pernah diambil dari browser.
                    $item = array_intersect_key($item, array_flip(
                        ['counselorEmail', 'date', 'time', 'method', 'topic', 'description', 'screening']
                    ));
                    $item += [
                        'counselorId' => $counselor['email'],
                        'counselorName' => $counselor['name'],
                        'specialty' => $counselor['specialization'],
                        'price' => (int) $counselor['price'],
                    ];
                    $item['status'] = 'Menunggu Konfirmasi';
                    $item['counselorNote'] = '';
                    $owner = $me;
                    require_future_slot($item);
                }
                if ($owner) {
                    $item['userEmail'] = $owner['email'];
                    $item['userName'] = $owner['name'];
                } elseif ($old) {
                    // Pemilik konsultasi tidak bisa dipindahkan ke akun lain.
                    $item['userEmail'] = $old['userEmail'];
                    $item['userName'] = $old['userName'];
                }
                $item['category'] = $item['category'] ?? 'Reguler';
                require_free_slot($item, $old);
                return $item;
            },
            'extraInsert' => fn($me, $item) => [
                'user_id' => user_account($item['userEmail'])['id'],
            ],
            'afterSave' => function ($me, array $item, ?array $old) {
                sync_booking_schedule($item);
                if (!$old) return;
                $closed = ['Dibatalkan', 'Ditolak'];
                $wasClosed = in_array($old['status'], $closed, true);
                $isClosed = in_array($item['status'], $closed, true);
                if (in_array($old['status'], ACTIVE_BOOKING, true) && $isClosed) release_quota($item);
                if ($wasClosed && !$isClosed) retake_quota($item);
            },
            'beforeDelete' => function ($me, $old) {
                query('DELETE FROM mitra_schedules WHERE consultation_id = ?', [$old['id']]);
                if (in_array($old['status'], ACTIVE_BOOKING, true)) release_quota($old);
            },
        ],

        // ---------------- JADWAL MITRA ----------------
        'schedules' => [
            'table' => 'mitra_schedules',
            'prefix' => 'JD',
            'order' => 'date ASC, start_time ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'mitraEmail' => ['mitra_email', 'str'],
                'consultationId' => ['consultation_id', 'str'],
                'title' => ['title', 'str'],
                'date' => ['date', 'date'],
                'start' => ['start_time', 'str'],
                'end' => ['end_time', 'str'],
                'type' => ['type', 'str'],
                'status' => ['status', 'str'],
                'note' => ['note', 'str'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'mitra')) return ['mitra_email = ?', [$me['email']]];
                // User hanya perlu waktu ketersediaan untuk memilih jam booking.
                return ["type = 'Ketersediaan' AND status <> 'Dibatalkan'", []];
            },
            'canCreate' => fn($me) => is_role($me, 'mitra'),
            'canUpdate' => fn($me, $old) => is_role($me, 'mitra') && $old['mitraEmail'] === $me['email'],
            'canDelete' => fn($me, $old) => is_role($me, 'mitra') && $old['mitraEmail'] === $me['email'],
            'prepare' => function ($me, array $item, ?array $old) {
                if (empty($item['title']) || empty($item['date']) || empty($item['start']) || empty($item['end'])) {
                    throw new ApiError('Judul, tanggal, dan jam jadwal wajib diisi.');
                }
                if ($item['end'] <= $item['start']) {
                    throw new ApiError('Jam selesai harus lebih besar dari jam mulai.');
                }
                if ($old) {
                    require_unlocked_schedule($old);
                }
                $item['mitraEmail'] = $me['email'];
                $item['consultationId'] = $old['consultationId'] ?? null;
                return $item;
            },
            'beforeDelete' => fn($me, $old) => require_unlocked_schedule($old),
        ],

        // ---------------- CHAT KONSULTASI ----------------
        'chats' => [
            'table' => 'chat_messages',
            'prefix' => 'MSG',
            'order' => 'created_at ASC, id ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'consultationId' => ['consultation_id', 'str'],
                'from' => ['sender_role', 'str'],
                'name' => ['sender_name', 'str'],
                'text' => ['text', 'str'],
                'at' => ['created_at', 'datetime'],
                'edited' => ['edited', 'bool'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'mitra')) {
                    return ['consultation_id IN (SELECT id FROM consultations WHERE counselor_email = ?)', [$me['email']]];
                }
                if (is_role($me, 'user')) {
                    return ['consultation_id IN (SELECT id FROM consultations WHERE user_id = ?)', [$me['id']]];
                }
                return null;
            },
            'canCreate' => fn($me) => is_role($me, 'user', 'mitra'),
            // Scope membatasi ke konsultasi sendiri; tiap peran hanya punya satu peserta.
            'canUpdate' => fn($me, $old) => $old['from'] === $me['role'],
            'canDelete' => fn($me, $old) => is_role($me, 'admin') || $old['from'] === $me['role'],
            'prepare' => function ($me, array $item, ?array $old) {
                $consultationId = $old['consultationId'] ?? $item['consultationId'] ?? '';
                $consultation = query('SELECT * FROM consultations WHERE id = ?', [$consultationId])->fetch();
                $isParticipant = $consultation && (
                    $consultation['user_id'] === $me['id'] || $consultation['counselor_email'] === $me['email']
                );
                if (!$isParticipant) {
                    throw new ApiError('Kamu bukan peserta konsultasi ini.', 403);
                }
                if ($consultation['status'] !== 'Dikonfirmasi') {
                    throw new ApiError('Chat hanya bisa dipakai saat konsultasi sudah dikonfirmasi.');
                }
                $text = trim((string) ($item['text'] ?? ''));
                if ($text === '') {
                    throw new ApiError('Pesan tidak boleh kosong.');
                }
                if ($old) {
                    return array_merge($old, ['text' => mb_substr($text, 0, 1000), 'edited' => true]);
                }
                $item['text'] = mb_substr($text, 0, 1000);
                $item['edited'] = false;
                $item['from'] = $me['role'];
                $item['name'] = $me['name'];
                $item['at'] = gmdate('c');
                return $item;
            },
        ],

        // ---------------- ARTIKEL ----------------
        'articles' => [
            'table' => 'articles',
            'prefix' => 'ART',
            'order' => 'date DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'title' => ['title', 'str'],
                'category' => ['category', 'str'],
                'author' => ['author', 'str'],
                'status' => ['status', 'str'],
                'date' => ['date', 'date'],
                'excerpt' => ['excerpt', 'str'],
                'content' => ['content', 'str'],
                'videoUrl' => ['video_url', 'str'],
                'authorId' => ['author_id', 'str'],
            ],
            // Mitra melihat artikel yang terbit dan semua tulisannya sendiri, termasuk draf.
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'mitra')) return ["(status = 'Terbit' OR author_id = ?)", [$me['id']]];
                return ["status = 'Terbit'", []];
            },
            'canCreate' => fn($me) => is_role($me, 'admin', 'mitra'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin') || owns_article($me, $old),
            'canDelete' => fn($me, $old) => is_role($me, 'admin') || owns_article($me, $old),
            'present' => function ($me, array $item) {
                // Video edukasi khusus pelanggan: alamatnya tidak dikirim ke User lain.
                $item['isVideo'] = $item['videoUrl'] !== '';
                $locked = !$me || ($me['role'] === 'user' && !active_subscription($me));
                if ($locked) $item['videoUrl'] = '';
                return $item;
            },
            'prepare' => function ($me, array $item, ?array $old) {
                if (empty(trim($item['title'] ?? '')) || empty(trim($item['content'] ?? ''))) {
                    throw new ApiError('Judul dan isi artikel wajib diisi.');
                }
                $item['videoUrl'] = trim((string) ($item['videoUrl'] ?? ''));
                if ($item['videoUrl'] !== '' && !preg_match('#^https?://((www|m)\.)?(youtube\.com|youtu\.be)/#i', $item['videoUrl'])) {
                    throw new ApiError('Tautan video harus dari YouTube.');
                }
                $item['authorId'] = $old['authorId'] ?? '';
                if (is_role($me, 'mitra')) {
                    $item['authorId'] = $me['id'];
                    $item['author'] = $me['name'];
                    $item['status'] = ($item['status'] ?? '') === 'Terbit' ? 'Terbit' : 'Draft';
                }
                $item['date'] = $item['date'] ?? gmdate('Y-m-d');
                return $item;
            },
        ],

        // ---------------- PAKET LANGGANAN ----------------
        'plans' => [
            'table' => 'plans',
            'prefix' => 'plan',
            'order' => 'sort_order ASC, price ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'price' => ['price', 'int'],
                'periodMonths' => ['period_months', 'int'],
                'periodLabel' => ['period_label', 'str'],
                'description' => ['description', 'str'],
                'features' => ['features', 'json'],
                'sessionQuota' => ['session_quota', 'int'],
                'discount' => ['discount', 'int'],
                'recommended' => ['recommended', 'bool'],
                'active' => ['active', 'bool'],
                'sortOrder' => ['sort_order', 'int'],
            ],
            'scope' => fn($me) => ['1 = 1', []],
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin'),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => fn($me, $item, $old) => $old ? $item : with_last_order('plans', $item),
            'beforeDelete' => function ($me, $old) {
                if (query('SELECT 1 FROM subscriptions WHERE plan_id = ?', [$old['id']])->fetch()) {
                    throw new ApiError('Paket ini sudah pernah dibeli pengguna. Nonaktifkan saja agar riwayat tetap utuh.', 409);
                }
            },
        ],

        // ---------------- LAYANAN KONSULTASI KHUSUS ----------------
        'services' => [
            'table' => 'special_services',
            'prefix' => 'svc',
            'order' => 'sort_order ASC, price ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'method' => ['method', 'str'],
                'duration' => ['duration', 'str'],
                'price' => ['price', 'int'],
                'description' => ['description', 'str'],
                'icon' => ['icon', 'str'],
                'sessionCount' => ['session_count', 'int'],
                'active' => ['active', 'bool'],
                'sortOrder' => ['sort_order', 'int'],
            ],
            'scope' => fn($me) => ['1 = 1', []],
            'prepare' => fn($me, $item, $old) => $old ? $item : with_last_order('special_services', $item),
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin'),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
        ],

        // ---------------- LANGGANAN PENGGUNA ----------------
        'subscriptions' => [
            'table' => 'subscriptions',
            'prefix' => 'SUB',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'userEmail' => ['user_email', 'str'],
                'userName' => ['user_name', 'str'],
                'planId' => ['plan_id', 'str'],
                'planName' => ['plan_name', 'str'],
                'price' => ['price', 'int'],
                'periodLabel' => ['period_label', 'str'],
                'sessionQuota' => ['session_quota', 'int'],
                'discount' => ['discount', 'int'],
                'quotaUsed' => ['quota_used', 'int'],
                'startDate' => ['start_date', 'date'],
                'endDate' => ['end_date', 'date'],
                'paymentMethod' => ['payment_method', 'str'],
                'autoRenew' => ['auto_renew', 'bool'],
                'status' => ['status', 'str'],
                'replacedAt' => ['replaced_at', 'date'],
                // price adalah uang yang dibayar; harga penuh paket = price + upgradeCredit.
                'upgradeCredit' => ['upgrade_credit', 'int'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'user')) return ['user_id = ? AND hidden_by_user = 0', [$me['id']]];
                return null;
            },
            // User membeli paket lewat /payments/subscription.
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin')
                || (is_role($me, 'user') && $old['userEmail'] === $me['email']),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if ($old) {
                    if (is_role($me, 'admin')) {
                        if (!in_array($item['status'], ['Aktif', 'Dibatalkan'], true)) {
                            throw new ApiError('Status langganan tidak dikenal.');
                        }
                        if (empty($item['endDate']) || $item['endDate'] < $old['startDate']) {
                            throw new ApiError('Tanggal berakhir tidak boleh sebelum tanggal mulai.');
                        }
                        $next = $old;
                        foreach (['endDate', 'autoRenew', 'quotaUsed', 'sessionQuota', 'status', 'replacedAt'] as $key) {
                            $next[$key] = $item[$key];
                        }
                        $next['quotaUsed'] = max(0, min((int) $next['quotaUsed'], (int) $next['sessionQuota']));
                        return $next;
                    }
                    // User hanya boleh mengatur pengingat perpanjangan. Kuota dihitung server.
                    return array_merge($old, ['autoRenew' => !empty($item['autoRenew'])]);
                }
                $plan = query('SELECT * FROM plans WHERE id = ? AND active = 1', [$item['planId'] ?? ''])->fetch();
                if (!$plan) {
                    throw new ApiError('Paket langganan tidak ditemukan.');
                }
                if (empty($item['paymentMethod'])) {
                    throw new ApiError('Pilih metode pembayaran terlebih dahulu.');
                }
                $owner = user_account($item['userEmail'] ?? '');
                // Harga dan kuota selalu diambil dari paket di database.
                $start = gmdate('Y-m-d');
                $months = max(1, (int) $plan['period_months']);
                return array_merge($item, [
                    'userEmail' => $owner['email'],
                    'userName' => $owner['name'],
                    'planName' => $plan['name'],
                    'price' => (int) $plan['price'],
                    'periodLabel' => $plan['period_label'],
                    'sessionQuota' => (int) $plan['session_quota'],
                    'discount' => (int) $plan['discount'],
                    'upgradeCredit' => 0,
                    'quotaUsed' => 0,
                    'startDate' => $start,
                    'endDate' => $item['endDate'] ?? gmdate('Y-m-d', strtotime("+$months months")),
                    'status' => 'Aktif',
                ]);
            },
            'extraInsert' => fn($me, $item) => [
                'user_id' => user_account($item['userEmail'])['id'],
            ],
        ],

        // ---------------- MOOD TRACKER ----------------
        'moodEntries' => [
            'table' => 'mood_entries',
            'prefix' => 'MOOD',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'mood' => ['mood', 'str'],
                'note' => ['note', 'str'],
                'date' => ['created_at', 'datetime'],
            ],
            'scope' => fn($me) => $me ? ['user_id = ?', [$me['id']]] : null,
            'canCreate' => fn($me) => $me !== null,
            'canUpdate' => fn($me, $old) => true, // scope sudah membatasi milik sendiri
            'canDelete' => fn($me, $old) => true,
            'prepare' => function ($me, array $item, ?array $old) {
                if (empty($item['mood'])) throw new ApiError('Pilih suasana hati terlebih dahulu.');
                $item['date'] = $item['date'] ?? gmdate('c');
                return $item;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
        ],

        // ---------------- SELF ASSESSMENT ----------------
        'selfAssessments' => [
            'table' => 'self_assessments',
            'prefix' => 'SA',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'score' => ['score', 'int'],
                'category' => ['category', 'str'],
                'testType' => ['test_type', 'str'],
                'answers' => ['answers', 'json'],
                'note' => ['note', 'str'],
                'date' => ['created_at', 'datetime'],
            ],
            'scope' => fn($me) => $me ? ['user_id = ?', [$me['id']]] : null,
            'canCreate' => fn($me) => $me !== null,
            'canUpdate' => fn($me, $old) => true,
            'canDelete' => fn($me, $old) => true,
            'prepare' => function ($me, array $item, ?array $old) {
                $score = $item['score'] ?? null;
                if (!is_int($score) || $score < 0 || $score > 24 || empty($item['category'])) {
                    throw new ApiError('Hasil refleksi belum lengkap.');
                }
                $type = (string) ($item['testType'] ?? '');
                if (!$old && in_array($type, ['burnout', 'kesepian'], true) && !active_subscription($me)) {
                    throw new ApiError('Tes ini khusus pelanggan. Berlangganan dulu untuk membukanya.', 403);
                }
                $item['date'] = $item['date'] ?? gmdate('c');
                return $item;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
        ],

        // ---------------- COMMUNITY ----------------
        'communityPosts' => [
            'table' => 'community_posts',
            'prefix' => 'POST',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'author' => ['author', 'str'],
                'initials' => ['initials', 'str'],
                'category' => ['category', 'str'],
                'time' => ['time', 'str'],
                'content' => ['content', 'str'],
                'comments' => ['comments', 'json'],
            ],
            'select' => '*, (SELECT COUNT(*) FROM community_likes l WHERE l.post_id = t.id) AS like_count, '
                . '(SELECT COUNT(*) FROM community_likes l WHERE l.post_id = t.id AND l.user_id = :me) AS liked_by_me',
            // Pengunjung tanpa akun boleh membaca cerita, tetapi tanpa nama dan isi komentar.
            'scope' => fn($me) => ['1 = 1', []],
            'canCreate' => fn($me) => $me !== null,
            // Suka dan komentar punya alamat sendiri di lib/community.php.
            'canUpdate' => fn($me, $old) => $old['owner'],
            'canDelete' => fn($me, $old) => is_role($me, 'admin') || $old['owner'],
            'present' => function ($me, array $item, array $row) {
                $item['likes'] = (int) $row['base_likes'] + (int) $row['like_count'];
                $item['liked'] = (int) $row['liked_by_me'] > 0;
                $item['owner'] = $me !== null && $row['user_id'] === $me['id'];
                $item['comments'] = present_comments($item['comments'] ?? [], $me);
                if ($me === null) {
                    $item['author'] = 'Anggota CalmMind';
                    $item['initials'] = 'AC';
                    $item['commentCount'] = count($item['comments']);
                    $item['comments'] = [];
                }
                return $item;
            },
            'prepare' => function ($me, array $item, ?array $old) {
                $content = trim((string) ($item['content'] ?? ''));
                if (mb_strlen($content) < 10) throw new ApiError('Ceritamu minimal 10 karakter.');
                $item['content'] = mb_substr($content, 0, 1000);
                if (empty($item['category'])) throw new ApiError('Pilih kategori cerita.');
                $item['author'] = $old['author'] ?? $me['name'];
                if ($old) {
                    unset($item['comments']);
                } else {
                    $item['comments'] = [];
                }
                return $item;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
        ],

        'communityReports' => [
            'table' => 'community_reports',
            'prefix' => 'REPORT',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'targetId' => ['target_id', 'str'],
                'postId' => ['post_id', 'str'],
                'targetType' => ['target_type', 'str'],
                'reportedAuthor' => ['reported_author', 'str'],
                'reportedContent' => ['reported_content', 'str'],
                'reporter' => ['reporter', 'str'],
                'reason' => ['reason', 'str'],
                'details' => ['details', 'str'],
                'status' => ['status', 'str'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                return $me ? ['user_id = ?', [$me['id']]] : null;
            },
            'canCreate' => fn($me) => $me !== null,
            // Pelapor boleh mengubah laporannya selama belum ditinjau.
            'canUpdate' => fn($me, $old) => is_role($me, 'admin') || $old['status'] === 'Menunggu',
            'canDelete' => fn($me, $old) => is_role($me, 'admin') || $old['status'] === 'Menunggu',
            'prepare' => function ($me, array $item, ?array $old) {
                if (!$old) {
                    $item['reporter'] = $me['name'];
                    $item['status'] = 'Menunggu';
                    return $item;
                }
                $editable = is_role($me, 'admin') ? ['status'] : ['reason', 'details'];
                $next = $old;
                foreach ($editable as $key) {
                    $next[$key] = $item[$key];
                }
                if (!in_array($next['status'], ['Menunggu', 'Ditindak', 'Tidak Melanggar'], true)) {
                    throw new ApiError('Status laporan tidak dikenal.');
                }
                return $next;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
        ],
    ];

    // Data program perusahaan dan sekolah (lib/organizations.php).
    $resources += organization_resources();

    return $resources;
}

// Paket dan layanan baru tampil di urutan paling akhir.
function with_last_order(string $table, array $item): array
{
    if (empty($item['sortOrder'])) {
        $item['sortOrder'] = 1 + (int) query("SELECT MAX(sort_order) FROM $table")->fetchColumn();
    }
    return $item;
}

// Ganti email lama di data terkait saat akun mengganti email.
function rename_email_references(string $old, string $new): void
{
    if ($old === $new) return;
    query('UPDATE consultations SET user_email = ? WHERE user_email = ?', [$new, $old]);
    query('UPDATE consultations SET counselor_email = ?, counselor_id = ? WHERE counselor_email = ?', [$new, $new, $old]);
    query('UPDATE subscriptions SET user_email = ? WHERE user_email = ?', [$new, $old]);
    query('UPDATE mitra_schedules SET mitra_email = ? WHERE mitra_email = ?', [$new, $old]);
    query('UPDATE counselors SET email = ? WHERE email = ?', [$new, $old]);
}

// =========================================================
// MESIN CRUD UMUM
// =========================================================

function resource(string $name): array
{
    $all = resources();
    if (!isset($all[$name])) {
        throw new ApiError('Alamat API tidak ditemukan.', 404);
    }
    return $all[$name];
}

function to_api_value($value, string $type)
{
    if ($value === null) {
        return $type === 'json' ? null : ($type === 'bool' ? false : null);
    }
    switch ($type) {
        case 'id':
            // Id angka dari Date.now() dikembalikan sebagai angka agar cocok dengan frontend.
            return (ctype_digit($value) && strlen($value) < 16) ? (int) $value : $value;
        case 'int':
            return (int) $value;
        case 'bool':
            return (bool) $value;
        case 'json':
            return json_decode($value, true);
        case 'datetime':
            return iso_datetime($value);
        default:
            return $value;
    }
}

function to_db_value($value, string $type)
{
    if ($value === null) {
        return null;
    }
    switch ($type) {
        case 'int':
            return (int) $value;
        case 'bool':
            return $value ? 1 : 0;
        case 'json':
            return json_encode($value, JSON_UNESCAPED_UNICODE);
        case 'datetime':
            return db_datetime($value);
        case 'date':
            $value = substr((string) $value, 0, 10);
            return preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) ? $value : null;
        default:
            return is_scalar($value) ? (string) $value : json_encode($value, JSON_UNESCAPED_UNICODE);
    }
}

function row_to_item(array $res, array $row, ?array $me): array
{
    $item = [];
    foreach ($res['fields'] as $key => [$column, $type]) {
        $item[$key] = to_api_value($row[$column] ?? null, $type);
    }
    if (isset($res['present'])) {
        $item = $res['present']($me, $item, $row);
    }
    return $item;
}

function select_sql(array $res, ?array $me, string $extraWhere = '', array $extraParams = []): ?array
{
    $scope = $res['scope']($me);
    if ($scope === null) {
        return null;
    }
    [$where, $params] = $scope;
    $select = $res['select'] ?? '*';
    $sql = "SELECT $select FROM {$res['table']} t WHERE ($where)";
    if ($extraWhere !== '') {
        $sql .= " AND $extraWhere";
    }
    $params = array_merge($params, $extraParams);

    // Parameter bernama :me (dipakai Community) diganti nilai posisi.
    if (strpos($sql, ':me') !== false) {
        $count = substr_count($select, ':me');
        $sql = str_replace(':me', '?', $sql);
        $params = array_merge(array_fill(0, $count, $me['id'] ?? ''), $params);
    }
    return [$sql, $params];
}

function list_items(string $name, ?array $me): ?array
{
    $res = resource($name);
    $select = select_sql($res, $me);
    if ($select === null) {
        return null;
    }
    [$sql, $params] = $select;
    $sql .= ' ORDER BY ' . $res['order'];
    $rows = query($sql, $params)->fetchAll();
    return array_map(fn($row) => row_to_item($res, $row, $me), $rows);
}

function find_item(string $name, ?array $me, string $id): ?array
{
    $res = resource($name);
    $select = select_sql($res, $me, 't.id = ?', [$id]);
    if ($select === null) {
        return null;
    }
    $row = query($select[0], $select[1])->fetch();
    return $row ? row_to_item($res, $row, $me) : null;
}

function write_columns(array $res, array $item): array
{
    $columns = [];
    foreach ($res['fields'] as $key => [$column, $type]) {
        if ($key === 'id' || !array_key_exists($key, $item)) {
            continue;
        }
        $columns[$column] = to_db_value($item[$key], $type);
    }
    return $columns;
}

function create_item(string $name, ?array $me, array $item): array
{
    $res = resource($name);
    if (!$res['canCreate']($me)) {
        throw new ApiError($me ? 'Kamu tidak memiliki akses untuk tindakan ini.' : 'Silakan masuk terlebih dahulu.', $me ? 403 : 401);
    }
    $id = isset($item['id']) && $item['id'] !== '' ? (string) $item['id'] : new_id($res['prefix']);
    if (strlen($id) > 64 || !preg_match('/^[A-Za-z0-9_.:-]+$/', $id)) {
        $id = new_id($res['prefix']);
    }
    if (query("SELECT 1 FROM {$res['table']} WHERE id = ?", [$id])->fetch()) {
        $id = new_id($res['prefix']);
    }
    $item['id'] = $id;

    if (isset($res['prepare'])) {
        $item = $res['prepare']($me, $item, null);
    }

    $columns = write_columns($res, $item);
    if (isset($res['extraInsert'])) {
        $columns = array_merge($columns, $res['extraInsert']($me, $item));
    }
    $columns = ['id' => $id] + $columns;
    $columns = array_filter($columns, fn($value) => $value !== null);

    $names = implode(', ', array_keys($columns));
    $marks = implode(', ', array_fill(0, count($columns), '?'));
    query("INSERT INTO {$res['table']} ($names) VALUES ($marks)", array_values($columns));

    if (isset($res['afterSave'])) {
        $res['afterSave']($me, $item, null);
    }
    return find_item($name, $me, $id) ?? $item;
}

function update_item(string $name, ?array $me, string $id, array $changes): array
{
    $res = resource($name);
    $old = find_item($name, $me, $id);
    if (!$old) {
        throw new ApiError('Data tidak ditemukan.', 404);
    }
    if (!$res['canUpdate']($me, $old)) {
        throw new ApiError('Kamu tidak memiliki akses untuk mengubah data ini.', 403);
    }
    $item = array_merge($old, $changes, ['id' => $old['id']]);
    if (isset($res['prepare'])) {
        $item = $res['prepare']($me, $item, $old);
    }

    $columns = write_columns($res, $item);
    if ($columns) {
        $sets = implode(', ', array_map(fn($column) => "$column = ?", array_keys($columns)));
        query("UPDATE {$res['table']} SET $sets WHERE id = ?", [...array_values($columns), $id]);
    }
    if (isset($res['afterSave'])) {
        $res['afterSave']($me, $item, $old);
    }
    return find_item($name, $me, $id) ?? $item;
}

function delete_item(string $name, ?array $me, string $id): void
{
    // Peran User tidak punya fitur hapus untuk data apa pun.
    if (is_role($me, 'user')) {
        throw new ApiError('Data tidak bisa dihapus dari akun User.', 403);
    }
    $res = resource($name);
    $old = find_item($name, $me, $id);
    if (!$old) {
        return; // sudah terhapus
    }
    if (!$res['canDelete']($me, $old)) {
        throw new ApiError('Kamu tidak memiliki akses untuk menghapus data ini.', 403);
    }
    if (isset($res['beforeDelete'])) {
        $res['beforeDelete']($me, $old);
    }
    query("DELETE FROM {$res['table']} WHERE id = ?", [$id]);
}
