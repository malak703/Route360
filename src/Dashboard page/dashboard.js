// dashboard.js
// Dashboard using JSON (server) via PHP API (trips_read.php / trips_write.php)
// Still uses localStorage only for username display (optional).

// HARD AUTH GUARD
const userId = (window.getCurrentUserId && getCurrentUserId()) || null;
if (!userId) {
  window.location.replace("../Auth page/auth.html");
  throw new Error("Not signed in");
}
/////////////////////////////////////////////////////
const COUNTRIES = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",

  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",

  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",

  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",

  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",

  "Fiji",
  "Finland",
  "France",

  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",

  "Haiti",
  "Honduras",
  "Hungary",

  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",

  "Jamaica",
  "Japan",
  "Jordan",

  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",

  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",

  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar",

  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",

  "Oman",

  "Pakistan",
  "Palau",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",

  "Qatar",

  "Romania",
  "Russia",
  "Rwanda",

  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",

  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",

  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",

  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",

  "Yemen",

  "Zambia",
  "Zimbabwe"
];



const countryInput = document.getElementById("countryInput");
const countrySuggestions = document.getElementById("countrySuggestions");

if (countryInput && countrySuggestions) {
  countryInput.addEventListener("input", () => {
    const value = countryInput.value.toLowerCase().trim();
    countrySuggestions.innerHTML = "";

    if (!value) {
      countrySuggestions.classList.add("hidden");
      return;
    }

    const matches = COUNTRIES
  .filter(c => c.toLowerCase().includes(value))
  .slice(0, 8);


    if (!matches.length) {
      countrySuggestions.classList.add("hidden");
      return;
    }

    matches.forEach(country => {
      const div = document.createElement("div");
      div.textContent = country;
      div.addEventListener("click", () => {
        countryInput.value = country;
        countrySuggestions.classList.add("hidden");
      });
      countrySuggestions.appendChild(div);
    });

    countrySuggestions.classList.remove("hidden");
  });

  // Hide dropdown when clicking outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete")) {
      countrySuggestions.classList.add("hidden");
    }
  });
}

