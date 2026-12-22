<?php
// =========================================================
// PROGRAM INSTANSI (konseling untuk perusahaan dan sekolah)
//
// Alur:
// 1. User yang mewakili instansi (PIC, misalnya HRD atau guru BK) mendaftarkan instansinya.
// 2. Admin memverifikasi. PIC lalu membeli paket sesi lewat Midtrans, atau Admin
//    mencatat pembayaran manual.
// 3. Karyawan/siswa bergabung memakai kode instansi, lalu memesan sesi tanpa membayar.
//
// PIC tidak pernah melihat siapa yang berkonsultasi maupun isi sesinya. Laporan untuk
// PIC hanya berupa jumlah, dan topik baru tampil bila cukup banyak orang yang memakai.
// =========================================================

const ORG_TYPES = ['Perusahaan', 'Sekolah'];
const ORG_STATUSES = ['Menunggu Verifikasi', 'Aktif', 'Ditolak', 'Nonaktif'];
const ORG_PAYMENT_TYPE = 'Institusi';
const ORG_CATEGORY = 'Instansi';
const ORG_PAY_MINUTES = 24 * 60;
// Topik di laporan PIC: minimal 5 orang berkonsultasi, dan tiap topik minimal 3 orang.
const REPORT_MIN_PEOPLE = 5;
const REPORT_MIN_PEOPLE_PER_TOPIC = 3;

// Tabel dibuat otomatis agar database lama tidak perlu diimpor ulang.
// Struktur dan paket awal yang sama ada di database/calmmind.sql.
function ensure_organization_tables(): void
{
    // Dibuat paling akhir, jadi keberadaannya berarti semua tabel sudah lengkap.
    if (query("SHOW TABLES LIKE 'organization_packages'")->fetch()) return;

    db()->exec("CREATE TABLE IF NOT EXISTS organizations (
        id               VARCHAR(64)  NOT NULL PRIMARY KEY,
        owner_id         VARCHAR(64)  NOT NULL,
        name             VARCHAR(160) NOT NULL,
        type             VARCHAR(20)  NOT NULL,
        city             VARCHAR(80)  NOT NULL DEFAULT '',
        pic_title        VARCHAR(80)  NOT NULL DEFAULT '',
        pic_phone        VARCHAR(30)  NOT NULL DEFAULT '',
        people_count     INT          NOT NULL DEFAULT 0,
        guardian_consent TINYINT(1)   NOT NULL DEFAULT 0,
        status           VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Verifikasi',
        admin_note       VARCHAR(300) NOT NULL DEFAULT '',
        join_code        VARCHAR(12)  NOT NULL UNIQUE,
        session_limit    INT          NOT NULL DEFAULT 3,
        created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (owner_id)
    ) ENGINE=InnoDB");
    db()->exec("CREATE TABLE IF NOT EXISTS organization_members (
        id        VARCHAR(64) NOT NULL PRIMARY KEY,
        org_id    VARCHAR(64) NOT NULL,
        user_id   VARCHAR(64) NOT NULL,
        unit      VARCHAR(80) NOT NULL DEFAULT '',
        status    VARCHAR(20) NOT NULL DEFAULT 'Aktif',
        joined_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY (org_id, user_id),
        INDEX (user_id)
    ) ENGINE=InnoDB");
    db()->exec("CREATE TABLE IF NOT EXISTS organization_programs (
        id             VARCHAR(64)  NOT NULL PRIMARY KEY,
        org_id         VARCHAR(64)  NOT NULL,
        package_id     VARCHAR(64)  NOT NULL,
        package_name   VARCHAR(120) NOT NULL,
        price          INT          NOT NULL DEFAULT 0,
        session_quota  INT          NOT NULL,
        member_limit   INT          NOT NULL,
        start_date     DATE         NOT NULL,
        end_date       DATE         NOT NULL,
        payment_method VARCHAR(60)  NOT NULL DEFAULT '',
        status         VARCHAR(20)  NOT NULL DEFAULT 'Aktif',
        created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX (org_id)
    ) ENGINE=InnoDB");
    db()->exec("CREATE TABLE IF NOT EXISTS organization_sessions (
        consultation_id VARCHAR(64) NOT NULL PRIMARY KEY,
        org_id          VARCHAR(64) NOT NULL,
        program_id      VARCHAR(64) NOT NULL,
        user_id         VARCHAR(64) NOT NULL,
        INDEX (org_id),
        INDEX (program_id)
    ) ENGINE=InnoDB");
    db()->exec("CREATE TABLE IF NOT EXISTS organization_packages (
        id            VARCHAR(64)  NOT NULL PRIMARY KEY,
        name          VARCHAR(120) NOT NULL,
        type          VARCHAR(20)  NOT NULL,
        price         INT          NOT NULL,
        session_quota INT          NOT NULL,
        member_limit  INT          NOT NULL,
        period_months INT          NOT NULL,
        description   VARCHAR(300) NOT NULL DEFAULT '',
        active        TINYINT(1)   NOT NULL DEFAULT 1
    ) ENGINE=InnoDB");
    query("INSERT IGNORE INTO organization_packages
        (id, name, type, price, session_quota, member_limit, period_months, description) VALUES
        ('sekolah-peduli', 'Sekolah Peduli', 'Sekolah', 1250000, 10, 50, 6, 'Untuk memulai layanan konseling online di satu angkatan atau beberapa kelas.'),
        ('sekolah-sehat', 'Sekolah Sehat Mental', 'Sekolah', 2875000, 25, 200, 6, 'Untuk mendampingi siswa satu sekolah selama satu semester.'),
        ('tim-sehat', 'Tim Sehat', 'Perusahaan', 1400000, 10, 25, 3, 'Untuk tim kecil yang ingin mencoba program konseling karyawan.'),
        ('perusahaan-sejahtera', 'Perusahaan Sejahtera', 'Perusahaan', 3900000, 30, 100, 6, 'Untuk program kesehatan mental karyawan yang berjalan rutin.')");
}

// ---------------------------------------------------------
// PROGRAM DAN KUOTA
// ---------------------------------------------------------

// Sesi yang batal atau ditolak tidak dihitung, jadi kuotanya kembali dengan sendirinya.
const ORG_USED_SQL = "(SELECT COUNT(*) FROM organization_sessions s JOIN consultations c ON c.id = s.consultation_id
    WHERE s.program_id = p.id AND c.status NOT IN ('Dibatalkan', 'Ditolak'))";

