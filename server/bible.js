import { db } from "./db";
// In-memory cache for bible verse when API is unreachable
let cachedVerse = {
    reference: "Psalm 118:24",
    text: "This is the day that the LORD has made; let us rejoice and be glad in it.",
    source: "Cached Fallback"
};
export async function handleGetBibleVerse(req) {
    // Get configured bible-verse-api base URL from settings
    const row = db.query("SELECT value FROM settings WHERE key = 'bible_verse_api_url'").get();
    const baseUrl = row?.value || process.env.BIBLE_VERSE_API_URL || "https://bible-verse-api.local";
    try {
        // Attempt fetch from bible-verse-api service with a timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`${baseUrl.replace(/\/$/, "")}/verse`, {
            signal: controller.signal,
            headers: { Accept: "application/json" }
        });
        clearTimeout(timeoutId);
        if (res.ok) {
            const data = (await res.json());
            if (data && (data.reference || data.verse) && (data.text || data.passage)) {
                cachedVerse = {
                    reference: data.reference || data.verse || "Psalm 118:24",
                    text: data.text || data.passage || cachedVerse.text,
                    source: "Live API"
                };
                return Response.json(cachedVerse);
            }
        }
    }
    catch (err) {
        // Graceful fallback to cached state if container is unreachable or times out
    }
    // Return cached fallback state
    return Response.json({
        ...cachedVerse,
        source: "Cached Fallback (Offline)"
    });
}
