<?php
// api/trips_write.php
// POST JSON: { userId: "...", trips: [...] }
// Writes only that user's trips into data/trips.json

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function respond($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

$raw = file_get_contents('php://input');
if ($raw === false || trim($raw) === '') {
  respond(['ok' => false, 'error' => 'Missing JSON body'], 400);
}

$payload = json_decode($raw, true);
if (!is_array($payload)) {
  respond(['ok' => false, 'error' => 'Invalid JSON'], 400);
}

$userId = isset($payload['userId']) ? trim($payload['userId']) : '';
$trips  = isset($payload['trips']) ? $payload['trips'] : null;

if ($userId === '' || !is_array($trips)) {
  respond(['ok' => false, 'error' => 'Missing userId or trips'], 400);
}

if (!preg_match('/^[a-zA-Z0-9_\-]{1,64}$/', $userId)) {
  respond(['ok' => false, 'error' => 'Invalid userId format'], 400);
}

$dataFile = __DIR__ . '/../data/trips.json';

// Load existing DB (or empty)
$db = [];
if (file_exists($dataFile)) {
  $existing = file_get_contents($dataFile);
  if ($existing !== false && trim($existing) !== '') {
    $decoded = json_decode($existing, true);
    if (is_array($decoded)) $db = $decoded;
  }
}

// Update only this user
if (!isset($db[$userId]) || !is_array($db[$userId])) $db[$userId] = [];
$db[$userId]['trips'] = $trips;

// Save atomically with LOCK_EX
$out = json_encode($db, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
if ($out === false) {
  respond(['ok' => false, 'error' => 'Failed to encode JSON'], 500);
}

$ok = file_put_contents($dataFile, $out, LOCK_EX);
if ($ok === false) {
  respond(['ok' => false, 'error' => 'Failed to write data file'], 500);
}

respond(['ok' => true]);