// Program yang masih berlaku, yang paling cepat berakhir lebih dulu.
function running_programs(string $orgId): array
{
    return query(
        'SELECT p.*, ' . ORG_USED_SQL . " AS used FROM organization_programs p
         WHERE p.org_id = ? AND p.status = 'Aktif' AND p.end_date >= ? ORDER BY p.end_date, p.created_at",
        [$orgId, date_wib()]
    )->fetchAll();
}

function program_summary(array $programs): array
{
    $sum = fn(string $key) => array_sum(array_map('intval', array_column($programs, $key)));
    return [
        'running' => count($programs) > 0,
        'quota' => $sum('session_quota'),
        'used' => $sum('used'),
        'left' => array_sum(array_map(fn($row) => max(0, $row['session_quota'] - $row['used']), $programs)),
        'memberLimit' => $sum('member_limit'),
        'endDate' => $programs ? max(array_column($programs, 'end_date')) : null,
    ];
}

function member_count(string $orgId): int
{
    return (int) query(
        "SELECT COUNT(*) FROM organization_members m JOIN users u ON u.id = m.user_id WHERE m.org_id = ? AND m.status = 'Aktif'",
        [$orgId]
    )->fetchColumn();
}

// Sesi yang sudah dipakai satu anggota pada program yang sedang berjalan.
function member_sessions_used(string $userId, array $programs): int
{
    if (!$programs) return 0;
    $ids = array_column($programs, 'id');
    $marks = implode(',', array_fill(0, count($ids), '?'));
    return (int) query(
        "SELECT COUNT(*) FROM organization_sessions s JOIN consultations c ON c.id = s.consultation_id
         WHERE s.user_id = ? AND s.program_id IN ($marks) AND c.status NOT IN ('Dibatalkan', 'Ditolak')",
        [$userId, ...$ids]
    )->fetchColumn();
}

function active_membership(string $userId, string $exceptOrgId = ''): ?array
{
    return query(
        "SELECT m.*, o.name AS org_name FROM organization_members m JOIN organizations o ON o.id = m.org_id
         WHERE m.user_id = ? AND m.status = 'Aktif' AND m.org_id <> ? LIMIT 1",
        [$userId, $exceptOrgId]
    )->fetch() ?: null;
}

