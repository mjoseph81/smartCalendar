import { db } from "./db";
export function handleGetTasksBoard(req) {
    const owners = db.query("SELECT * FROM task_owners").all();
    const boardOwners = owners.map(owner => {
        const tasks = db.query("SELECT * FROM tasks WHERE owner_id = ?").all(owner.id);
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
export function handleToggleTask(req) {
    return req.json().then(body => {
        const { taskId, completed } = body;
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
export function handleCreateTask(req) {
    return req.json().then(body => {
        const { owner_id, title, routine, mode } = body;
        if (!owner_id || !title) {
            return Response.json({ error: "Missing owner_id or title" }, { status: 400 });
        }
        const res = db.prepare("INSERT INTO tasks (owner_id, title, routine, completed, streak, mode) VALUES (?, ?, ?, 0, 0, ?)").run(owner_id, title, routine || 'morning', mode || 'each');
        return Response.json({ success: true, id: res.lastInsertRowid });
    }).catch(() => {
        return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
    });
}
export function handleDeleteTask(req, taskId) {
    db.prepare("DELETE FROM tasks WHERE id = ?").run(taskId);
    return Response.json({ success: true });
}
