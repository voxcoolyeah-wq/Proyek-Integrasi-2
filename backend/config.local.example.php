<?php
// =========================================================
// KEY MIDTRANS (RAHASIA)
//
// 1. Salin file ini, lalu beri nama "config.local.php" (di folder yang sama).
// 2. Isi Client Key dan Server Key dari dashboard Midtrans mode Sandbox:
//    Settings > Access Keys > Payment.
//
// config.local.php sudah masuk .gitignore, jadi tidak ikut terkirim ke GitHub.
// Jangan menulis Server Key di file ini (yang berakhiran .example.php),
// di config.php, atau di kode React.
// =========================================================

return [
    'midtrans_client_key' => '',
    'midtrans_server_key' => '',

    // false = Sandbox (uji coba, tanpa uang sungguhan).
    // true  = Production (uang sungguhan, perlu key Production).
    'midtrans_production' => false,
];
