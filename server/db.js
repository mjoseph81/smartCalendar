import { Database } from "bun:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
const dataDir = path.resolve(import.meta.dir, "../data");
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}
export const db = new Database(path.join(dataDir, "smart_calendar.db"), { create: true });
db.run("PRAGMA journal_mode = WAL;");
// Initialize Settings, Auth, Notes, and Tasks tables
db.run(`
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS admin_auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    pin_hash TEXT NOT NULL,
    salt TEXT NOT NULL
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS task_owners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    avatar TEXT NOT NULL
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    routine TEXT NOT NULL DEFAULT 'morning', -- morning, afternoon, evening
    completed INTEGER NOT NULL DEFAULT 0, -- 0 or 1
    streak INTEGER NOT NULL DEFAULT 0,
    mode TEXT NOT NULL DEFAULT 'each', -- 'each' or 'turns'
    FOREIGN KEY (owner_id) REFERENCES task_owners(id) ON DELETE CASCADE
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS active_timers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    duration_seconds INTEGER NOT NULL,
    remaining_seconds INTEGER NOT NULL,
    running INTEGER NOT NULL DEFAULT 1,
    started_at TEXT NOT NULL
  );
`);
// Seed default settings if empty
const settingsCount = db.query("SELECT COUNT(*) as count FROM settings").get();
if (settingsCount.count === 0) {
    const defaults = {
        house_name: "The Joseph House",
        default_theme: "light",
        immich_url: "",
        immich_api_key: "",
        immich_album_id: "",
        immich_tag: "",
        dimming_start: "21:00",
        dimming_end: "06:00",
        dimming_enabled: "true",
        bible_verse_api_url: "https://bible-verse-api.local",
        weather_location: "Local",
        weather_lat: "40.7128",
        weather_lon: "-74.0060",
        weather_units: "fahrenheit",
    };
    const insert = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(defaults)) {
        insert.run(k, v);
    }
}
else {
    // Ensure new settings keys exist
    const defaults = {
        immich_album_id: "",
        immich_tag: "",
        dimming_start: "21:00",
        dimming_end: "06:00",
        dimming_enabled: "true",
        weather_location: "Local",
        weather_lat: "40.7128",
        weather_lon: "-74.0060",
        weather_units: "fahrenheit",
    };
    const upsert = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(defaults)) {
        upsert.run(k, v);
    }
}
// Seed default Admin PIN (default: "1111" securely hashed)
const authRow = db.query("SELECT * FROM admin_auth WHERE id = 1").get();
if (!authRow) {
    const salt = crypto.randomBytes(16).toString("hex");
    const pinHash = crypto.createHash("sha256").update("1111" + salt).digest("hex");
    db.prepare("INSERT INTO admin_auth (id, pin_hash, salt) VALUES (1, ?, ?)").run(pinHash, salt);
}
// Seed default Note Slip if empty
const noteCount = db.query("SELECT COUNT(*) as count FROM notes").get();
if (noteCount.count === 0) {
    db.prepare("INSERT INTO notes (title, content, updated_at) VALUES (?, ?, ?)").run("Note Slip", "Don't forget library books & milk on the way home!", new Date().toISOString());
}
// Seed default task owners and tasks if empty
const ownerCount = db.query("SELECT COUNT(*) as count FROM task_owners").get();
if (ownerCount.count === 0) {
    const insertOwner = db.prepare("INSERT INTO task_owners (name, color, avatar) VALUES (?, ?, ?)");
    const insertTask = db.prepare("INSERT INTO tasks (owner_id, title, routine, completed, streak, mode) VALUES (?, ?, ?, ?, ?, ?)");
    const owners = [
        { name: "Sarah", color: "var(--accent-rose)", avatar: "S" },
        { name: "Matt", color: "var(--accent-blue)", avatar: "M" },
        { name: "Liam", color: "var(--accent-green)", avatar: "L" },
        { name: "Jude", color: "var(--accent-amber)", avatar: "J" },
    ];
    for (const o of owners) {
        const res = insertOwner.run(o.name, o.color, o.avatar);
        const ownerId = res.lastInsertRowid;
        // Seed tasks for each routine
        insertTask.run(ownerId, "Morning Devotions & Prayer", "morning", 1, 5, "each");
        insertTask.run(ownerId, "Make Bed & Tidy Room", "morning", 1, 3, "each");
        insertTask.run(ownerId, "Feed Family Pets", "morning", 0, 2, "turns");
        insertTask.run(ownerId, "Empty Dishwasher", "afternoon", 1, 4, "each");
        insertTask.run(ownerId, "Homework / Reading", "evening", 0, 1, "each");
    }
}