// Kunci baris instansi agar kuota dan batas anggota tidak terlewati oleh permintaan bersamaan.
// Harus jadi pembacaan pertama di dalam transaksi: MySQL memakai potret data sejak SELECT biasa
// yang pertama, jadi membaca sebelum mengunci menghasilkan hitungan kuota yang basi.
function lock_organization(string $id): array
{
    $org = query('SELECT * FROM organizations WHERE id = ? FOR UPDATE', [$id])->fetch();
    if (!$org) throw new ApiError('Instansi tidak ditemukan.', 404);
    return $org;
}

function require_member_room(string $orgId): void
{
    $programs = running_programs($orgId);
    if (!$programs) {
        throw new ApiError('Program instansi ini belum aktif atau sudah berakhir. Hubungi penanggung jawab instansimu.', 409);
    }
    if (member_count($orgId) >= program_summary($programs)['memberLimit']) {
        throw new ApiError('Jumlah anggota sudah mencapai batas paket instansi.', 409);
    }
}

function new_join_code(): string
{
    // Tanpa huruf dan angka yang mirip (0/O, 1/I/L).
    $letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    do {
        $code = '';
        for ($i = 0; $i < 8; $i++) $code .= $letters[random_int(0, strlen($letters) - 1)];
    } while (query('SELECT 1 FROM organizations WHERE join_code = ?', [$code])->fetch());
    return $code;
}

// ---------------------------------------------------------
// LAPORAN UNTUK PIC (hanya angka, tanpa nama)
// ---------------------------------------------------------

function organization_report(string $orgId): array
{
    $rows = query(
        'SELECT s.user_id, c.topic, c.status FROM organization_sessions s
         JOIN consultations c ON c.id = s.consultation_id WHERE s.org_id = ?',
        [$orgId]
    )->fetchAll();
    $rows = array_filter($rows, fn($row) => !in_array($row['status'], ['Dibatalkan', 'Ditolak'], true));

    $people = [];
    $topics = [];
    foreach ($rows as $row) {
        $people[$row['user_id']] = true;
        $topics[$row['topic']]['sessions'] = ($topics[$row['topic']]['sessions'] ?? 0) + 1;
        $topics[$row['topic']]['people'][$row['user_id']] = true;
    }
    $list = [];
    if (count($people) >= REPORT_MIN_PEOPLE) {
        foreach ($topics as $topic => $data) {
            if (count($data['people']) >= REPORT_MIN_PEOPLE_PER_TOPIC) {
                $list[] = ['topic' => (string) $topic, 'sessions' => $data['sessions']];
            }
        }
        usort($list, fn($a, $b) => $b['sessions'] <=> $a['sessions']);
    }
    return [
        'total' => count($rows),
        'done' => count(array_filter($rows, fn($row) => $row['status'] === 'Selesai')),
        'topics' => $list,
        'minPeople' => REPORT_MIN_PEOPLE,
    ];
}

// ---------------------------------------------------------
// DATA (dipakai mesin CRUD di resources.php)
// ---------------------------------------------------------

function organization_text(array $item, string $key, int $max): string
{
    return mb_substr(trim((string) ($item[$key] ?? '')), 0, $max);
}

function organization_number(array $item, string $key, string $label, int $min, int $max): int
{
    $value = filter_var($item[$key] ?? null, FILTER_VALIDATE_INT);
    if ($value === false || $value < $min || $value > $max) {
        throw new ApiError("$label harus berupa angka $min sampai $max.");
    }
    return $value;
}

