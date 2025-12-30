function basePath() {
  return location.pathname.split("/src/")[0];
}

function apiUrl(file) {
  return `${basePath()}/src/Api/${file}`; // Api capital A
}

function getCurrentUserId() {
  return localStorage.getItem("route360_currentUserId");
}

function getCurrentUser() {
  const raw = localStorage.getItem("route360_currentUser");
  return raw ? JSON.parse(raw) : null;
}

async function logout() {
  await fetch(apiUrl("logout.php"), { method: "POST", credentials: "include" });
  localStorage.removeItem("route360_currentUser");
  localStorage.removeItem("route360_currentUserId");
  window.location.href = `${basePath()}/src/Auth%20page/auth.html`;
}