///////////////////////////////////////////////////////////
// ---------------- JSON API helpers ----------------
// Dashboard page is: /src/Dashboard page/dashboard.html
// API is in: /api/  (project root)
// So relative path from here: ../../api/...
async function apiLoadTrips(userId) {
  const res = await fetch(`../../api/trips_read.php?userId=${encodeURIComponent(userId)}`, {
    credentials: "same-origin",
    cache: "no-store",
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Failed to load trips");
  return Array.isArray(data.trips) ? data.trips : [];
}

async function apiSaveTrips(userId, trips) {
  const res = await fetch(`../../api/trips_write.php`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ userId, trips }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || "Failed to save trips");
  return true;
}

(function () {
  const modal = document.getElementById("modal");
  const openBtn = document.getElementById("openAdd");
  const closeBtn = document.getElementById("closeModal");
  const saveBtn = document.getElementById("saveTrip");

  const modalTitle = document.getElementById("modalTitle");
  const coverInput = document.getElementById("coverInput");
  const imgPreview = document.getElementById("imgPreview");
  const titleInput = document.getElementById("titleInput");
  const descInput = document.getElementById("descInput");
  const startDate = document.getElementById("startDate");
  const endDate = document.getElementById("endDate");

  const welcomeText = document.getElementById("welcomeText");
  const welcomeSub = document.getElementById("welcomeSub");
  const grid = document.getElementById("tripsGrid");

  // Username is fine to keep in localStorage (not required to move to JSON)
  const KEY_NAME = `route360_username_${userId}_v1`;

  function ensureUserName() {
    let name = localStorage.getItem(KEY_NAME);
    if (name) return name;

    const user = (window.getCurrentUser && getCurrentUser()) || null;
    if (user && user.name) {
      name = user.name;
      localStorage.setItem(KEY_NAME, name);
      return name;
    }

    name = "Guest";
    localStorage.setItem(KEY_NAME, name);
    return name;
  }

  let username = ensureUserName();
  welcomeText.textContent = `welcome Back, ${username}!`.replace(/^./, (s) =>
    s.toUpperCase()
  );

  // In-memory trips (source of truth for this page)
  let tripsState = [];

  function formatDate(d) {
    try {
      const dt = new Date(d);
      return dt.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch (e) {
      return d;
    }
  }

  function placeholderDataUrl(title) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='700'><rect width='100%' height='100%' fill='#cfdfe6'/><text x='50%' y='50%' font-family='Merriweather,serif' font-size='48' fill='#3b5e62' text-anchor='middle'>${escapeHtml(
      title || "Trip"
    )}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function escapeHtml(s) {
    return (s || "").replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }

  function updateWelcomeSummary(trips) {
    const now = new Date();
    const upcoming = (trips || []).filter((t) => t.end && new Date(t.end) >= now)
      .length;
    welcomeSub.textContent = `You have ${trips.length} trips planned, ${upcoming} upcoming.`;
  }

  function renderTrips() {
    const trips = tripsState;
    grid.innerHTML = "";

    if (trips.length === 0) {
      const empty = document.createElement("div");
      empty.style.gridColumn = "1 / -1";
      empty.innerHTML =
        '<p style="color:var(--muted);font-size:16px">No trips yet — click "New trip" to add one.</p>';
      grid.appendChild(empty);
      updateWelcomeSummary(trips);
      return;
    }

    trips.forEach((trip) => {
      const card = document.createElement("div");
      card.className = "trip-card";
      card.style.cursor = "pointer";

      card.innerHTML = `
        <div class="cover">
          <img src="${trip.coverDataUrl || placeholderDataUrl(trip.title)}" alt="">
          <div class="cover-title">${escapeHtml(trip.title || "Untitled")}</div>
        </div>
        <div class="meta">
          ${escapeHtml(trip.title || "Untitled")}
          <small>${trip.start ? formatDate(trip.start) : ""}${
        trip.start && trip.end ? " to " : ""
      }${trip.end ? formatDate(trip.end) : ""}</small>
        </div>
      `;

      // ✅ navigation when clicking card
      card.addEventListener("click", () => {
        window.location.href = `../trip%20page/trip.html?id=${encodeURIComponent(
          trip.id
        )}`;
      });

      // actions container (Edit / Delete)
      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "8px";
      actions.style.marginTop = "8px";

      const editBtn = document.createElement("button");
      editBtn.className = "btn ghost";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openEditModal(trip.id);
      });

      const delBtn = document.createElement("button");
      delBtn.className = "btn";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (!confirm("Delete this trip? This action cannot be undone.")) return;

        tripsState = tripsState.filter((t) => t.id !== trip.id);

        try {
          await apiSaveTrips(userId, tripsState);
          renderTrips();
        } catch (err) {
          console.error(err);
          alert("Could not delete trip (save failed).");
        }
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      card.appendChild(actions);

      grid.appendChild(card);
    });

    updateWelcomeSummary(trips);
  }

  // open modal
  openBtn.addEventListener("click", () => {
    modal.style.display = "flex";
  });
  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  function closeModal() {
    modal.style.display = "none";
    coverInput.value = "";
    imgPreview.innerHTML = "No image";
    titleInput.value = "";
    descInput.value = "";
    startDate.value = "";
    endDate.value = "";
    currentCoverDataUrl = "";
    editingTripId = null;
    if (modalTitle) modalTitle.textContent = "Add new trip";
    if (saveBtn) saveBtn.textContent = "Save trip";
    
  }

  function openEditModal(id) {
    const t = tripsState.find((x) => x.id === id);
    if (!t) return alert("Trip not found");

    editingTripId = id;
    titleInput.value = t.title || "";
    descInput.value = t.desc || "";
    startDate.value = t.start || "";
    endDate.value = t.end || "";
    currentCoverDataUrl = t.coverDataUrl || "";

    imgPreview.innerHTML = "";
    const img = document.createElement("img");
    img.src = currentCoverDataUrl || placeholderDataUrl(t.title);
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    imgPreview.appendChild(img);

    if (modalTitle) modalTitle.textContent = "Edit trip";
    if (saveBtn) saveBtn.textContent = "Update trip";
    modal.style.display = "flex";
  }

  let currentCoverDataUrl = "";
  let editingTripId = null;

  coverInput.addEventListener("change", (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) {
      imgPreview.innerHTML = "No image";
      currentCoverDataUrl = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = async () => {
        const MAX = 1200;
        let { width: w, height: h } = img;
        const scale = Math.min(1, MAX / Math.max(w, h));
        w = Math.round(w * scale);
        h = Math.round(h * scale);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.85;
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        const TARGET_LEN = 700_000;

        while (dataUrl.length > TARGET_LEN && quality > 0.4) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        currentCoverDataUrl = dataUrl;

        imgPreview.innerHTML = "";
        const previewImg = document.createElement("img");
        previewImg.src = currentCoverDataUrl;
        previewImg.style.width = "100%";
        previewImg.style.height = "100%";
        previewImg.style.objectFit = "cover";
        imgPreview.appendChild(previewImg);
      };
      img.src = e.target.result;
    };

    reader.readAsDataURL(f);
  });

  saveBtn.addEventListener("click", async () => {
    const title = titleInput.value.trim() || "Untitled trip";
    const desc = descInput.value.trim() || "";
    const start = startDate.value || "";
    const end = endDate.value || "";
    const coverDataUrl = currentCoverDataUrl || placeholderDataUrl(title);
      const country = countryInput.value.trim();

    if (editingTripId) {
      const idx = tripsState.findIndex((t) => t.id === editingTripId);
      if (idx !== -1) {
        tripsState[idx] = Object.assign({}, tripsState[idx], {
          title,
          desc,
          start,
          end,
          coverDataUrl,
        });
      }
    } else {
      const id = "t_" + Date.now();
      // Include itinerary/locations/scrapbook so trip page always has expected shape
      tripsState.unshift({
        id,
        title,
        desc,
        start,
        end,
        coverDataUrl,
        itinerary: [],
        locations: [],
        scrapbook: { bg: "#ffffff", zoom: 100, items: [], drawStrokes: [] },
      });
    }

    try {
      await apiSaveTrips(userId, tripsState);
      renderTrips();
      closeModal();
    } catch (err) {
      console.error(err);
      alert("Could not save trip (server save failed).");
    }
  });

  welcomeText.addEventListener("click", () => {
    const newName =
      prompt("Set your display name", localStorage.getItem(KEY_NAME) || "") ||
      "";
    if (newName) {
      localStorage.setItem(KEY_NAME, newName);
      username = newName;
      welcomeText.textContent = `welcome Back, ${username}!`.replace(
        /^./,
        (s) => s.toUpperCase()
      );
    }
  });

  // initial render (load from JSON)
  (async function init() {
    try {
      tripsState = await apiLoadTrips(userId);
    } catch (err) {
      console.error(err);
      tripsState = [];
      alert("Could not load trips from server. (Check api + trips.json)");
    }
    renderTrips();
  })();

  // close modal with Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.style.display === "flex") closeModal();
  });
})();