function prepare_organization(array $me, array $item, ?array $old): array
{
    $next = [
        'name' => organization_text($item, 'name', 160),
        'type' => $item['type'] ?? '',
        'city' => organization_text($item, 'city', 80),
        'picTitle' => organization_text($item, 'picTitle', 80),
        'picPhone' => organization_text($item, 'picPhone', 30),
        'peopleCount' => organization_number($item, 'peopleCount', 'Perkiraan jumlah anggota', 1, 100000),
        'guardianConsent' => !empty($item['guardianConsent']),
    ];
    if (mb_strlen($next['name']) < 3) throw new ApiError('Nama instansi minimal 3 karakter.');
    if (!in_array($next['type'], ORG_TYPES, true)) throw new ApiError('Pilih jenis instansi.');
    if ($next['city'] === '' || $next['picTitle'] === '' || $next['picPhone'] === '') {
        throw new ApiError('Kota, jabatan, dan nomor HP penanggung jawab wajib diisi.');
    }
    if ($next['type'] === 'Sekolah' && !$next['guardianConsent']) {
        throw new ApiError('Sekolah perlu memastikan izin orang tua atau wali untuk siswa di bawah 18 tahun.');
    }

    if (!$old) {
        if (query('SELECT 1 FROM organizations WHERE owner_id = ?', [$me['id']])->fetch()) {
            throw new ApiError('Akun ini sudah mendaftarkan instansi.', 409);
        }
        return $next + [
            'id' => $item['id'],
            'status' => 'Menunggu Verifikasi',
            'adminNote' => '',
            'joinCode' => new_join_code(),
            'sessionLimit' => 3,
        ];
    }

    $next += [
        'id' => $old['id'],
        'sessionLimit' => organization_number($item, 'sessionLimit', 'Batas sesi per anggota', 0, 50),
    ];
    if ($me['role'] === 'admin') {
        if (!in_array($item['status'], ORG_STATUSES, true)) throw new ApiError('Status instansi tidak dikenal.');
        $next['status'] = $item['status'];
        $next['adminNote'] = organization_text($item, 'adminNote', 300);
        if ($next['status'] === 'Ditolak' && $next['adminNote'] === '') {
            throw new ApiError('Tuliskan alasan penolakan agar penanggung jawab bisa memperbaikinya.');
        }
        return $next;
    }
    if ($old['status'] === 'Ditolak') {
        $next['status'] = 'Menunggu Verifikasi'; // data diperbaiki lalu diajukan ulang
    } elseif ($old['status'] !== 'Menunggu Verifikasi') {
        // Identitas yang sudah diverifikasi hanya bisa diubah Admin.
        $next['name'] = $old['name'];
        $next['type'] = $old['type'];
    }
    return $next;
}

function present_organization(?array $me, array $item, array $row): array
{
    $isOwner = $row['owner_id'] === $me['id'];
    $programs = running_programs($row['id']);
    $summary = program_summary($programs);
    if (!$isOwner && $me['role'] !== 'admin') {
        // Anggota hanya melihat yang diperlukan untuk memesan sesi.
        return [
            'id' => $item['id'],
            'name' => $item['name'],
            'type' => $item['type'],
            'status' => $item['status'],
            'sessionLimit' => $item['sessionLimit'],
            'isOwner' => false,
            'program' => array_intersect_key($summary, array_flip(['running', 'left', 'endDate'])),
            'mySessions' => member_sessions_used($me['id'], $programs),
        ];
    }
    $owner = query('SELECT name, email FROM users WHERE id = ?', [$row['owner_id']])->fetch();
    if ($me['role'] !== 'admin' && $item['status'] !== 'Aktif') $item['joinCode'] = null;
    return $item + [
        'isOwner' => $isOwner,
        'ownerName' => $owner['name'] ?? 'Akun sudah dihapus',
        'ownerEmail' => $owner['email'] ?? '-',
        'memberCount' => member_count($row['id']),
        'program' => $summary,
        'report' => organization_report($row['id']),
        'mySessions' => member_sessions_used($me['id'], $programs),
    ];
}

function prepare_member(array $me, array $item, array $old): array
{
    $next = array_merge($old, ['unit' => organization_text($item, 'unit', 80)]);
    $status = $item['status'];
    if ($status === $old['status']) return $next;

    // Anggota hanya bisa keluar sendiri. PIC dan Admin mengatur Aktif/Nonaktif.
    $manages = $me['role'] === 'admin'
        || query('SELECT 1 FROM organizations WHERE id = ? AND owner_id = ?', [$old['orgId'], $me['id']])->fetch();
    $allowed = ($old['isMe'] && $old['status'] === 'Aktif' && $status === 'Keluar')
        || ($manages && [$old['status'], $status] === ['Aktif', 'Nonaktif'])
        || ($manages && [$old['status'], $status] === ['Nonaktif', 'Aktif']);
    if (!$allowed) throw new ApiError('Status anggota tidak bisa diubah seperti itu.', 403);

    if ($status === 'Aktif') {
        $userId = query('SELECT user_id FROM organization_members WHERE id = ?', [$old['id']])->fetchColumn();
        if (active_membership($userId, $old['orgId'])) {
            throw new ApiError('Orang ini sudah menjadi anggota instansi lain.', 409);
        }
        require_member_room($old['orgId']);
    }
    $next['status'] = $status;
    return $next;
}

