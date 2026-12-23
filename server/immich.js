import { db } from "./db";
// Fallback high-quality photos when Immich is offline or unconfigured
const FALLBACK_PHOTOS = [
    {
        id: "fallback-1",
        url: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80",
        thumbUrl: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=600&q=80",
        caption: "Family Summer '26",
        date: "2026-06-15"
    },
    {
        id: "fallback-2",
        url: "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1200&q=80",
        thumbUrl: "https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=600&q=80",
        caption: "Mountain Hiking Trip",
        date: "2026-07-22"
    },
    {
        id: "fallback-3",
        url: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=1200&q=80",
        thumbUrl: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=600&q=80",
        caption: "Autumn Lake Sunset",
        date: "2026-10-05"
    },
    {
        id: "fallback-4",
        url: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
        thumbUrl: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80",
        caption: "Cozy Family Evening",
        date: "2026-11-12"
    }
];
export async function handleGetImmichPhotos(_req) {
    const settingsRows = db.query("SELECT key, value FROM settings").all();
    const settings = {};
    for (const row of settingsRows) {
        settings[row.key] = row.value;
    }
    const immichUrl = settings.immich_url?.trim();
    const apiKey = settings.immich_api_key?.trim();
    const albumId = settings.immich_album_id?.trim();
    const tag = settings.immich_tag?.trim();
    if (!immichUrl || !apiKey) {
        return Response.json({
            photos: FALLBACK_PHOTOS,
            source: "Fallback (Immich not configured)",
            configured: false
        });
    }
    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        let endpoint = `${immichUrl.replace(/\/$/, "")}/api/assets?type=IMAGE`;
        if (albumId) {
            endpoint = `${immichUrl.replace(/\/$/, "")}/api/albums/${albumId}`;
        }
        const res = await fetch(endpoint, {
            signal: controller.signal,
            headers: {
                "x-api-key": apiKey,
                Accept: "application/json"
            }
        });
        clearTimeout(timeoutId);
        if (res.ok) {
            const data = await res.json();
            let rawAssets = Array.isArray(data) ? data : (data.assets || data.items || []);
            if (albumId && data.assets) {
                rawAssets = data.assets;
            }
            if (rawAssets.length > 0) {
                const photos = rawAssets.slice(0, 30).map((asset) => {
                    const id = asset.id || asset.assetId;
                    const originalFileName = asset.originalFileName || asset.fileName || "Photo";
                    const fileCreatedAt = asset.fileCreatedAt || asset.localDateTime || new Date().toISOString();
                    const baseUrl = immichUrl.replace(/\/$/, "");
                    return {
                        id,
                        url: `${baseUrl}/api/assets/${id}/thumbnail?size=preview`,
                        thumbUrl: `${baseUrl}/api/assets/${id}/thumbnail?size=thumbnail`,
                        caption: originalFileName.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "),
                        date: fileCreatedAt.split("T")[0]
                    };
                });
                return Response.json({
                    photos,
                    source: "Immich Live",
                    configured: true
                });
            }
        }
    }
    catch (err) {
        // Fallback on error/timeout
    }
    return Response.json({
        photos: FALLBACK_PHOTOS,
        source: "Fallback (Immich unreachable)",
        configured: true
    });
}
