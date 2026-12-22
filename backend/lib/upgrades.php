<?php
// =========================================================
// KOLOM TAMBAHAN
// Ditambahkan otomatis agar database lama tidak perlu diimpor ulang.
// =========================================================

function ensure_extra_columns(): void
{
    // Kolom terakhir di daftar ini sudah ada berarti semuanya sudah ada.
    if (query("SHOW COLUMNS FROM articles LIKE 'author_id'")->fetch()) return;

    add_column('self_assessments', 'test_type', "VARCHAR(20) NOT NULL DEFAULT ''"); // kosong = tes versi lama
    add_column('articles', 'video_url', "VARCHAR(255) NOT NULL DEFAULT ''");
    add_column('articles', 'author_id', "VARCHAR(64) NOT NULL DEFAULT ''"); // diisi untuk artikel Mitra
}
