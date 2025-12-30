<?php
// src/api/config.php

// ✅ Change these to match your MySQL
define('DB_HOST', '127.0.0.1');
define('DB_NAME', 'route360');
define('DB_USER', 'root');
define('DB_PASS', ''); // XAMPP usually empty

// Session cookie settings (ok for localhost)
define('COOKIE_SECURE', false);  // set true when using https
define('COOKIE_SAMESITE', 'Lax');
