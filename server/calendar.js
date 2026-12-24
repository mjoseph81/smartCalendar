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
export function handleGetCalendarEvents(req) {
    const url = new URL(req.url);
    const start = url.searchParams.get("start");
    const end = url.searchParams.get("end");
    let query = "SELECT * FROM calendar_events";
    const params = [];
    if (start && end) {
        query += " WHERE start_time >= ? AND start_time <= ?";
        params.push(start, end);
    }
    query += " ORDER BY start_time ASC";
    const stmt = db.prepare(query);
    const events = stmt.all(...params);
    return Response.json(events);
}
export async function handleCreateCalendarEvent(req) {
    try {
        const data = await req.json();
        const { title, start_time, end_time, all_day, owner_id, color, recurrence, recurrence_end, feed_id } = data;
        if (!title || !start_time) {
            return Response.json({ error: "Title and start_time are required." }, { status: 400 });
        }
        const stmt = db.prepare(`
      INSERT INTO calendar_events (title, start_time, end_time, all_day, owner_id, color, recurrence, recurrence_end, feed_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
        const result = stmt.run(title, start_time, end_time || null, all_day ? 1 : 0, owner_id || null, color || 'var(--accent-blue)', recurrence || 'none', recurrence_end || null, feed_id || 'family');
        const newEvent = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(result.lastInsertRowid);
        try {
            await pushEventToGoogle('create', newEvent);
        }
        catch (e) {
            // Fail gracefully
        }
        return Response.json(newEvent, { status: 201 });
    }
    catch (err) {
        return Response.json({ error: err.message || "Invalid JSON payload" }, { status: 400 });
    }
}
export async function handleUpdateCalendarEvent(req, id) {
    try {
        const data = await req.json();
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
        stmt.run(title, start_time, end_time, all_day !== undefined ? (all_day ? 1 : 0) : null, owner_id, color, recurrence, recurrence_end, feed_id, id);
        const updated = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id);
        try {
            await pushEventToGoogle('update', updated);
        }
        catch (e) {
            // Fail gracefully
        }
        return Response.json(updated);
    }
    catch (err) {
        return Response.json({ error: err.message || "Invalid JSON payload" }, { status: 400 });
    }
}
export async function handleDeleteCalendarEvent(req, id) {
    const existing = db.prepare("SELECT * FROM calendar_events WHERE id = ?").get(id);
    if (!existing) {
        return Response.json({ error: "Event not found." }, { status: 404 });
    }
    db.run("DELETE FROM calendar_events WHERE id = ?", [id]);
    try {
        await pushEventToGoogle('delete', existing);
    }
    catch (e) {
        // Fail gracefully
    }
    return Response.json({ success: true, id });
}
// Helper to get settings or environment variables
function getConfig(key, envKey) {
    const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key);
    if (row && row.value)
        return row.value;
    return process.env[envKey] || "";
}
async function getGoogleAccessToken(refreshToken, clientId, clientSecret) {
    if (!refreshToken || !clientId || !clientSecret)
        return null;
    try {
        const res = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                grant_type: "refresh_token",
                refresh_token: refreshToken,
                client_id: clientId,
                client_secret: clientSecret,
            }),
        });
        if (!res.ok)
            return null;
        const data = await res.json();
        return data.access_token || null;
    }
    catch {
        return null;
    }
}
export async function syncGoogleCalendars() {
    const clientId = getConfig("google_client_id", "BURROW_CAL_CLIENT_ID") || process.env.GOOGLE_CLIENT_ID || "";
    const clientSecret = getConfig("google_client_secret", "BURROW_CAL_CLIENT_SECRET") || process.env.GOOGLE_CLIENT_SECRET || "";
    const feeds = [
        {
            feedId: "family",
            calendarId: getConfig("gcal_family_id", "BURROW_CAL_FAMILY_CALENDAR_ID") || process.env.GOOGLE_FAMILY_CALENDAR_ID || "",
            refreshToken: getConfig("gcal_family_refresh_token", "BURROW_CAL_FAMILY_REFRESH_TOKEN") || process.env.GOOGLE_FAMILY_REFRESH_TOKEN || "",
        },
        {
            feedId: "work",
            calendarId: getConfig("gcal_work_id", "BURROW_CAL_WORK_CALENDAR_ID") || process.env.GOOGLE_WORK_CALENDAR_ID || "",
            refreshToken: getConfig("gcal_work_refresh_token", "BURROW_CAL_WORK_REFRESH_TOKEN") || process.env.GOOGLE_WORK_REFRESH_TOKEN || "",
        },
    ];
    let syncedCount = 0;
    for (const feed of feeds) {
        if (!feed.calendarId || !feed.refreshToken || !clientId || !clientSecret) {
            continue;
        }
        const accessToken = await getGoogleAccessToken(feed.refreshToken, clientId, clientSecret);
        if (!accessToken)
            continue;
        try {
            const now = new Date();
            const timeMin = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
            const timeMax = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString();
            const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(feed.calendarId)}/events?singleEvents=true&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`;
            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (!res.ok)
                continue;
            const data = await res.json();
            const items = data.items || [];
            db.run("CREATE UNIQUE INDEX IF NOT EXISTS idx_calendar_events_google_event_id ON calendar_events(google_event_id) WHERE google_event_id IS NOT NULL;");
            const transaction = db.transaction((events) => {
                for (const ev of events) {
                    if (!ev.id)
                        continue;
                    const title = ev.summary || "(No Title)";
                    const start = ev.start?.dateTime || ev.start?.date;
                    const end = ev.end?.dateTime || ev.end?.date;
                    const allDay = ev.start?.date ? 1 : 0;
                    if (!start)
                        continue;
                    const existing = db.prepare("SELECT id FROM calendar_events WHERE google_event_id = ?").get(ev.id);
                    if (existing) {
                        db.prepare(`
              UPDATE calendar_events
              SET title = ?, start_time = ?, end_time = ?, all_day = ?, feed_id = ?
              WHERE google_event_id = ?
            `).run(title, start, end || null, allDay, feed.feedId, ev.id);
                    }
                    else {
                        db.prepare(`
              INSERT INTO calendar_events (title, start_time, end_time, all_day, google_event_id, feed_id)
              VALUES (?, ?, ?, ?, ?, ?)
            `).run(title, start, end || null, allDay, ev.id, feed.feedId);
                    }
                }
            });
            transaction(items);
            syncedCount++;
        }
        catch (err) {
            // Fail gracefully per feed
        }
    }
    return { success: true, message: `Synced ${syncedCount} feed(s) successfully.` };
}
async function pushEventToGoogle(action, event) {
    const clientId = getConfig("google_client_id", "BURROW_CAL_CLIENT_ID") || process.env.GOOGLE_CLIENT_ID || "";
    const clientSecret = getConfig("google_client_secret", "BURROW_CAL_CLIENT_SECRET") || process.env.GOOGLE_CLIENT_SECRET || "";
    const feedId = event.feed_id || 'family';
    const calendarIdKey = feedId === 'work' ? 'gcal_work_id' : 'gcal_family_id';
    const calendarEnvKey = feedId === 'work' ? 'BURROW_CAL_WORK_CALENDAR_ID' : 'BURROW_CAL_FAMILY_CALENDAR_ID';
    const refreshTokenKey = feedId === 'work' ? 'gcal_work_refresh_token' : 'gcal_family_refresh_token';
    const refreshEnvKey = feedId === 'work' ? 'BURROW_CAL_WORK_REFRESH_TOKEN' : 'BURROW_CAL_FAMILY_REFRESH_TOKEN';
    const calendarId = getConfig(calendarIdKey, calendarEnvKey);
    const refreshToken = getConfig(refreshTokenKey, refreshEnvKey);
    if (!calendarId || !refreshToken || !clientId || !clientSecret)
        return;
    const accessToken = await getGoogleAccessToken(refreshToken, clientId, clientSecret);
    if (!accessToken)
        return;
    const baseUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
    if (action === 'create') {
        const body = {
            summary: event.title,
            start: event.all_day ? { date: event.start_time.split('T')[0] } : { dateTime: event.start_time },
            end: event.end_time ? (event.all_day ? { date: event.end_time.split('T')[0] } : { dateTime: event.end_time }) : undefined,
        };
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });
        if (res.ok) {
            const data = await res.json();
            if (data.id) {
                db.prepare("UPDATE calendar_events SET google_event_id = ? WHERE id = ?").run(data.id, event.id);
            }
        }
    }
    else if (action === 'update' && event.google_event_id) {
        const body = {
            summary: event.title,
            start: event.all_day ? { date: event.start_time.split('T')[0] } : { dateTime: event.start_time },
            end: event.end_time ? (event.all_day ? { date: event.end_time.split('T')[0] } : { dateTime: event.end_time }) : undefined,
        };
        await fetch(`${baseUrl}/${encodeURIComponent(event.google_event_id)}`, {
            method: 'PATCH',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });
    }
    else if (action === 'delete' && event.google_event_id) {
        await fetch(`${baseUrl}/${encodeURIComponent(event.google_event_id)}`, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });
    }
}
