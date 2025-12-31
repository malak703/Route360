<?php
// api/trips_read.php
// GET ?userId=...
// Returns: { ok: true, trips: [...] }

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

function respond($arr, $code = 200) {
  http_response_code($code);
  echo json_encode($arr, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

$userId = isset($_GET['userId']) ? trim($_GET['userId']) : '';
if ($userId === '') {
  respond(['ok' => false, 'error' => 'Missing userId'], 400);
}

// basic allow-list validation (prevents weird path tricks / garbage ids)
if (!preg_match('/^[a-zA-Z0-9_\-]{1,64}$/', $userId)) {
  respond(['ok' => false, 'error' => 'Invalid userId format'], 400);
}

$dataFile = __DIR__ . '/../data/trips.json';
if (!file_exists($dataFile)) {
  // If file doesn't exist yet, behave like empty DB.
  respond(['ok' => true, 'trips' => []]);
}

$raw = file_get_contents($dataFile);
if ($raw === false || trim($raw) === '') $raw = '{}';

$db = json_decode($raw, true);
if (!is_array($db)) $db = [];

$trips = [];
if (isset($db[$userId]) && isset($db[$userId]['trips']) && is_array($db[$userId]['trips'])) {
  $trips = $db[$userId]['trips'];
}

respond(['ok' => true, 'trips' => $trips]);