function prepare_program(array $item, ?array $old): array
{
    if ($old) {
        if (!in_array($item['status'], ['Aktif', 'Dibatalkan'], true)) throw new ApiError('Status program tidak dikenal.');
        if (empty($item['endDate']) || $item['endDate'] < $old['startDate']) {
            throw new ApiError('Tanggal berakhir tidak boleh sebelum tanggal mulai.');
        }
        // Sesi batal yang diaktifkan lagi bisa membuat pemakaian melebihi kuota lama.
        $minQuota = min($old['sessionQuota'], max(1, $old['used']));
        return array_merge($old, [
            'status' => $item['status'],
            'endDate' => $item['endDate'],
            'sessionQuota' => organization_number($item, 'sessionQuota', 'Kuota sesi', $minQuota, 10000),
            'memberLimit' => organization_number($item, 'memberLimit', 'Batas anggota', 1, 100000),
        ]);
    }

    // Admin mencatat pembayaran di luar Midtrans, misalnya transfer dengan invoice.
    $org = query("SELECT * FROM organizations WHERE id = ? AND status = 'Aktif'", [$item['orgId'] ?? ''])->fetch();
    if (!$org) throw new ApiError('Pilih instansi yang sudah aktif.');
    if (organization_text($item, 'paymentMethod', 60) === '') throw new ApiError('Isi cara pembayaran.');
    return ['id' => $item['id'], 'paymentMethod' => organization_text($item, 'paymentMethod', 60)]
        + program_from_package(find_org_package((string) ($item['packageId'] ?? ''), $org['type']), $org['id']);
}

function find_org_package(string $id, string $type): array
{
    $package = query('SELECT * FROM organization_packages WHERE id = ? AND type = ? AND active = 1', [$id, $type])->fetch();
    if (!$package) throw new ApiError('Paket instansi tidak ditemukan.');
    return $package;
}

function program_from_package(array $package, string $orgId): array
{
    return [
        'orgId' => $orgId,
        'packageId' => $package['id'],
        'packageName' => $package['name'],
        'price' => (int) $package['price'],
        'sessionQuota' => (int) $package['session_quota'],
        'memberLimit' => (int) $package['member_limit'],
        'startDate' => date_wib(),
        'endDate' => date_wib('+' . (int) $package['period_months'] . ' months'),
        'status' => 'Aktif',
    ];
}

