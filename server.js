// Import the packages we installed
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

// Create an Express application
const app = express();
const port = 3000;
app.use(express.json());

// Use the CORS middleware to allow cross-origin requests
app.use(cors());

// --- Database Connection ---
const db = mysql.createConnection({
  host: "localhost",
  user: "root", // Your MySQL username
  password: "Mals@123", // Your MySQL password
  database: "nurse_shift_scheduling",
});

// Connect to the database
db.connect((err) => {
  if (err) {
    console.error("Error connecting to the database:", err);
    return;
  }
  console.log("✅ Successfully connected to the MySQL database.");
});

// --- API Endpoints ---

// Get full schedule for a specific date
app.get("/api/schedule", (req, res) => {
  const scheduleDate = req.query.date || "2025-08-30"; // fallback if no date provided

  const sqlQuery = `
    SELECT 
        n.employee_id,
        n.first_name,
        n.last_name,
        w.ward_name,
        s.shift_name,
        sc.schedule_date
    FROM 
        schedule AS sc
    JOIN 
        nurses AS n ON sc.nurse_id = n.nurse_id
    JOIN 
        wards AS w ON sc.ward_id = w.ward_id
    JOIN 
        shifts AS s ON sc.shift_id = s.shift_id
    WHERE 
        sc.schedule_date = ?;
  `;

  db.query(sqlQuery, [scheduleDate], (err, results) => {
    if (err) {
      console.error("Error fetching schedule:", err);
      res.status(500).send("Error fetching schedule from database");
      return;
    }
    res.json(results);
  });
});

// Get all nurses
app.get("/api/nurses", (req, res) => {
  const sqlQuery = "SELECT * FROM nurses;";
  db.query(sqlQuery, (err, results) => {
    if (err) {
      console.error("Error fetching nurses:", err);
      res.status(500).send("Error fetching nurses from database");
      return;
    }
    res.json(results);
  });
});

// Get all wards
app.get("/api/wards", (req, res) => {
  const sqlQuery = "SELECT * FROM wards;";
  db.query(sqlQuery, (err, results) => {
    if (err) {
      console.error("Error fetching wards:", err);
      res.status(500).send("Error fetching wards from database");
      return;
    }
    res.json(results);
  });
});

// Assign a shift
app.post("/api/assignments", (req, res) => {
  const { schedule_date, nurse_id, ward_id, shift_id } = req.body;

  if (!schedule_date || !nurse_id || !ward_id || !shift_id) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const sqlQuery = `
    INSERT INTO schedule (schedule_date, nurse_id, ward_id, shift_id)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
      ward_id = VALUES(ward_id),
      shift_id = VALUES(shift_id)
  `;

  db.query(sqlQuery, [schedule_date, nurse_id, ward_id, shift_id], (err, results) => {
    if (err) {
      console.error("Error assigning shift:", err);
      res.status(500).send("Error assigning shift");
      return;
    }
    res.status(201).json({ message: "✅ Shift assigned successfully!" });
  });
});

// --- Start the Server ---
app.listen(port, () => {
  console.log(`🚀 Server is running on http://localhost:${port}`);
});
