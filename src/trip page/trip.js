// trip.js — Trip details page (JSON backend via PHP API)
// - guarded by auth
// - loads/saves trips per user using fetch(JSON) to /api/trips_read.php and /api/trips_write.php
// - tabs (overview / itinerary / map / scrapbook)
// - itinerary CRUD
// - locations UI + Photon autocomplete
// - Leaflet map with markers

// ---------------- AUTH GUARD ----------------
const userId = getCurrentUserId();
if (!userId) {
  window.location.replace("../Auth page/auth.html");
  throw new Error("Not signed in");
}

// ---------------- JSON API helpers ----------------
// Trip page is: /src/trip page/trip.html
// API is in: /api/  (project root)
// Relative from here: ../../api/...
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

// Read trip id from URL like ?id=t_123
function getTripIdFromUrl() {
  const p = new URLSearchParams(location.search);
  return p.get("id");
}

function formatDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function escapeHtml(s) {
  return (s || "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

// ---------------- MAIN ASYNC INIT ----------------
(async function initTripPage() {
  const tripId = getTripIdFromUrl();

  let trips = [];
  try {
    trips = await apiLoadTrips(userId);
  } catch (err) {
    console.error(err);
    alert("Could not load trips from server.");
    window.location.replace("../Dashboard page/dashboard.html");
    return;
  }

  let trip = trips.find((t) => t.id === tripId);

  // If the trip doesn't exist, bounce back to dashboard.
  if (!trip) {
    window.location.replace("../Dashboard page/dashboard.html");
    return;
  }

  // Ensure expected shapes exist
  trip.itinerary = trip.itinerary || [];
  trip.locations = trip.locations || [];
  trip.scrapbook = trip.scrapbook || { bg: "#ffffff", zoom: 100, items: [], drawStrokes: [] };
  trip.scrapbook.drawStrokes = trip.scrapbook.drawStrokes || [];

  // Save only this trip back into stored trips list (JSON).
  async function persistTrip() {
    const idx = trips.findIndex((t) => t.id === tripId);
    if (idx !== -1) {
      trips[idx] = trip;
      await apiSaveTrips(userId, trips);
    }
  }

  // Make persistTrip available to scrapbook.js (it calls persistTrip())
  window.persistTrip = persistTrip;
  window.trip = trip; // scrapbook.js expects global `trip`

  // ---------------- HEADER STUFF ----------------
  const backBtn = document.getElementById("backBtn");
  if (backBtn) backBtn.onclick = () => history.back();

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      clearCurrentUserId();
      window.location.replace("../Auth page/auth.html");
    };
  }

  // ---------------- FILL UI ----------------
  const heroImg = document.getElementById("heroImg");
  if (heroImg) heroImg.src = trip.coverDataUrl || "";

  const tripTitleEl = document.getElementById("tripTitle");
  if (tripTitleEl) tripTitleEl.textContent = trip.title || "Untitled Trip";

  const tripDatesEl = document.getElementById("tripDates");
  if (tripDatesEl) {
    tripDatesEl.textContent = `${formatDate(trip.start)}${
      trip.start && trip.end ? " to " : ""
    }${formatDate(trip.end)}`;
  }

  const overviewDatesEl = document.getElementById("overviewDates");
  if (overviewDatesEl) {
    overviewDatesEl.textContent = `Dates: ${formatDate(trip.start)} → ${formatDate(trip.end)}`;
  }

  const overviewDescEl = document.getElementById("overviewDesc");
  if (overviewDescEl) {
    overviewDescEl.textContent = trip.desc ? trip.desc : "No description yet.";
  }

  // ---------------- INITIAL RENDERS ----------------
  renderLocationLists();

  // ---------------- TABS ----------------
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const views = {
    overview: document.getElementById("tab-overview"),
    itinerary: document.getElementById("tab-itinerary"),
    map: document.getElementById("tab-map"),
    scrapbook: document.getElementById("tab-scrapbook"),
  };

  const rightMapPanel = document.getElementById("rightMapPanel");
  const contentGrid = document.querySelector(".content-grid");

  window.showTab = function showTab(name) {
    tabs.forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    Object.entries(views).forEach(([k, el]) => {
      if (el) el.classList.toggle("hide", k !== name);
    });

    if (rightMapPanel) {
      rightMapPanel.style.display =
        name === "itinerary" || name === "scrapbook" ? "none" : "block";
    }

    if (contentGrid) {
      contentGrid.classList.toggle(
        "single",
        name === "itinerary" || name === "scrapbook"
      );
    }

    if (name === "map") {
      setTimeout(() => {
        if (!mapReady) initLeafletMap();
        if (map) map.invalidateSize();
      }, 50);
    }
  };

  tabs.forEach((btn) =>
    btn.addEventListener("click", () => window.showTab(btn.dataset.tab))
  );
  window.showTab("overview");

  // ---------------- ITINERARY RENDER ----------------
  function renderItinerary() {
    const list = document.getElementById("itineraryList");
    if (!list) return;

    const items = trip.itinerary || [];
    if (!items.length) {
      list.textContent = "No itinerary yet.";
      return;
    }

    list.innerHTML = "";
    items.forEach((it, idx) => {
      const row = document.createElement("div");
      row.className = "itinerary-item";

      const left = document.createElement("div");
      const titleEl = document.createElement("strong");
      titleEl.textContent = it.title || "Day plan";
      left.appendChild(titleEl);

      if (it.date) {
        const dateSmall = document.createElement("small");
        dateSmall.textContent = formatDate(it.date);
        left.appendChild(dateSmall);
      }
      if (it.note) {
        const noteSmall = document.createElement("small");
        noteSmall.textContent = it.note;
        left.appendChild(noteSmall);
      }
      if (it.location) {
        const locSmall = document.createElement("small");
        locSmall.textContent = "Location: " + it.location;
        left.appendChild(locSmall);
      }

      const right = document.createElement("div");
      right.className = "muted";
      right.style.display = "flex";
      right.style.flexDirection = "column";
      right.style.alignItems = "flex-end";

      const dayText = document.createElement("div");
      dayText.textContent = `Day ${it.day || idx + 1}`;
      right.appendChild(dayText);

      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "6px";
      actions.style.marginTop = "6px";

      const addLocBtn = document.createElement("button");
      addLocBtn.className = "btn ghost";
      addLocBtn.textContent = "+Loc";
      addLocBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openLocModal("item", it.id);
      });

      const editBtn = document.createElement("button");
      editBtn.className = "btn ghost";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openItEdit(it.id);
      });

      const delBtn = document.createElement("button");
      delBtn.className = "btn";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        await deleteItItem(it.id);
      });

      actions.appendChild(addLocBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      right.appendChild(actions);

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    });
  }
  renderItinerary();

  // ---------------- TRIP-LEVEL LOCATIONS ----------------
  const locModal = document.getElementById("locModal");
  const locSearchInput = document.getElementById("locSearchInput");
  const locSuggestions = document.getElementById("locSuggestions");
  const locCancelBtn = document.getElementById("locCancelBtn");

  let locTargetType = "trip";
  let locTargetId = null;

  function openLocModal(type = "trip", id = null) {
    locTargetType = type;
    locTargetId = id;

    locModal.classList.remove("hide");
    locSearchInput.value = "";
    locSuggestions.classList.add("hide");
    locSuggestions.innerHTML = "";
    locSearchInput.focus();
  }

  function closeLocModal() {
    locModal.classList.add("hide");
  }
  if (locCancelBtn) locCancelBtn.addEventListener("click", closeLocModal);

  ["addLocationBtn", "overviewAddLoc", "mapAddLoc", "rightAddLoc"].forEach((btnId) => {
    const el = document.getElementById(btnId);
    if (el) el.addEventListener("click", () => openLocModal("trip"));
  });

  let debounceTimer = null;
  locSearchInput.addEventListener("input", () => {
    const q = locSearchInput.value.trim();
    clearTimeout(debounceTimer);

    if (q.length < 3) {
      locSuggestions.classList.add("hide");
      locSuggestions.innerHTML = "";
      return;
    }
    debounceTimer = setTimeout(() => searchPhoton(q), 350);
  });

  async function searchPhoton(query) {
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=6`;
      const res = await fetch(url);
      const data = await res.json();
      renderPhotonSuggestions(data.features || []);
    } catch (err) {
      console.error("Photon search failed:", err);
      locSuggestions.classList.add("hide");
    }
  }

  function makeLocationChip(loc) {
    const row = document.createElement("div");
    row.className = "location-chip";

    const left = document.createElement("div");
    left.className = "location-chip__left";

    const name = document.createElement("div");
    name.className = "location-chip__name";
    name.textContent = loc.title || loc.location || "Place";

    const meta = document.createElement("div");
    meta.className = "location-chip__meta";
    meta.textContent = loc.location || "";

    left.appendChild(name);
    left.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "location-chip__actions";

    const editBtn = document.createElement("button");
    editBtn.className = "chip-action chip-action--edit";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await editTripLocation(loc.id);
    });

    const delBtn = document.createElement("button");
    delBtn.className = "chip-action chip-action--delete";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await deleteTripLocation(loc.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    row.appendChild(left);
    row.appendChild(actions);

    row.addEventListener("click", () => {
      focusLocationOnMap(loc.id);
    });

    return row;
  }

  async function editTripLocation(locId) {
    const locs = trip.locations || [];
    const loc = locs.find((l) => l.id === locId);
    if (!loc) return;

    const newTitle = prompt("Edit place name", loc.title || loc.location || "");
    if (newTitle === null) return;

    loc.title = newTitle.trim() || loc.title;

    await persistTrip();
    renderLocationLists();
    refreshMapMarkers();
  }

  async function deleteTripLocation(locId) {
    if (!confirm("Delete this location?")) return;

    trip.locations = (trip.locations || []).filter((l) => l.id !== locId);

    await persistTrip();
    renderLocationLists();
    refreshMapMarkers();
  }

  function renderLocationLists() {
    const locs = trip.locations || [];

    const overviewContainer = document.getElementById("overviewLocations");
    const mapContainer = document.getElementById("mapLocations");

    if (overviewContainer) {
      overviewContainer.innerHTML = "";
      locs.forEach((loc) => overviewContainer.appendChild(makeLocationChip(loc)));
    }

    if (mapContainer) {
      mapContainer.innerHTML = "";
      if (!locs.length) {
        mapContainer.textContent = "No places yet.";
      } else {
        locs.forEach((loc) => mapContainer.appendChild(makeLocationChip(loc)));
      }
    }
  }

  function renderPhotonSuggestions(features) {
    locSuggestions.innerHTML = "";
    if (!features.length) {
      locSuggestions.classList.add("hide");
      return;
    }

    features.forEach((f) => {
      const p = f.properties || {};
      const name = p.name || p.street || "Unnamed place";
      const city = p.city || p.state || "";
      const country = p.country || "";
      const label = [name, city, country].filter(Boolean).join(", ");

      const li = document.createElement("li");
      li.textContent = label;

      li.addEventListener("click", async () => {
        const [lon, lat] = f.geometry.coordinates;
        await onPlaceSelected({ label, lat, lon });
      });

      locSuggestions.appendChild(li);
    });

    locSuggestions.classList.remove("hide");
  }

  async function onPlaceSelected(place) {
    const { label, lat, lon } = place;

    if (locTargetType === "trip") {
      trip.locations = trip.locations || [];
      trip.locations.push({
        id: "loc_" + Date.now(),
        location: label,
        title: label,
        lat,
        lng: lon,
      });
    } else if (locTargetType === "item") {
      const it = (trip.itinerary || []).find((x) => x.id === locTargetId);
      if (it) {
        it.location = label;
        it.lat = lat;
        it.lng = lon;
      }
    }

    await persistTrip();
    renderItinerary();
    renderLocationLists();
    refreshMapMarkers();
    closeLocModal();
  }

  // ---------------- ITINERARY ADD / EDIT FORM ----------------
  const itineraryAddBtn = document.getElementById("itineraryAddBtn");
  const itineraryForm = document.getElementById("itineraryForm");
  const itTitle = document.getElementById("itTitle");
  const itDate = document.getElementById("itDate");
  const itNote = document.getElementById("itNote");
  const saveItBtn = document.getElementById("saveItBtn");
  const cancelItBtn = document.getElementById("cancelItBtn");

  let editingItId = null;

  if (itineraryAddBtn) {
    itineraryAddBtn.addEventListener("click", () => {
      if (itineraryForm) itineraryForm.classList.remove("hide");
      if (itTitle) itTitle.focus();
    });
  }

  if (cancelItBtn) {
    cancelItBtn.addEventListener("click", () => {
      if (itineraryForm) itineraryForm.classList.add("hide");
      if (itTitle) itTitle.value = "";
      if (itDate) itDate.value = "";
      if (itNote) itNote.value = "";
      editingItId = null;
      if (saveItBtn) saveItBtn.textContent = "Add";
    });
  }

  function computeDayNumberFromDate(dateStr) {
    if (!trip.start || !dateStr) return null;
    const s = new Date(trip.start);
    s.setHours(0, 0, 0, 0);
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    const diff = Math.round((d - s) / (1000 * 60 * 60 * 24));
    return diff + 1;
  }

  if (saveItBtn) {
    saveItBtn.addEventListener("click", async () => {
      const title = (itTitle && itTitle.value.trim()) || "Activity";
      const date = (itDate && itDate.value) || "";
      const note = (itNote && itNote.value.trim()) || "";
      const dayNum = computeDayNumberFromDate(date);

      trip.itinerary = trip.itinerary || [];

      if (editingItId) {
        const idx = trip.itinerary.findIndex((i) => i.id === editingItId);
        if (idx !== -1) {
          trip.itinerary[idx] = {
            ...trip.itinerary[idx],
            title,
            date,
            note,
            day: dayNum || trip.itinerary[idx].day || idx + 1,
          };
        }
        editingItId = null;
        saveItBtn.textContent = "Add";
      } else {
        const item = { id: "it_" + Date.now(), title, date, note };
        if (dayNum) item.day = dayNum;
        trip.itinerary.push(item);
      }

      await persistTrip();
      renderItinerary();
      refreshMapMarkers();

      if (itineraryForm) itineraryForm.classList.add("hide");
      if (itTitle) itTitle.value = "";
      if (itDate) itDate.value = "";
      if (itNote) itNote.value = "";
    });
  }

  function openItEdit(id) {
    const it = (trip.itinerary || []).find((x) => x.id === id);
    if (!it) return alert("Itinerary item not found");

    editingItId = id;
    if (itTitle) itTitle.value = it.title || "";
    if (itDate) itDate.value = it.date || "";
    if (itNote) itNote.value = it.note || "";
    if (itineraryForm) itineraryForm.classList.remove("hide");
    if (saveItBtn) saveItBtn.textContent = "Update";
  }

  async function deleteItItem(id) {
    if (!confirm("Delete this itinerary item?")) return;
    trip.itinerary = (trip.itinerary || []).filter((i) => i.id !== id);
    await persistTrip();
    renderItinerary();
    refreshMapMarkers();
  }

  // ---------------- TRIP EDIT / DELETE ----------------
  const editTripBtn = document.getElementById("editTripBtn");
  const deleteTripBtn = document.getElementById("deleteTripBtn");

  if (deleteTripBtn) {
    deleteTripBtn.addEventListener("click", async () => {
      if (!confirm("Delete this trip? This action cannot be undone.")) return;

      trips = trips.filter((t) => t.id !== tripId);
      try {
        await apiSaveTrips(userId, trips);
      } catch (err) {
        console.error(err);
        alert("Delete failed (server save failed).");
        return;
      }

      window.location.replace("../Dashboard page/dashboard.html");
    });
  }

  if (editTripBtn) {
    editTripBtn.addEventListener("click", async () => {
      const newTitle = prompt("Trip title", trip.title || "") || "";
      const newDesc = prompt("Trip description", trip.desc || "") || "";
      const newStart = prompt("Start date (YYYY-MM-DD)", trip.start || "") || "";
      const newEnd = prompt("End date (YYYY-MM-DD)", trip.end || "") || "";

      trip.title = newTitle;
      trip.desc = newDesc;
      trip.start = newStart;
      trip.end = newEnd;

      await persistTrip();

      if (tripTitleEl) tripTitleEl.textContent = trip.title || "Untitled Trip";
      if (tripDatesEl) {
        tripDatesEl.textContent = `${formatDate(trip.start)}${
          trip.start && trip.end ? " to " : ""
        }${formatDate(trip.end)}`;
      }
      if (overviewDatesEl) {
        overviewDatesEl.textContent = `Dates: ${formatDate(trip.start)} → ${formatDate(trip.end)}`;
      }
      if (overviewDescEl) {
        overviewDescEl.textContent = trip.desc ? trip.desc : "No description yet.";
      }

      alert("Trip updated");
    });
  }

  // ---------------- LEAFLET + OSM ----------------
  let map;
  let mapReady = false;
  let mapMarkers = [];

  function initLeafletMap() {
    const mapEl = document.getElementById("map");
    if (!mapEl) return;

    map = L.map(mapEl).setView([20, 0], 2);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapReady = true;
    refreshMapMarkers();
  }

  function clearMarkers() {
    mapMarkers.forEach((m) => map.removeLayer(m));
    mapMarkers = [];
  }

  function refreshMapMarkers() {
    if (!mapReady || !map) return;

    clearMarkers();

    const items = (trip.itinerary || []).concat(trip.locations || []);
    items.forEach((it) => {
      if (typeof it.lat === "number" && typeof it.lng === "number") {
        const marker = L.marker([it.lat, it.lng])
          .addTo(map)
          .bindPopup(it.title || it.location || "Location");
        marker._locId = it.id;
        mapMarkers.push(marker);
      }
    });

    if (mapMarkers.length) {
      const group = L.featureGroup(mapMarkers);
      map.fitBounds(group.getBounds().pad(0.3));
    }
  }

  const mapTabBtn = tabs.find((t) => t.dataset.tab === "map");
  if (mapTabBtn) {
    mapTabBtn.addEventListener("click", () => {
      if (!mapReady) {
        initLeafletMap();
        setTimeout(() => map.invalidateSize(), 0);
      } else {
        refreshMapMarkers();
        setTimeout(() => map.invalidateSize(), 0);
      }
    });
  }

  function focusLocationOnMap(locId) {
    if (!mapReady) initLeafletMap();

    const loc = (trip.locations || []).find((l) => l.id === locId);
    if (!loc || typeof loc.lat !== "number" || typeof loc.lng !== "number" || !map) return;

    const target = [loc.lat, loc.lng];
    map.setView(target, 10);

    const marker = mapMarkers.find((m) => m._locId === locId);
    if (marker) marker.openPopup();
  }

  // Expose for other functions
  window.refreshMapMarkers = refreshMapMarkers;
  window.renderLocationLists = renderLocationLists;
})();
