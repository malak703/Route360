<?php
// require_once __DIR__ . '/DB.php'; // matches your file name exactly: DB.php

// try {
//   $pdo = db(); // your DB.php must have function db()
//   $stmt = $pdo->query("SELECT DATABASE() AS dbname");
//   $row = $stmt->fetch(PDO::FETCH_ASSOC);

//   header('Content-Type: application/json; charset=utf-8');
//   echo json_encode([
//     "ok" => true,
//     "connected" => true,
//     "database" => $row["dbname"] ?? null,
//   ]);
// } catch (Throwable $e) {
//   http_response_code(500);
//   header('Content-Type: application/json; charset=utf-8');
//   echo json_encode([
//     "ok" => false,
//     "connected" => false,
//     "error" => $e->getMessage(),
//   ]);
// }
