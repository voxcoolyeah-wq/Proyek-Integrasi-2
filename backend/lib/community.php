<?php
// Suka, komentar, dan balasan pada postingan Community.
// Komentar disimpan di kolom JSON community_posts.comments. Setiap perubahan
// dibaca ulang dan dikunci di database agar komentar orang lain tidak tertimpa.

// Tandai komentar milik pengguna yang login tanpa membocorkan id pemiliknya.
function present_comments(array $comments, ?array $me): array
{
    return array_map(function ($comment) use ($me) {
        $comment['owner'] = $me !== null && ($comment['userId'] ?? null) === $me['id'];
        unset($comment['userId']);
        if (isset($comment['replies'])) {
            $comment['replies'] = present_comments($comment['replies'], $me);
        }
        return $comment;
    }, $comments);
}

function handle_community(string $method, string $postId, string $action, ?string $commentId): void
{
    $me = require_user();
    if (!find_item('communityPosts', $me, $postId)) {
        throw new ApiError('Postingan sudah tidak tersedia.', 404);
    }

    // PUT /communityPosts/{id}/like { liked: true|false }
    if ($action === 'like' && $method === 'PUT') {
        if (!empty(request_body()['liked'])) {
            query('INSERT IGNORE INTO community_likes (post_id, user_id) VALUES (?, ?)', [$postId, $me['id']]);
        } else {
            query('DELETE FROM community_likes WHERE post_id = ? AND user_id = ?', [$postId, $me['id']]);
        }
        send_json(find_item('communityPosts', $me, $postId));
    }

    if ($action !== 'comments') {
        throw new ApiError('Alamat API tidak ditemukan.', 404);
    }

    // POST   /communityPosts/{id}/comments            { content, parentId? }
    // PUT    /communityPosts/{id}/comments/{komentar}  { content }
    // DELETE /communityPosts/{id}/comments/{komentar}
    $body = $method === 'DELETE' ? [] : request_body();
    $content = mb_substr(trim((string) ($body['content'] ?? '')), 0, 300);
    if ($method !== 'DELETE' && $content === '') {
        throw new ApiError('Komentar tidak boleh kosong.');
    }

    db()->beginTransaction();
    try {
        $json = query('SELECT comments FROM community_posts WHERE id = ? FOR UPDATE', [$postId])->fetchColumn();
        $comments = json_decode((string) $json, true) ?: [];

        if ($method === 'POST' && $commentId === null) {
            $comments = add_comment($comments, $me, $content, $body['parentId'] ?? null);
        } elseif ($method === 'PUT' && $commentId !== null) {
            $comments = change_comment($comments, $commentId, function ($comment) use ($me, $content) {
                if (($comment['userId'] ?? null) !== $me['id']) {
                    throw new ApiError('Kamu hanya bisa mengubah komentarmu sendiri.', 403);
                }
                return array_merge($comment, ['content' => $content, 'edited' => true]);
            });
        } elseif ($method === 'DELETE' && $commentId !== null) {
            $comments = change_comment($comments, $commentId, function ($comment) use ($me) {
                if ($me['role'] === 'user') {
                    throw new ApiError('Data tidak bisa dihapus dari akun User.', 403);
                }
                if (($comment['userId'] ?? null) !== $me['id'] && $me['role'] !== 'admin') {
                    throw new ApiError('Kamu hanya bisa menghapus komentarmu sendiri.', 403);
                }
                return null;
            });
        } else {
            throw new ApiError('Metode tidak didukung untuk alamat ini.', 405);
        }

        query(
            'UPDATE community_posts SET comments = ? WHERE id = ?',
            [json_encode($comments, JSON_UNESCAPED_UNICODE), $postId]
        );
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
    send_json(find_item('communityPosts', $me, $postId));
}

function add_comment(array $comments, array $me, string $content, ?string $parentId): array
{
    $entry = [
        'id' => new_id($parentId ? 'REPLY' : 'COMMENT'),
        'userId' => $me['id'],
        'author' => $me['name'],
        'content' => $content,
        'time' => gmdate('Y-m-d\TH:i:s.000\Z'),
    ];
    if (!$parentId) {
        $comments[] = $entry + ['replies' => []];
        return $comments;
    }
    foreach ($comments as $index => $comment) {
        if ($comment['id'] === $parentId) {
            $comments[$index]['replies'][] = $entry;
            return $comments;
        }
    }
    throw new ApiError('Komentar yang dibalas sudah tidak tersedia.', 404);
}

// Cari komentar atau balasan lalu ganti; hasil null berarti dihapus.
function change_comment(array $comments, string $id, callable $change): array
{
    foreach ($comments as $index => $comment) {
        if ($comment['id'] === $id) {
            $next = $change($comment);
            if ($next === null) {
                array_splice($comments, $index, 1);
            } else {
                $comments[$index] = $next;
            }
            return $comments;
        }
        foreach ($comment['replies'] ?? [] as $replyIndex => $reply) {
            if ($reply['id'] === $id) {
                $next = $change($reply);
                if ($next === null) {
                    array_splice($comments[$index]['replies'], $replyIndex, 1);
                } else {
                    $comments[$index]['replies'][$replyIndex] = $next;
                }
                return $comments;
            }
        }
    }
    throw new ApiError('Komentar tidak ditemukan.', 404);
}
