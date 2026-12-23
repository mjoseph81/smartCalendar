import { db } from "./db";

export interface TaskOwner {
  id: number;
  name: string;
  color: string;
  avatar: string;
}

export interface Task {
  id: number;
  owner_id: number;
  title: string;
  routine: string; // morning, afternoon, evening
  completed: number; // 0 or 1
  streak: number;
  mode: string; // each or turns
}

export function handleGetTasksBoard(req: Request) {
  const owners = db.query("SELECT * FROM task_owners").all() as TaskOwner[];
  const boardOwners = owners.map(owner => {
    const tasks = db.query("SELECT * FROM tasks WHERE owner_id = ?").all(owner.id) as Task[];
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed === 1).length;
    return {
      ...owner,
      tasks,
      total,
      completed,
    };
  });

  return Response.json({
    owners: boardOwners,
  });
}

export function handleToggleTask(req: Request) {
  return req.json().then(body => {
    const { taskId, completed } = body as { taskId: number; completed: boolean };
    if (typeof taskId !== 'number') {
      return Response.json({ error: "Missing taskId" }, { status: 400 });
    }

    const val = completed ? 1 : 0;
    db.prepare("UPDATE tasks SET completed = ? WHERE id = ?").run(val, taskId);

    // If completed, optionally increment streak
    if (val === 1) {
      db.prepare("UPDATE tasks SET streak = streak + 1 WHERE id = ?").run(taskId);
    }

    return Response.json({ success: true, taskId, completed: val });
  }).catch(() => {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  });
}

export function handleCreateTask(req: Request) {
  return req.json().then(body => {
    const { owner_id, title, routine, mode } = body as { owner_id: number; title: string; routine?: string; mode?: string };
    if (!owner_id || !title) {
      return Response.json({ error: "Missing owner_id or title" }, { status: 400 });
    }

    const res = db.prepare("INSERT INTO tasks (owner_id, title, routine, completed, streak, mode) VALUES (?, ?, ?, 0, 0, ?)").run(
      owner_id,
      title,
      routine || 'morning',
      mode || 'each'
    );

    return Response.json({ success: true, id: res.lastInsertRowid });
  }).catch(() => {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  });
}

export function handleDeleteTask(req: Request, taskId: number) {
  db.prepare("DELETE FROM tasks WHERE id = ?").run(taskId);
  return Response.json({ success: true });
}
