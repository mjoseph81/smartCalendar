import { db } from "./db";
import { validateAdminSession, handleAdminLogin, handleGetSettings, handleUpdateSettings } from "./auth";
import { handleGetBibleVerse } from "./bible";
import { handleGetImmichPhotos } from "./immich";
import { handleGetWeather } from "./weather";
import { handleGetNotes, handleCreateNote, handleUpdateNote, handleDeleteNote } from "./notes";
import { handleGetTasksBoard, handleToggleTask, handleCreateTask, handleDeleteTask, handleCreateTaskOwner, handleUpdateTaskOwner, handleDeleteTaskOwner } from "./tasks";
import { handleGetCalendarEvents, handleCreateCalendarEvent, handleUpdateCalendarEvent, handleDeleteCalendarEvent, syncGoogleCalendars } from "./calendar";

const server = Bun.serve({
  port: 3001,
  async fetch(req) {
    const url = new URL(req.url);
    const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";

    if (url.pathname === "/api/health") {
      return Response.json({ status: "ok", timestamp: new Date().toISOString() });
    }

    if (url.pathname === "/api/admin/login" && req.method === "POST") {
      return handleAdminLogin(req, clientIp);
    }

    if (url.pathname === "/api/bible-verse" && req.method === "GET") {
      return handleGetBibleVerse(req);
    }

    if (url.pathname === "/api/immich/photos" && req.method === "GET") {
      return handleGetImmichPhotos(req);
    }

    if (url.pathname === "/api/weather" && req.method === "GET") {
      return handleGetWeather(req);
    }

    // Notes API endpoints
    if (url.pathname === "/api/notes") {
      if (req.method === "GET") {
        return handleGetNotes(req);
      }
      if (req.method === "POST") {
        return handleCreateNote(req);
      }
    }

    const noteMatch = url.pathname.match(/^\/api\/notes\/(\d+)$/);
    if (noteMatch) {
      const noteId = parseInt(noteMatch[1], 10);
      if (req.method === "PUT") {
        return handleUpdateNote(req, noteId);
      }
      if (req.method === "DELETE") {
        return handleDeleteNote(req, noteId);
      }
    }

    // Calendar API endpoints
    if (url.pathname === "/api/calendar/events") {
      if (req.method === "GET") {
        return handleGetCalendarEvents(req);
      }
      if (req.method === "POST") {
        return await handleCreateCalendarEvent(req);
      }
    }

    if (url.pathname === "/api/calendar/sync" && req.method === "POST") {
      const result = await syncGoogleCalendars();
      return Response.json(result);
    }

    const calMatch = url.pathname.match(/^\/api\/calendar\/events\/(\d+)$/);
    if (calMatch) {
      const eventId = parseInt(calMatch[1], 10);
      if (req.method === "PUT") {
        return await handleUpdateCalendarEvent(req, eventId);
      }
      if (req.method === "DELETE") {
        return handleDeleteCalendarEvent(req, eventId);
      }
    }

    // Tasks API endpoints
    if (url.pathname === "/api/tasks/board") {
      if (req.method === "GET") {
        return handleGetTasksBoard(req);
      }
    }
    if (url.pathname === "/api/tasks/toggle" && req.method === "POST") {
      return handleToggleTask(req);
    }
    if (url.pathname === "/api/tasks" && req.method === "POST") {
      return handleCreateTask(req);
    }
    const taskMatch = url.pathname.match(/^\/api\/tasks\/(\d+)$/);
    if (taskMatch && req.method === "DELETE") {
      return handleDeleteTask(req, parseInt(taskMatch[1], 10));
    }

    if (url.pathname === "/api/tasks/owners" && req.method === "POST") {
      if (!validateAdminSession(req)) {
        return Response.json({ error: "Unauthorized. Admin PIN required." }, { status: 401 });
      }
      return handleCreateTaskOwner(req);
    }

    const ownerMatch = url.pathname.match(/^\/api\/tasks\/owners\/(\d+)$/);
    if (ownerMatch) {
      if (!validateAdminSession(req)) {
        return Response.json({ error: "Unauthorized. Admin PIN required." }, { status: 401 });
      }
      const ownerId = parseInt(ownerMatch[1], 10);
      if (req.method === "PUT") {
        return handleUpdateTaskOwner(req, ownerId);
      }
      if (req.method === "DELETE") {
        return handleDeleteTaskOwner(req, ownerId);
      }
    }

    if (url.pathname === "/api/settings") {
      if (req.method === "GET") {
        return handleGetSettings(req);
      }
      if (req.method === "PUT" || req.method === "POST") {
        if (!validateAdminSession(req)) {
          return Response.json({ error: "Unauthorized. Admin PIN required." }, { status: 401 });
        }
        return handleUpdateSettings(req);
      }
    }

    // Serve static frontend build
    const filePath = url.pathname === "/" ? "./client/dist/index.html" : `./client/dist${url.pathname}`;
    const file = Bun.file(filePath);
    if (await file.exists()) {
      return new Response(file);
    }

    // SPA fallback to index.html
    const indexFile = Bun.file("./client/dist/index.html");
    if (await indexFile.exists()) {
      return new Response(indexFile);
    }

    return new Response("Not Found", { status: 404 });
  },
});

// Run sync on startup (gracefully catching errors) and every 15 minutes
setTimeout(() => {
  syncGoogleCalendars().catch(() => {});
}, 5000);

setInterval(() => {
  syncGoogleCalendars().catch(() => {});
}, 15 * 60 * 1000);

console.log(`Server running at http://localhost:${server.port}`);






