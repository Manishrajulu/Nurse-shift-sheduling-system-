// --- Global State ---
let allNurses = [];
let allWards = [];
// Store the currently viewed date in a variable, defaulting to today
let currentlyViewingDate = new Date().toISOString().slice(0, 10);

// --- 1. API Fetching Functions ---

async function fetchDashboardData() {
  try {
    // Now we send the currently viewed date to the backend as a query parameter
    const response = await fetch(
      `http://localhost:3000/api/schedule?date=${currentlyViewingDate}`
    );
    if (!response.ok) throw new Error("Network response was not ok");
    const schedule = await response.json();
    renderCalendar(schedule);
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
  }
}

async function fetchNursesAndWards() {
  try {
    const [nursesResponse, wardsResponse] = await Promise.all([
      fetch("http://localhost:3000/api/nurses"),
      fetch("http://localhost:3000/api/wards"),
    ]);
    if (!nursesResponse.ok || !wardsResponse.ok) {
      throw new Error("Failed to fetch nurses or wards");
    }
    allNurses = await nursesResponse.json();
    allWards = await wardsResponse.json();
    renderNurseTable(allNurses);
    renderWardFilter(allWards);
    renderShiftForm(allNurses, allWards);
    renderWardGrid(allWards);
  } catch (error) {
    console.error("Failed to fetch initial nurse and ward data:", error);
  }
}

async function submitShiftAssignment(assignmentData) {
  try {
    const response = await fetch("http://localhost:3000/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assignmentData),
    });
    if (!response.ok) throw new Error("Failed to assign shift");

    const btn = document.querySelector(".assign-btn");
    btn.textContent = "Assigned!";
    btn.style.background = "#4bb543";
    setTimeout(() => {
      btn.textContent = "Assign Shift";
      btn.style.background = "";
    }, 1200);

    // --- DYNAMIC UPDATE LOGIC ---
    // 1. Update the global date to the one we just assigned
    currentlyViewingDate = assignmentData.date;
    // 2. Set the dashboard date picker's value to match
    document.getElementById("dashboard-date-picker").value =
      currentlyViewingDate;
    // 3. Refresh the dashboard, which will now fetch data for the new date
    fetchDashboardData();
    // 4. Automatically switch the view to the dashboard page
    document.querySelector('.nav-link[data-page="dashboard"]').click();
  } catch (error) {
    console.error("Error submitting shift assignment:", error);
    alert("Failed to assign shift. Please try again.");
  }
}

// --- 2. Rendering Functions ---

function renderCalendar(scheduleData) {
  const calendar = document.querySelector(".calendar-view");
  calendar.innerHTML = "";
  if (!scheduleData || scheduleData.length === 0) {
    calendar.innerHTML = "<p>No nurses are scheduled for this date.</p>";
    return;
  }
  scheduleData.forEach((nurse) => {
    const card = document.createElement("div");
    card.className = "ward-card";
    const fullName = `${nurse.first_name} ${nurse.last_name}`;
    const employeeId = nurse.employee_id;
    const wardName = nurse.ward_name;
    const shiftName = nurse.shift_name;
    card.innerHTML = `
      <div style="font-weight:600; font-size:1.1rem;">${fullName}</div>
      <div>ID: ${employeeId}</div>
      <div>Ward: ${wardName}</div>
      <span class="nurse-shift ${(shiftName || "Unassigned")
        .toLowerCase()
        .replace(" ", "")}">
        ${shiftName || "Unassigned"}
      </span>
    `;
    calendar.appendChild(card);
  });
}

function renderNurseTable(nursesData) {
  const tbody = document.querySelector(".nurse-table tbody");
  tbody.innerHTML = "";
  nursesData.forEach((nurse) => {
    const tr = document.createElement("tr");
    const fullName = `${nurse.first_name} ${nurse.last_name}`;
    const employeeId = nurse.employee_id;
    tr.innerHTML = `
      <td>${fullName}</td>
      <td>${employeeId}</td>
      <td>N/A</td> 
      <td>N/A</td>
    `;
    tbody.appendChild(tr);
  });
}

function renderWardFilter(wardsData) {
  const filter = document.getElementById("nurse-filter");
  filter.innerHTML = '<option value="all">All Wards</option>';
  wardsData.forEach((w) => {
    const opt = document.createElement("option");
    opt.value = w.ward_name;
    opt.textContent = w.ward_name;
    filter.appendChild(opt);
  });
}

function renderShiftForm(nursesData, wardsData) {
  const nurseSelect = document.getElementById("nurse-select");
  const wardSelect = document.getElementById("ward-select");
  nurseSelect.innerHTML = "";
  wardSelect.innerHTML = "";
  nursesData.forEach((n) => {
    const opt = document.createElement("option");
    opt.value = n.nurse_id;
    opt.textContent = `${n.first_name} ${n.last_name} (${n.employee_id})`;
    nurseSelect.appendChild(opt);
  });
  wardsData.forEach((w) => {
    const opt = document.createElement("option");
    opt.value = w.ward_name;
    opt.textContent = w.ward_name;
    wardSelect.appendChild(opt);
  });
}

function renderWardGrid(wardsData) {
  const grid = document.querySelector(".ward-grid");
  grid.innerHTML = "";
  wardsData.forEach((ward) => {
    const card = document.createElement("div");
    card.className = "ward-card";
    card.innerHTML = `
      <div style="font-weight:600; font-size:1.1rem;">${ward.ward_name}</div>
      <div>ID: ${ward.ward_id}</div>
    `;
    grid.appendChild(card);
  });
}

// --- 3. Event Listeners ---

document
  .getElementById("dashboard-date-picker")
  .addEventListener("change", (e) => {
    currentlyViewingDate = e.target.value;
    fetchDashboardData();
  });

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    document
      .querySelectorAll(".nav-link")
      .forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    document
      .querySelectorAll(".page-section")
      .forEach((sec) => sec.classList.remove("active"));
    document.getElementById(link.dataset.page).classList.add("active");
  });
});

document.getElementById("nurse-search").addEventListener("input", (e) => {
  const searchTerm = e.target.value.toLowerCase();
  // The filter by ward is removed as the /api/nurses endpoint doesn't provide ward data.
  // We filter the globally stored 'allNurses' array.
  const filteredNurses = allNurses.filter((n) => {
    const fullName = `${n.first_name} ${n.last_name}`.toLowerCase();
    const employeeId = n.employee_id.toLowerCase();
    return fullName.includes(searchTerm) || employeeId.includes(searchTerm);
  });
  renderNurseTable(filteredNurses);
});

document.getElementById("shift-form").addEventListener("submit", function (e) {
  e.preventDefault();
  const assignment = {
    nurseId: document.getElementById("nurse-select").value,
    ward: document.getElementById("ward-select").value,
    shift: document.getElementById("shift-select").value,
    date: document.getElementById("date-select").value,
  };
  submitShiftAssignment(assignment);
});

// --- 4. Initial Application Load ---

document.addEventListener("DOMContentLoaded", () => {
  // Set the initial value of both date pickers to today
  document.getElementById("dashboard-date-picker").value = currentlyViewingDate;
  document.getElementById("date-select").value = currentlyViewingDate;

  fetchDashboardData();
  fetchNursesAndWards();
});
