// Global variables to store data fetched from the API
let allNurses = [];
let allWards = [];

// --- 1. API Fetching Functions ---

async function fetchDashboardData() {
  try {
    // Fetches the main schedule data for the dashboard view
    // This is CORRECT because it explicitly calls the backend on port 3000
    const response = await fetch("http://localhost:3000/api/schedule"); // Assumes an endpoint for the main schedule
    if (!response.ok) throw new Error("Network response was not ok");
    const schedule = await response.json();
    renderCalendar(schedule);
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    // Optionally display an error message in the UI
  }
}

async function fetchNursesAndWards() {
  try {
    // Fetches all nurses and all wards in parallel for efficiency
    const [nursesResponse, wardsResponse] = await Promise.all([
      fetch("http://localhost:3000/api/nurses"),
      fetch("http://localhost:3000/api/wards"),
    ]);

    if (!nursesResponse.ok || !wardsResponse.ok) {
      throw new Error("Failed to fetch nurses or wards");
    }

    allNurses = await nursesResponse.json();
    allWards = await wardsResponse.json();

    // Once data is fetched, render all components that depend on it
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

    // Handle success (e.g., show success message, refresh data)
    const btn = document.querySelector(".assign-btn");
    btn.textContent = "Assigned!";
    btn.style.background = "#4bb543";
    setTimeout(() => {
      btn.textContent = "Assign Shift";
      btn.style.background = "";
    }, 1200);

    // Optionally, refresh the dashboard data to show the new assignment
    fetchDashboardData();
  } catch (error) {
    console.error("Error submitting shift assignment:", error);
    alert("Failed to assign shift. Please try again.");
  }
}

// --- 2. Rendering Functions (now accept data as parameters) ---

function renderCalendar(scheduleData) {
  const calendar = document.querySelector(".calendar-view");
  calendar.innerHTML = ""; // Clear existing cards

  // Check if scheduleData is valid and not empty
  if (!scheduleData || scheduleData.length === 0) {
    calendar.innerHTML = "<p>No nurses are scheduled for this date.</p>";
    return;
  }

  scheduleData.forEach((nurse) => {
    const card = document.createElement("div");
    card.className = "ward-card";

    // Use the correct property names from your database query results
    const fullName = `${nurse.first_name} ${nurse.last_name}`;
    const employeeId = nurse.employee_id;
    const wardName = nurse.ward_name;
    const shiftName = nurse.shift_name; // Note: the column from the JOIN is shift_name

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

// This is the corrected function
function renderNurseTable(nursesData) {
  const tbody = document.querySelector(".nurse-table tbody");
  tbody.innerHTML = "";
  nursesData.forEach((nurse) => {
    const tr = document.createElement("tr");

    // Use the correct properties from your database table
    const fullName = `${nurse.first_name} ${nurse.last_name}`;
    const employeeId = nurse.employee_id;

    tr.innerHTML = `
            <td>${fullName}</td>
            <td>${employeeId}</td>
            <td>N/A</td> 
            <td>N/A</td>
        `;
    // In this table, we display 'N/A' for ward and shift,
    // as this API endpoint provides a general list of all nurses,
    // not their specific assignment for the day.

    tbody.appendChild(tr);
  });
}

function renderWardFilter(wardsData) {
  const filter = document.getElementById("nurse-filter");
  filter.innerHTML = '<option value="all">All Wards</option>';
  wardsData.forEach((w) => {
    const opt = document.createElement("option");
    // Use the correct property: ward_name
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
    // Use the correct properties for the nurse dropdown
    opt.value = n.nurse_id; // Use the primary key for submissions
    opt.textContent = `${n.first_name} ${n.last_name} (${n.employee_id})`;
    nurseSelect.appendChild(opt);
  });

  wardsData.forEach((w) => {
    const opt = document.createElement("option");
    // Use the correct property for the ward dropdown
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
    // This simplified card correctly displays the data we have
    card.innerHTML = `
      <div style="font-weight:600; font-size:1.1rem;">${ward.ward_name}</div>
      <div>ID: ${ward.ward_id}</div>
    `;
    grid.appendChild(card);
  });
}

// --- 3. Event Listeners ---

// Navigation logic remains the same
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

// Nurses page: Search and filter events now use the 'allNurses' data store
document.getElementById("nurse-search").addEventListener("input", (e) => {
  const searchTerm = e.target.value.toLowerCase();
  const wardFilter = document.getElementById("nurse-filter").value;
  const filteredNurses = allNurses.filter(
    (n) =>
      (wardFilter === "all" || n.ward === wardFilter) &&
      (n.name.toLowerCase().includes(searchTerm) ||
        n.id.toLowerCase().includes(searchTerm))
  );
  renderNurseTable(filteredNurses);
});

document.getElementById("nurse-filter").addEventListener("change", (e) => {
  const wardFilter = e.target.value;
  const searchTerm = document
    .getElementById("nurse-search")
    .value.toLowerCase();
  const filteredNurses = allNurses.filter(
    (n) =>
      (wardFilter === "all" || n.ward === wardFilter) &&
      (n.name.toLowerCase().includes(searchTerm) ||
        n.id.toLowerCase().includes(searchTerm))
  );
  renderNurseTable(filteredNurses);
});

// Shift Assignment page: Form submission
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
  fetchDashboardData();
  fetchNursesAndWards();
});
