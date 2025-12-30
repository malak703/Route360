<?php

require_once __DIR__ . '/util.php';

start_session();
$user = $_SESSION['user'] ?? null;

if (!$user) {
  json_response(['ok' => false, 'user' => null], 200);
}

json_response(['ok' => true, 'user' => $user], 200);
///////////////////////////////////////////////
async function ensureLoggedIn() {
  const res = await fetch(apiUrl("me.php"), { credentials: "include" });
  const data = await res.json();

  if (!data.ok || !data.user) {
    window.location.replace(`${location.pathname.split("/src/")[0]}/src/Auth%20page/auth.html`);
    return null;
  }

  setCurrentUser(data.user); // refresh localStorage
  return data.user;
}
