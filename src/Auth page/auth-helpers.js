function basePath() {
  return location.pathname.split("/src/")[0];
}

function apiUrl(file) {
  return `${basePath()}/src/Api/${file}`; // Api capital A
}

function getCurrentUserId() {
  return localStorage.getItem("route360_currentUserId");
}

// Backwards-compat helper used in some pages (e.g. trip.js)
function clearCurrentUserId() {
  localStorage.removeItem("route360_currentUser");
  localStorage.removeItem("route360_currentUserId");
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



async function apiLoadTrips(userId) {
  const res = await fetch(`../api/trips_read.php?userId=${encodeURIComponent(userId)}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Failed to load trips");
  return data.trips || [];
}

async function apiSaveTrips(userId, trips) {
  const res = await fetch(`../api/trips_write.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ userId, trips }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Failed to save trips");
  return true;
}
