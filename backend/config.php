<?php
// =========================================================
// PENGATURAN BACKEND CALMMIND
// Sesuaikan bagian ini bila pengaturan XAMPP kamu berbeda.
// =========================================================

return [
    // Koneksi MySQL bawaan XAMPP: user "root" tanpa password.
    'db_host' => '127.0.0.1',
    'db_port' => 3306,
    'db_name' => 'calmmind',
    'db_user' => 'root',
    'db_pass' => '',

    // Alamat frontend yang boleh memanggil API (CORS).
    // Vite memakai http://localhost:5173 saat "npm run dev".
    'allowed_origins' => [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
    ],

    // Lama login berlaku (hari).
    'token_days' => 7,

    // XAMPP tidak bisa mengirim email. Saat true, kode Lupa Password
    // dikirim balik ke frontend dan ditampilkan di layar (mode demo).
    'show_reset_code' => true,

    // Password awal untuk akun yang dibuat Admin dari panel.
    'default_user_password' => 'User123!',
    'default_mitra_password' => 'Mitra123!',

    // Server bantu agar dua browser di jaringan berbeda bisa saling terhubung
    // saat video call. STUN di bawah ini gratis. Bila video call gagal tersambung
    // di jaringan kampus/kantor, tambahkan server TURN lewat config.local.php.
    'ice_servers' => [
        ['urls' => 'stun:stun.l.google.com:19302'],
    ],

    // Key Midtrans dan Client ID Google TIDAK diisi di sini, melainkan di config.local.php
    // (salin dari config.local.example.php).
];
