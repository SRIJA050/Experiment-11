const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;
const SECRET_KEY = "mysecretkey";

app.use(express.json());

// ---------------- DATABASE ----------------
const db = new sqlite3.Database('./students.db', (err) => {
    if (err) console.error(err.message);
    else console.log("Connected to SQLite database");
});

// Create table
db.run(`
CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    age INTEGER,
    grade TEXT
)
`, () => {
    console.log("Students table ready");
});

// ---------------- LOGIN (JWT) ----------------
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    if (username === "admin" && password === "1234") {
        const token = jwt.sign(
            { username },
            SECRET_KEY,
            { expiresIn: "1h" }
        );

        return res.json({ token });
    } else {
        return res.status(401).json({ message: "Invalid credentials" });
    }
});

// ---------------- AUTH MIDDLEWARE ----------------
function authenticateToken(req, res, next) {

    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: "Token required" });
    }

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) {
            return res.status(403).json({ message: "Invalid token" });
        }
        req.user = user;
        next();
    });
}

// ---------------- CRUD APIs ----------------

// GET all students
app.get('/students', authenticateToken, (req, res) => {
    db.all("SELECT * FROM students", [], (err, rows) => {
        if (err) return res.status(500).json(err);
        res.json(rows);
    });
});

// CREATE student
app.post('/students', authenticateToken, (req, res) => {
    const { name, age, grade } = req.body;

    db.run(
        "INSERT INTO students (name, age, grade) VALUES (?, ?, ?)",
        [name, age, grade],
        function (err) {
            if (err) return res.status(500).json(err);

            res.json({
                message: "Student Added",
                id: this.lastID
            });
        }
    );
});

// UPDATE student
app.put('/students/:id', authenticateToken, (req, res) => {
    const { name, age, grade } = req.body;
    const id = req.params.id;

    db.run(
        "UPDATE students SET name=?, age=?, grade=? WHERE id=?",
        [name, age, grade, id],
        function (err) {
            if (err) return res.status(500).json(err);

            res.json({ message: "Student Updated" });
        }
    );
});

// DELETE student
app.delete('/students/:id', authenticateToken, (req, res) => {
    const id = req.params.id;

    db.run(
        "DELETE FROM students WHERE id=?",
        [id],
        function (err) {
            if (err) return res.status(500).json(err);

            res.json({ message: "Student Deleted" });
        }
    );
});

// ---------------- SERVER ----------------
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
