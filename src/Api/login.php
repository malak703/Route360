<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/util.php';

start_session();
$body = read_json_body();

$email = strtolower(trim($body['email'] ?? ''));
$password = (string)($body['password'] ?? '');

if ($email === '' || $password === '') {
  json_response(['ok' => false, 'error' => 'Missing fields'], 400);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
$row = $stmt->fetch();

if (!$row || !password_verify($password, $row['password_hash'])) {
  json_response(['ok' => false, 'error' => 'Invalid email or password'], 401);
}

$user = ['id' => (int)$row['id'], 'name' => $row['name'], 'email' => $row['email']];
$_SESSION['user'] = $user;

json_response(['ok' => true, 'user' => $user]);