function organization_resources(): array
{
    $isAdmin = fn($me) => is_role($me, 'admin');
    $never = fn() => false;

    return [
        'orgPackages' => [
            'table' => 'organization_packages',
            'prefix' => 'PKI',
            'order' => 'type DESC, price ASC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'type' => ['type', 'str'],
                'price' => ['price', 'int'],
                'sessionQuota' => ['session_quota', 'int'],
                'memberLimit' => ['member_limit', 'int'],
                'periodMonths' => ['period_months', 'int'],
                'description' => ['description', 'str'],
                'active' => ['active', 'bool'],
            ],
            'scope' => fn($me) => is_role($me, 'admin') ? ['1 = 1', []] : ['active = 1', []],
            'canCreate' => $isAdmin,
            'canUpdate' => $isAdmin,
            'canDelete' => $isAdmin,
            'prepare' => function ($me, array $item) {
                $item['name'] = organization_text($item, 'name', 120);
                $item['description'] = organization_text($item, 'description', 300);
                if (mb_strlen($item['name']) < 3) throw new ApiError('Nama paket minimal 3 karakter.');
                if (!in_array($item['type'] ?? '', ORG_TYPES, true)) throw new ApiError('Pilih jenis instansi.');
                $item['price'] = organization_number($item, 'price', 'Harga', 1000, 1000000000);
                $item['sessionQuota'] = organization_number($item, 'sessionQuota', 'Kuota sesi', 1, 10000);
                $item['memberLimit'] = organization_number($item, 'memberLimit', 'Batas anggota', 1, 100000);
                $item['periodMonths'] = organization_number($item, 'periodMonths', 'Masa berlaku (bulan)', 1, 36);
                return $item;
            },
            'beforeDelete' => function ($me, $old) {
                if (query('SELECT 1 FROM organization_programs WHERE package_id = ?', [$old['id']])->fetch()) {
                    throw new ApiError('Paket ini sudah pernah dibeli. Nonaktifkan saja agar riwayat tetap utuh.', 409);
                }
            },
        ],

        'organizations' => [
            'table' => 'organizations',
            'prefix' => 'INS',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'name' => ['name', 'str'],
                'type' => ['type', 'str'],
                'city' => ['city', 'str'],
                'picTitle' => ['pic_title', 'str'],
                'picPhone' => ['pic_phone', 'str'],
                'peopleCount' => ['people_count', 'int'],
                'guardianConsent' => ['guardian_consent', 'bool'],
                'status' => ['status', 'str'],
                'adminNote' => ['admin_note', 'str'],
                'joinCode' => ['join_code', 'str'],
                'sessionLimit' => ['session_limit', 'int'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (!is_role($me, 'user')) return null;
                return [
                    "owner_id = ? OR id IN (SELECT org_id FROM organization_members WHERE user_id = ? AND status = 'Aktif')",
                    [$me['id'], $me['id']],
                ];
            },
            'canCreate' => fn($me) => is_role($me, 'user'),
            'canUpdate' => fn($me, $old) => is_role($me, 'admin') || $old['isOwner'],
            'canDelete' => $isAdmin,
            'prepare' => fn($me, $item, $old) => prepare_organization($me, $item, $old),
            'extraInsert' => fn($me, $item) => ['owner_id' => $me['id']],
            'present' => fn($me, $item, $row) => present_organization($me, $item, $row),
            'beforeDelete' => function ($me, $old) {
                if (query('SELECT 1 FROM organization_programs WHERE org_id = ?', [$old['id']])->fetch()) {
                    throw new ApiError('Instansi ini sudah punya riwayat program. Nonaktifkan saja agar catatannya tetap utuh.', 409);
                }
                query('DELETE FROM organization_members WHERE org_id = ?', [$old['id']]);
            },
        ],

        'orgMembers' => [
            'table' => 'organization_members',
            'prefix' => 'AGT',
            'order' => 'joined_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'orgId' => ['org_id', 'str'],
                'unit' => ['unit', 'str'],
                'status' => ['status', 'str'],
                'joinedAt' => ['joined_at', 'datetime'],
            ],
            'select' => '*, (SELECT u.name FROM users u WHERE u.id = t.user_id) AS user_name, '
                . '(SELECT u.email FROM users u WHERE u.id = t.user_id) AS user_email',
            'scope' => function ($me) {
                $exists = 'user_id IN (SELECT id FROM users)';
                if (is_role($me, 'admin')) return [$exists, []];
                if (!is_role($me, 'user')) return null;
                return [
                    "$exists AND (user_id = ? OR org_id IN (SELECT id FROM organizations WHERE owner_id = ?))",
                    [$me['id'], $me['id']],
                ];
            },
            'canCreate' => $never, // lewat /instansi/join
            'canUpdate' => fn($me) => is_role($me, 'admin', 'user'),
            'canDelete' => $never,
            'prepare' => fn($me, $item, $old) => prepare_member($me, $item, $old),
            'present' => fn($me, $item, $row) => $item + [
                'userName' => $row['user_name'],
                'userEmail' => $row['user_email'],
                'isMe' => $row['user_id'] === $me['id'],
            ],
        ],

        'orgPrograms' => [
            'table' => 'organization_programs',
            'prefix' => 'PRG',
            'order' => 'created_at DESC',
            'fields' => [
                'id' => ['id', 'id'],
                'orgId' => ['org_id', 'str'],
                'packageId' => ['package_id', 'str'],
                'packageName' => ['package_name', 'str'],
                'price' => ['price', 'int'],
                'sessionQuota' => ['session_quota', 'int'],
                'memberLimit' => ['member_limit', 'int'],
                'startDate' => ['start_date', 'date'],
                'endDate' => ['end_date', 'date'],
                'paymentMethod' => ['payment_method', 'str'],
                'status' => ['status', 'str'],
                'createdAt' => ['created_at', 'datetime'],
            ],
            'select' => "*, (SELECT COUNT(*) FROM organization_sessions s JOIN consultations c ON c.id = s.consultation_id
                WHERE s.program_id = t.id AND c.status NOT IN ('Dibatalkan', 'Ditolak')) AS used",
            'scope' => function ($me) {
                if (is_role($me, 'admin')) return ['1 = 1', []];
                if (!is_role($me, 'user')) return null;
                return ['org_id IN (SELECT id FROM organizations WHERE owner_id = ?)', [$me['id']]];
            },
            'canCreate' => $isAdmin, // PIC membeli lewat /payments/organization
            'canUpdate' => $isAdmin,
            'canDelete' => $never,
            'prepare' => fn($me, $item, $old) => prepare_program($item, $old),
            'present' => fn($me, $item, $row) => $item + ['used' => (int) $row['used']],
            'afterSave' => function ($me, array $item, ?array $old) {
                if (!$old) record_manual_payment($item);
            },
        ],
    ];
}

