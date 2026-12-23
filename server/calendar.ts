import { db } from "./db";

// Ensure calendar events table exists
db.run(`
  CREATE TABLE IF NOT EXISTS calendar_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    all_day INTEGER DEFAULT 0,
    owner_id TEXT,
    color TEXT,
    recurrence TEXT DEFAULT 'none', -- 'none', 'daily', 'weekly', 'monthly', 'yearly'
    recurrence_end TEXT,
    google_event_id TEXT,
    feed_id TEXT DEFAULT 'family', -- 'family' or 'work'
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export function handleGetCalendarEvents(req: Request): Response {
  const url = new URL(req.url);
  const start = url.searchParams.get("start");
  const end = url.searchParams.get("end");

  let query = "SELECT * FROM calendar_events";
  const params: any[] = [];
  if (start && end) {
    query += " WHERE start_time >= ? AND start_time <= ?";
    params.push(start, end);
  }
  query += " ORDER BY start_time ASC";

  const stmt = db.prepare(query);
  const events = stmt.all(...params);
  return Response.json(events);
}

export function handleCreateCalendarEvent(req: Request): Response {
  try {
    const data = req.json() as any;
    const { title, start_time, end_time, all_day, owner_id, color, recurrence, recurrence_end, feed_id } = data;
    if (!title || !start_time) {
      return Response.json({ error: "Title and start_time are required." }, { status: 400 });
    }

    const stmt = db.prepare(`
      INSERT INTO calendar_events (title, start_time, end_time, all_day, owner_id, color, recurrence, recurrence_end, feed_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      title,
      start_time,
      end_time || null,
      all_day ? 1 : 0,
      owner_id || null,
      color || 'var(--accent-blue)',
      recurrence || 'none',
      recurrence_end || null,
      feed_id || 'family'
    );

    const newEvent = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(result.lastInsertRowid);
    return Response.json(newEvent, { status: 201 });
  } catch (err: any) {
    return Response.json({ error: err.message || "Invalid JSON payload" }, { status: 400 });
  }
}

export function handleUpdateCalendarEvent(req: Request, id: number): Response {
  try {
    const data = req.json() as any;
    const { title, start_time, end_time, all_day, owner_id, color, recurrence, recurrence_end, feed_id } = data;

    const existing = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id);
    if (!existing) {
      return Response.json({ error: "Event not found." }, { status: 404 });
    }

    const stmt = db.prepare(`
      UPDATE calendar_events
      SET title = COALESCE(?, title),
          start_time = COALESCE(?, start_time),
          end_time = COALESCE(?, end_time),
          all_day = COALESCE(?, all_day),
          owner_id = COALESCE(?, owner_id),
          color = COALESCE(?, color),
          recurrence = COALESCE(?, recurrence),
          recurrence_end = COALESCE(?, recurrence_end),
          feed_id = COALESCE(?, feed_id)
      WHERE id = ?
    `);
    stmt.run(
      title,
      start_time,
      end_time,
      all_day !== undefined ? (all_day ? 1 : 0) : null,
      owner_id,
      color,
      recurrence,
      recurrence_end,
      feed_id,
      id
    );

    const updated = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id);
    return Response.json(updated);
  } catch (err: any) {
    return Response.json({ error: err.message || "Invalid JSON payload" }, { status: 400 });
  }
}

export function handleDeleteCalendarEvent(req: Request, id: number): Response {
  const existing = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id);
  if (!existing) {
    return Response.json({ error: "Event not found." }, { status: 404 });
  }
  db.run("DELETE FROM calendar_events WHERE id = ?", [id]);
  return Response.json({ success: true, id });
}
