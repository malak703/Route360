// src/Auth page/auth.js

function basePath() {
  // Works with "route%20360" folder
  return location.pathname.split("/src/")[0];
}

function apiUrl(file) {
  // IMPORTANT: Api capital A (matches your folder)
  return `${basePath()}/src/Api/${file}`;
}

async function postJSON(file, data) {
  const res = await fetch(apiUrl(file), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });

  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { ok: false, error: text }; }

  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json;
}

function setCurrentUser(user) {
  // Keep your existing auth guards working
  localStorage.setItem("route360_currentUser", JSON.stringify(user));
  localStorage.setItem("route360_currentUserId", String(user.id));
}

function goToDashboard() {
  // Use your real folder name: "Dashboard page"
  window.location.href = `${basePath()}/src/Dashboard page/dashboard.html`;
}

document.addEventListener("DOMContentLoaded", () => {
  // Tabs + forms
  const tabSignIn = document.getElementById("tabSignIn");
  const tabRegister = document.getElementById("tabRegister");
  const signInForm = document.getElementById("signInForm");
  const registerForm = document.getElementById("registerForm");
  const gotoRegisterLink = document.getElementById("gotoRegisterLink");
  const gotoSignInLink = document.getElementById("gotoSignInLink");

  const siEmail = document.getElementById("siEmail");
  const siPassword = document.getElementById("siPassword");
  const siMsg = document.getElementById("siMsg");

  const regName = document.getElementById("regName");
  const regEmail = document.getElementById("regEmail");
  const regPassword = document.getElementById("regPassword");
  const regMsg = document.getElementById("regMsg");

  function showView(view) {
    const isSignIn = view === "signin";
    tabSignIn.classList.toggle("active", isSignIn);
    tabRegister.classList.toggle("active", !isSignIn);
    tabSignIn.setAttribute("aria-selected", String(isSignIn));
    tabRegister.setAttribute("aria-selected", String(!isSignIn));

    signInForm.classList.toggle("hidden", !isSignIn);
    registerForm.classList.toggle("hidden", isSignIn);

    siMsg.textContent = "";
    regMsg.textContent = "";
  }

  tabSignIn.addEventListener("click", (e) => { e.preventDefault(); showView("signin"); });
  tabRegister.addEventListener("click", (e) => { e.preventDefault(); showView("register"); });
  gotoRegisterLink.addEventListener("click", (e) => { e.preventDefault(); showView("register"); });
  gotoSignInLink.addEventListener("click", (e) => { e.preventDefault(); showView("signin"); });

  // SIGN IN via PHP
  signInForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    siMsg.textContent = "";

    const email = siEmail.value.trim().toLowerCase();
    const password = siPassword.value;

    try {
      const data = await postJSON("login.php", { email, password });
      setCurrentUser(data.user);
      goToDashboard();
    } catch (err) {
      siMsg.textContent = err.message || "Sign in failed — try again.";
    }
  });

  // REGISTER via PHP
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    regMsg.textContent = "";

    const name = regName.value.trim();
    const email = regEmail.value.trim().toLowerCase();
    const password = regPassword.value;

    if (!name || !email || !password) {
      regMsg.textContent = "Please provide name, email and password.";
      return;
    }

    try {
      const data = await postJSON("register.php", { name, email, password });
      setCurrentUser(data.user);
      goToDashboard();
    } catch (err) {
      regMsg.textContent = err.message || "Registration failed — try again.";
    }
  });

  showView("signin");
});
