import { db } from "./db";
export function handleGetNotes(_req) {
    try {
        const notes = db.query("SELECT * FROM notes ORDER BY updated_at DESC").all();
        return Response.json(notes);
    }
    catch (err) {
        return Response.json({ error: err.message || "Failed to fetch notes" }, { status: 500 });
    }
}
export async function handleCreateNote(req) {
    try {
        const body = await req.json();
        const title = body.title || "Untitled Note";
        const content = body.content || "";
        const updated_at = new Date().toISOString();
        const stmt = db.prepare("INSERT INTO notes (title, content, updated_at) VALUES (?, ?, ?)");
        const result = stmt.run(title, content, updated_at);
        const newNote = db.query("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid);
        return Response.json(newNote, { status: 201 });
    }
    catch (err) {
        return Response.json({ error: err.message || "Failed to create note" }, { status: 500 });
    }
}
export async function handleUpdateNote(req, id) {
    try {
        const body = await req.json();
        const existing = db.query("SELECT * FROM notes WHERE id = ?").get(id);
        if (!existing) {
            return Response.json({ error: "Note not found" }, { status: 404 });
        }
        const title = body.title !== undefined ? body.title : existing.title;
        const content = body.content !== undefined ? body.content : existing.content;
        const updated_at = new Date().toISOString();
        db.prepare("UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ?").run(title, content, updated_at, id);
        const updatedNote = db.query("SELECT * FROM notes WHERE id = ?").get(id);
        return Response.json(updatedNote);
    }
    catch (err) {
        return Response.json({ error: err.message || "Failed to update note" }, { status: 500 });
    }
}
export function handleDeleteNote(_req, id) {
    try {
        const existing = db.query("SELECT * FROM notes WHERE id = ?").get(id);
        if (!existing) {
            return Response.json({ error: "Note not found" }, { status: 404 });
        }
        db.prepare("DELETE FROM notes WHERE id = ?").run(id);
        return Response.json({ success: true });
    }
    catch (err) {
        return Response.json({ error: err.message || "Failed to delete note" }, { status: 500 });
    }
}
