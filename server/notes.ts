import { db } from "./db";

export interface Note {
  id: number;
  title: string;
  content: string;
  updated_at: string;
}

export function handleGetNotes(_req: Request): Response {
  try {
    const notes = db.query("SELECT * FROM notes ORDER BY updated_at DESC").all() as Note[];
    return Response.json(notes);
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to fetch notes" }, { status: 500 });
  }
}

export async function handleCreateNote(req: Request): Promise<Response> {
  try {
    const body = await req.json() as { title?: string; content?: string };
    const title = body.title || "Untitled Note";
    const content = body.content || "";
    const updated_at = new Date().toISOString();

    const stmt = db.prepare("INSERT INTO notes (title, content, updated_at) VALUES (?, ?, ?)");
    const result = stmt.run(title, content, updated_at);
    const newNote = db.query("SELECT * FROM notes WHERE id = ?").get(result.lastInsertRowid) as Note;
    return Response.json(newNote, { status: 201 });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to create note" }, { status: 500 });
  }
}

export async function handleUpdateNote(req: Request, id: number): Promise<Response> {
  try {
    const body = await req.json() as { title?: string; content?: string };
    const existing = db.query("SELECT * FROM notes WHERE id = ?").get(id) as Note | undefined;
    if (!existing) {
      return Response.json({ error: "Note not found" }, { status: 404 });
    }

    const title = body.title !== undefined ? body.title : existing.title;
    const content = body.content !== undefined ? body.content : existing.content;
    const updated_at = new Date().toISOString();

    db.prepare("UPDATE notes SET title = ?, content = ?, updated_at = ? WHERE id = ?").run(
      title,
      content,
      updated_at,
      id
    );

    const updatedNote = db.query("SELECT * FROM notes WHERE id = ?").get(id) as Note;
    return Response.json(updatedNote);
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to update note" }, { status: 500 });
  }
}

export function handleDeleteNote(_req: Request, id: number): Response {
  try {
    const existing = db.query("SELECT * FROM notes WHERE id = ?").get(id);
    if (!existing) {
      return Response.json({ error: "Note not found" }, { status: 404 });
    }

    db.prepare("DELETE FROM notes WHERE id = ?").run(id);
    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json({ error: err.message || "Failed to delete note" }, { status: 500 });
  }
}