// ---------------------------------------------------------
// PEMBAYARAN
// ---------------------------------------------------------

// POST /payments/organization { orgId, packageId }
function start_organization_payment(array $me, array $body): array
{
    $org = query('SELECT * FROM organizations WHERE id = ? AND owner_id = ?', [$body['orgId'] ?? '', $me['id']])->fetch();
    if (!$org) throw new ApiError('Instansi tidak ditemukan.', 404);
    if ($org['status'] !== 'Aktif') throw new ApiError('Instansi perlu diverifikasi Admin sebelum membeli paket.', 409);
    $package = find_org_package((string) ($body['packageId'] ?? ''), $org['type']);

    // Menekan Bayar dua kali untuk paket yang sama membuka tagihan yang sama.
    $pending = query(
        'SELECT * FROM payments WHERE user_id = ? AND type = ? AND status = ? AND expires_at > UTC_TIMESTAMP()',
        [$me['id'], ORG_PAYMENT_TYPE, PAYMENT_PENDING]
    )->fetchAll();
    foreach ($pending as $payment) {
        $payload = json_decode($payment['payload'], true);
        if ($payload['packageId'] === $package['id'] && (int) $payment['amount'] === (int) $package['price'] && $payment['snap_token']) {
            return $payment;
        }
    }

    return create_payment($me, [
        'type' => ORG_PAYMENT_TYPE,
        'item_name' => 'Program Instansi: ' . $package['name'],
        'amount' => (int) $package['price'],
        // Isi paket dicatat saat dipesan, tetapi masa berlaku dihitung sejak lunas.
        'payload' => [
            'orgId' => $org['id'],
            'packageId' => $package['id'],
            'package' => $package,
        ],
    ], ORG_PAY_MINUTES, '/program-instansi');
}

// Dipanggil complete_payment() setelah Midtrans memastikan pembayaran lunas.
function activate_organization_program(array $payload): string
{
    $id = new_id('PRG');
    $program = program_from_package($payload['package'], $payload['orgId']);
    $program['paymentMethod'] = $payload['paymentMethod'];
    insert_row('organization_programs', ['id' => $id] + write_columns(resource('orgPrograms'), $program));
    return $id;
}

// Pembayaran manual ikut dicatat di tabel payments agar pendapatannya terhitung.
function record_manual_payment(array $program): void
{
    ensure_payments_table();
    $now = gmdate('Y-m-d H:i:s');
    insert_row('payments', [
        'id' => new_id('CM-MANUAL'),
        'user_id' => query('SELECT owner_id FROM organizations WHERE id = ?', [$program['orgId']])->fetchColumn(),
        'type' => ORG_PAYMENT_TYPE,
        'reference_id' => $program['id'],
        'item_name' => 'Program Instansi: ' . $program['packageName'],
        'amount' => $program['price'],
        'status' => 'Lunas',
        'payment_method' => $program['paymentMethod'],
        'expires_at' => $now,
        'paid_at' => $now,
        'created_at' => $now,
    ]);
}

// ---------------------------------------------------------
// TINDAKAN: /instansi/join, /instansi/sessions, /instansi/code
// ---------------------------------------------------------

