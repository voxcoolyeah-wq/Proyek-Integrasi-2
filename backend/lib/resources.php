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
                unset($item['createdAt']);
                return $item;
            },
            'extraInsert' => fn($me, $item) => [
                'role' => 'user',
                'password_hash' => password_hash(config('default_user_password'), PASSWORD_DEFAULT),
            ],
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
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'mitra')) return ['counselor_email = ?', [$me['email']]];
                if (is_role($me, 'user')) return ['user_id = ?', [$me['id']]];
                return null;
            },
            'canCreate' => fn($me) => is_role($me, 'user'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin')
                || (is_role($me, 'mitra') && $old['counselorEmail'] === $me['email'])
                || (is_role($me, 'user') && $old['userEmail'] === $me['email']),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if ($old) {
                    if (is_role($me, 'admin')) return $item;
                    // User dan Mitra hanya boleh mengubah status.
                    $status = $item['status'] ?? $old['status'];
                    if (is_role($me, 'user') && $status !== $old['status']
                        && !($status === 'Dibatalkan' && $old['status'] === 'Menunggu Konfirmasi')) {
                        throw new ApiError('Pengajuan ini tidak bisa dibatalkan lagi.');
                    }
                    if (is_role($me, 'mitra') && !in_array($status, ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Selesai', 'Ditolak', 'Dibatalkan'], true)) {
                        throw new ApiError('Status konsultasi tidak dikenal.');
                    }
                    return array_merge($old, ['status' => $status]);
                }

                // Pengajuan baru dari User.
                foreach (['date', 'time', 'method', 'topic', 'counselorEmail'] as $required) {
                    if (empty($item[$required])) {
                        throw new ApiError('Data konsultasi belum lengkap.');
                    }
                }
                $counselor = counselor_of($item['counselorEmail']);
                if (!$counselor || $counselor['status'] !== 'Aktif') {
                    throw new ApiError('Konselor tidak ditemukan atau sedang tidak aktif.');
                }
                $taken = query(
                    'SELECT id FROM consultations WHERE counselor_email = ? AND date = ? AND time = ? AND status IN (?, ?)',
                    [$counselor['email'], $item['date'], $item['time'], ...ACTIVE_BOOKING]
                )->fetch();
                if ($taken) {
                    throw new ApiError('Jadwal tersebut sudah tidak tersedia. Pilih waktu lain.', 409);
                }
                $item['userEmail'] = $me['email'];
                $item['userName'] = $me['name'];
                $item['counselorEmail'] = $counselor['email'];
                $item['counselorName'] = $counselor['name'];
                $item['status'] = 'Menunggu Konfirmasi';
                $item['category'] = $item['category'] ?? 'Reguler';
                return $item;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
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
                $item['mitraEmail'] = $me['email'];
                return $item;
            },
        ],

        // ---------------- CHAT KONSULTASI ----------------
        'chats' => [
            'table' => 'chat_messages',
            'prefix' => 'MSG',
            'order' => 'created_at ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'consultationId' => ['consultation_id', 'str'],
                'from' => ['sender_role', 'str'],
                'name' => ['sender_name', 'str'],
                'text' => ['text', 'str'],
                'at' => ['created_at', 'datetime'],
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
            'canUpdate' => fn($me, $old) => false,
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                $consultation = query('SELECT * FROM consultations WHERE id = ?', [$item['consultationId'] ?? ''])->fetch();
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
                $item['text'] = mb_substr($text, 0, 1000);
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
            ],
            'scope' => fn($me) => is_role($me, 'admin') ? ['1 = 1', []] : ["status = 'Terbit'", []],
            'canCreate' => fn($me) => is_role($me, 'admin'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin'),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if (empty(trim($item['title'] ?? '')) || empty(trim($item['content'] ?? ''))) {
                    throw new ApiError('Judul dan isi artikel wajib diisi.');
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
                'active' => ['active', 'bool'],
                'sortOrder' => ['sort_order', 'int'],
            ],
            'scope' => fn($me) => ['1 = 1', []],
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
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (is_role($me, 'user')) return ['user_id = ?', [$me['id']]];
                return null;
            },
            'canCreate' => fn($me) => is_role($me, 'user'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin')
                || (is_role($me, 'user') && $old['userEmail'] === $me['email']),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if ($old) {
                    if (is_role($me, 'admin')) return $item;
                    // User hanya boleh mengubah perpanjangan, pembatalan, dan pemakaian kuota.
                    $next = $old;
                    foreach (['autoRenew', 'quotaUsed', 'replacedAt'] as $key) {
                        if (array_key_exists($key, $item)) $next[$key] = $item[$key];
                    }
                    if (($item['status'] ?? '') === 'Dibatalkan') $next['status'] = 'Dibatalkan';
                    $next['quotaUsed'] = max(0, min((int) $next['quotaUsed'], (int) $next['sessionQuota']));
                    return $next;
                }
                $plan = query('SELECT * FROM plans WHERE id = ? AND active = 1', [$item['planId'] ?? ''])->fetch();
                if (!$plan) {
                    throw new ApiError('Paket langganan tidak ditemukan.');
                }
                if (empty($item['paymentMethod'])) {
                    throw new ApiError('Pilih metode pembayaran terlebih dahulu.');
                }
                // Harga dan kuota selalu diambil dari paket di database.
                $start = gmdate('Y-m-d');
                $months = max(1, (int) $plan['period_months']);
                return array_merge($item, [
                    'userEmail' => $me['email'],
                    'userName' => $me['name'],
                    'planName' => $plan['name'],
                    'price' => (int) $plan['price'],
                    'periodLabel' => $plan['period_label'],
                    'sessionQuota' => (int) $plan['session_quota'],
                    'discount' => (int) $plan['discount'],
                    'quotaUsed' => 0,
                    'startDate' => $start,
                    'endDate' => $item['endDate'] ?? gmdate('Y-m-d', strtotime("+$months months")),
                    'status' => 'Aktif',
                ]);
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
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
                'date' => ['created_at', 'datetime'],
            ],
            'scope' => fn($me) => $me ? ['user_id = ?', [$me['id']]] : null,
            'canCreate' => fn($me) => $me !== null,
            'canUpdate' => fn($me, $old) => true,
            'canDelete' => fn($me, $old) => true,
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
            'scope' => fn($me) => $me ? ['1 = 1', []] : null,
            'canCreate' => fn($me) => $me !== null,
            'canUpdate' => fn($me, $old) => $me !== null,
            'canDelete' => fn($me, $old) => is_role($me, 'admin') || $old['owner'],
            'present' => function ($me, array $item, array $row) {
                $item['likes'] = (int) $row['base_likes'] + (int) $row['like_count'];
                $item['liked'] = (int) $row['liked_by_me'] > 0;
                $item['owner'] = $me !== null && $row['user_id'] === $me['id'];
                return $item;
            },
            'prepare' => function ($me, array $item, ?array $old) {
                if (!$old) {
                    $content = trim((string) ($item['content'] ?? ''));
                    if (mb_strlen($content) < 10) throw new ApiError('Ceritamu minimal 10 karakter.');
                    $item['content'] = $content;
                    $item['author'] = $me['name'];
                    return $item;
                }
                // Suka/batal suka dicatat per pengguna.
                if (array_key_exists('liked', $item) && (bool) $item['liked'] !== $old['liked']) {
                    if ($item['liked']) {
                        query('INSERT IGNORE INTO community_likes (post_id, user_id) VALUES (?, ?)', [$old['id'], $me['id']]);
                    } else {
                        query('DELETE FROM community_likes WHERE post_id = ? AND user_id = ?', [$old['id'], $me['id']]);
                    }
                }
                // Orang lain hanya boleh menambah komentar/balasan dan menyukai.
                if (!$old['owner']) {
                    $item = array_merge($old, ['comments' => $item['comments'] ?? $old['comments']]);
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
            'canUpdate' => fn($me, $old) => is_role($me, 'admin'),
            'canDelete' => fn($me, $old) => is_role($me, 'admin'),
            'prepare' => function ($me, array $item, ?array $old) {
                if (!$old) {
                    $item['reporter'] = $me['name'];
                    $item['status'] = 'Menunggu';
                }
                return $item;
            },
            'extraInsert' => fn($me, $item) => ['user_id' => $me['id']],
        ],
    ];

    return $resources;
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
    $res = resource($name);
    $old = find_item($name, $me, $id);
    if (!$old) {
        return; // sudah terhapus
    }
    if (!$res['canDelete']($me, $old)) {
        throw new ApiError('Kamu tidak memiliki akses untuk menghapus data ini.', 403);
    }
    query("DELETE FROM {$res['table']} WHERE id = ?", [$id]);
}
