<?php

require_once __DIR__ . '/config.php';

function json_response($data, int $status = 200): void {
  http_response_code($status);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

function start_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;

  // safer session cookies
  session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => COOKIE_SECURE,
    'httponly' => true,
    'samesite' => COOKIE_SAMESITE
  ]);

  session_start();
}

function read_json_body(): array {
  $raw = file_get_contents('php://input');
  if (!$raw) return [];
  $data = json_decode($raw, true);
  return is_array($data) ? $data : [];
}

function require_login(): array {
  start_session();
  if (!isset($_SESSION['user'])) {
    json_response(['ok' => false, 'error' => 'Not authenticated'], 401);
  }
  return $_SESSION['user'];
}