function handle_organizations(string $method, string $action): void
{
    if ($method !== 'POST') throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
    $me = require_user(['user']);
    $body = request_body();
    // Perintah pembuatan tabel mengakhiri transaksi MySQL, jadi dijalankan lebih dulu.
    ensure_payments_table();

    if ($action === 'join') {
        $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) ($body['code'] ?? '')));
        $found = query("SELECT id FROM organizations WHERE join_code = ? AND status = 'Aktif'", [$code])->fetch();
        if (!$found) throw new ApiError('Kode instansi tidak ditemukan. Periksa lagi kode dari penanggung jawabmu.', 404);
        $id = in_transaction(fn() => join_organization($me, $found['id'], $body));
        send_json(find_item('orgMembers', $me, $id), 201);
    }
    if ($action === 'sessions') {
        $member = active_membership($me['id']);
        if (!$member) throw new ApiError('Gabung dengan kode instansi terlebih dahulu.', 403);
        $id = in_transaction(fn() => book_organization_session($me, $member['org_id'], $body));
        send_json(find_item('consultations', $me, $id), 201);
    }
    if ($action === 'code') {
        // Kode lama langsung tidak berlaku, misalnya bila tersebar ke luar instansi.
        $org = query("SELECT * FROM organizations WHERE owner_id = ? AND status = 'Aktif'", [$me['id']])->fetch();
        if (!$org) throw new ApiError('Instansi tidak ditemukan.', 404);
        query('UPDATE organizations SET join_code = ? WHERE id = ?', [new_join_code(), $org['id']]);
        send_json(find_item('organizations', $me, $org['id']));
    }
    throw new ApiError('Alamat API tidak ditemukan.', 404);
}

function join_organization(array $me, string $orgId, array $body): string
{
    // Kunci akun agar satu orang tidak bergabung ke dua instansi bersamaan.
    query('SELECT id FROM users WHERE id = ? FOR UPDATE', [$me['id']]);
    $org = lock_organization($orgId);
    $current = active_membership($me['id']);
    if ($current) throw new ApiError('Kamu sudah menjadi anggota ' . $current['org_name'] . '.', 409);

    $unit = organization_text($body, 'unit', 80);
    if ($unit === '') throw new ApiError($org['type'] === 'Sekolah' ? 'Isi kelas atau jurusanmu.' : 'Isi divisi atau bagianmu.');
    $member = query('SELECT * FROM organization_members WHERE org_id = ? AND user_id = ?', [$org['id'], $me['id']])->fetch();
    if ($member && $member['status'] === 'Nonaktif') {
        throw new ApiError('Keanggotaanmu dinonaktifkan. Hubungi penanggung jawab instansimu.', 403);
    }
    require_member_room($org['id']);

    if ($member) {
        query("UPDATE organization_members SET status = 'Aktif', unit = ? WHERE id = ?", [$unit, $member['id']]);
        return $member['id'];
    }
    $id = new_id('AGT');
    insert_row('organization_members', ['id' => $id, 'org_id' => $org['id'], 'user_id' => $me['id'], 'unit' => $unit]);
    return $id;
}

// { counselorEmail, date, time, method, topic, description }
function book_organization_session(array $me, string $orgId, array $body): string
{
    $org = lock_organization($orgId);
    if ($org['status'] !== 'Aktif') throw new ApiError('Instansimu sedang tidak aktif di CalmMind.', 409);
    if (!in_array($body['method'] ?? '', ['Video Call', 'Chat'], true)) {
        throw new ApiError('Pilih metode konsultasi Video Call atau Chat.');
    }

    $programs = running_programs($org['id']);
    $program = null;
    foreach ($programs as $row) {
        if ($row['used'] < $row['session_quota']) {
            $program = $row;
            break;
        }
    }
    if (!$program) throw new ApiError('Kuota sesi instansimu sudah habis atau programnya sudah berakhir.', 409);
    $limit = (int) $org['session_limit'];
    if ($limit > 0 && member_sessions_used($me['id'], $programs) >= $limit) {
        throw new ApiError("Kamu sudah memakai $limit sesi, batas per anggota dari instansimu.", 409);
    }

    $value = (int) round($program['price'] / $program['session_quota']);
    $item = array_merge(new_consultation($me, $body), [
        'category' => ORG_CATEGORY,
        'serviceName' => mb_substr('Program ' . $org['name'], 0, 120),
        // Nilai sesi dicatat untuk pembukuan. Anggota tidak membayar apa pun.
        'basePrice' => $value,
        'discount' => $value,
        'price' => 0,
        'paymentMethod' => 'Kuota instansi',
        'paymentStatus' => 'Lunas',
    ]);
    $id = insert_paid_item('consultations', $me, $item);
    insert_row('organization_sessions', [
        'consultation_id' => $id,
        'org_id' => $org['id'],
        'program_id' => $program['id'],
        'user_id' => $me['id'],
    ]);
    return $id;
}
