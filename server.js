// Import the packages we installed
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

// Create an Express application
const app = express();
const port = 3000;
app.use(express.json());
app.use(cors());

// --- Database Connection ---
// Make sure your password here is correct
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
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

// GET: Fetch the schedule for the dashboard
app.get("/api/schedule", (req, res) => {
  // Use a default date if none is provided in the query
  const scheduleDate = req.query.date || new Date().toISOString().slice(0, 10);

  const sqlQuery = `
    SELECT 
        n.employee_id, n.first_name, n.last_name,
        w.ward_name, s.shift_name, sc.schedule_date
    FROM schedule AS sc
    JOIN nurses AS n ON sc.nurse_id = n.nurse_id
    JOIN wards AS w ON sc.ward_id = w.ward_id
    JOIN shifts AS s ON sc.shift_id = s.shift_id
    WHERE sc.schedule_date = ?;
  `;

  db.query(sqlQuery, [scheduleDate], (err, results) => {
    if (err) {
      console.error("Error fetching schedule:", err);
      return res.status(500).send("Error fetching schedule from database");
    }
    res.json(results);
  });
});

// GET: Fetch all nurses
app.get("/api/nurses", (req, res) => {
  const sqlQuery = "SELECT * FROM nurses;";
  db.query(sqlQuery, (err, results) => {
    if (err) {
      console.error("Error fetching nurses:", err);
      return res.status(500).send("Error fetching nurses from database");
    }
    res.json(results);
  });
});

// GET: Fetch all wards
app.get("/api/wards", (req, res) => {
  const sqlQuery = "SELECT * FROM wards;";
  db.query(sqlQuery, (err, results) => {
    if (err) {
      console.error("Error fetching wards:", err);
      return res.status(500).send("Error fetching wards from database");
    }
    res.json(results);
  });
});

// POST: Assign a new shift
app.post("/api/assignments", (req, res) => {
  const { nurseId, ward, shift, date } = req.body;

  db.query(
    "SELECT ward_id FROM wards WHERE ward_name = ?",
    [ward],
    (err, wardResults) => {
      if (err || wardResults.length === 0) {
        return res.status(404).json({ message: "Ward not found" });
      }
      const wardId = wardResults[0].ward_id;

      db.query(
        "SELECT shift_id FROM shifts WHERE shift_name = ?",
        [shift],
        (err, shiftResults) => {
          if (err || shiftResults.length === 0) {
            return res.status(404).json({ message: "Shift not found" });
          }
          const shiftId = shiftResults[0].shift_id;

          const insertQuery = `
        INSERT INTO schedule (schedule_date, nurse_id, ward_id, shift_id)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE 
          ward_id = VALUES(ward_id), 
          shift_id = VALUES(shift_id);
      `;

          db.query(
            insertQuery,
            [date, nurseId, wardId, shiftId],
            (err, result) => {
              if (err) {
                console.error("Error assigning shift:", err);
                return res.status(500).json({
                  message:
                    "Error assigning shift. The nurse may already be scheduled for this day.",
                });
              }
              res
                .status(201)
                .json({ message: "✅ Shift assigned successfully!" });
            }
          );
        }
      );
    }
  );
});

// --- Start the Server ---
app.listen(port, () => {
  console.log(`🚀 Server is running on http://localhost:${port}`);
});
