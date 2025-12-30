<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/util.php';

start_session();
$body = read_json_body();

$name = trim($body['name'] ?? '');
$email = strtolower(trim($body['email'] ?? ''));
$password = (string)($body['password'] ?? '');

if ($name === '' || $email === '' || $password === '') {
  json_response(['ok' => false, 'error' => 'Missing fields'], 400);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  json_response(['ok' => false, 'error' => 'Invalid email'], 400);
}
if (strlen($password) < 6) {
  json_response(['ok' => false, 'error' => 'Password must be at least 6 chars'], 400);
}

$pdo = db();

// Check if email exists
$stmt = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
$stmt->execute([$email]);
if ($stmt->fetch()) {
  json_response(['ok' => false, 'error' => 'Email already registered'], 409);
}

$hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)');
$stmt->execute([$name, $email, $hash]);

$userId = (int)$pdo->lastInsertId();

$user = ['id' => $userId, 'name' => $name, 'email' => $email];
$_SESSION['user'] = $user;

json_response(['ok' => true, 'user' => $user], 201);
