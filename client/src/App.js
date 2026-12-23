import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import './styles/tokens.css';
import './styles/wall.css';
export default function App() {
    const [theme, setTheme] = useState('light');
    const [verse, setVerse] = useState({
        reference: 'Psalm 118:24',
        text: 'This is the day that the LORD has made; let us rejoice and be glad in it.',
        source: 'Cached Fallback'
    });
    const [clockTime, setClockTime] = useState('');
    const [clockDate, setClockDate] = useState('');
    const [photos, setPhotos] = useState([]);
    const [photoIndex, setPhotoIndex] = useState(0);
    const [isDimmed, setIsDimmed] = useState(false);
    const [manualWake, setManualWake] = useState(false);
    const [settings, setSettings] = useState({
        house_name: 'The Joseph House',
        dimming_start: '21:00',
        dimming_end: '06:00',
        dimming_enabled: 'true',
        immich_url: '',
        immich_album_id: '',
    });
    const [adminModalOpen, setAdminModalOpen] = useState(false);
    const [adminPin, setAdminPin] = useState('');
    const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
    const [adminError, setAdminError] = useState('');
    const [savingSettings, setSavingSettings] = useState(false);
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);
    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            const hours = now.getHours();
            const minutes = now.getMinutes();
            const currentTimeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
            setClockTime(now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
            setClockDate(now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }));
            if (settings.dimming_enabled === 'true' && !manualWake) {
                const start = settings.dimming_start || '21:00';
                const end = settings.dimming_end || '06:00';
                let shouldDim = false;
                if (start <= end) {
                    shouldDim = currentTimeStr >= start && currentTimeStr < end;
                }
                else {
                    shouldDim = currentTimeStr >= start || currentTimeStr < end;
                }
                setIsDimmed(shouldDim);
            }
        };
        updateClock();
        const timer = setInterval(updateClock, 1000);
        return () => clearInterval(timer);
    }, [settings, manualWake]);
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const res = await fetch('/api/settings');
                if (res.ok) {
                    const data = await res.json();
                    setSettings(data);
                    if (data.default_theme === 'dark' || data.default_theme === 'light') {
                        setTheme(data.default_theme);
                    }
                }
            }
            catch (err) { }
        };
        fetchSettings();
    }, []);
    useEffect(() => {
        const fetchVerse = async () => {
            try {
                const res = await fetch('/api/bible-verse');
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.reference && data.text) {
                        setVerse(data);
                    }
                }
            }
            catch (err) { }
        };
        fetchVerse();
    }, []);
    useEffect(() => {
        const fetchPhotos = async () => {
            try {
                const res = await fetch('/api/immich/photos');
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.photos && data.photos.length > 0) {
                        setPhotos(data.photos);
                    }
                }
            }
            catch (err) { }
        };
        fetchPhotos();
    }, []);
    useEffect(() => {
        if (photos.length <= 1)
            return;
        const interval = setInterval(() => {
            setPhotoIndex(prev => (prev + 1) % photos.length);
        }, 15000);
        return () => clearInterval(interval);
    }, [photos.length]);
    const toggleTheme = () => {
        setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
    };
    const handleWakeUp = () => {
        setIsDimmed(false);
        setManualWake(true);
        setTimeout(() => setManualWake(false), 2 * 60 * 60 * 1000);
    };
    const handleAdminLogin = async (e) => {
        e.preventDefault();
        setAdminError('');
        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pin: adminPin })
            });
            if (res.ok) {
                setIsAdminAuthenticated(true);
                setAdminPin('');
            }
            else {
                const err = await res.json();
                setAdminError(err.error || 'Invalid PIN');
            }
        }
        catch {
            setAdminError('Network error');
        }
    };
    const handleSaveSettings = async (e) => {
        e.preventDefault();
        setSavingSettings(true);
        try {
            const res = await fetch('/api/settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            if (res.ok) {
                setAdminModalOpen(false);
                setIsAdminAuthenticated(false);
            }
            else {
                alert('Failed to save settings.');
            }
        }
        catch {
            alert('Error saving settings.');
        }
        finally {
            setSavingSettings(false);
        }
    };
    const currentPhoto = photos[photoIndex] || {
        url: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80',
        caption: "Family Summer '26",
        date: '2026-06-15'
    };
    return (_jsxs("div", { className: "wall-viewport", children: [isDimmed && (_jsxs("div", { onClick: handleWakeUp, style: {
                    position: 'fixed',
                    inset: 0,
                    zIndex: 9999,
                    background: 'rgba(5, 8, 15, 0.92)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '80px 100px',
                    cursor: 'pointer',
                    color: '#fff'
                }, children: [_jsx("div", { style: {
                            position: 'absolute',
                            inset: 0,
                            backgroundImage: `url(${currentPhoto.url})`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            opacity: 0.35,
                            zIndex: -1
                        } }), _jsxs("div", { style: { textAlign: 'center' }, children: [_jsxs("div", { style: { fontSize: '20px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', opacity: 0.8, marginBottom: '8px' }, children: [settings.house_name || 'The Joseph House', " \u00B7 Immich Screensaver"] }), _jsx("div", { style: { fontSize: '120px', fontWeight: 800, lineHeight: 1 }, children: clockTime || '3:16 PM' }), _jsx("div", { style: { fontSize: '24px', fontWeight: 600, opacity: 0.9, marginTop: '8px' }, children: clockDate || 'Wed, Dec 23' })] }), _jsxs("div", { style: { textAlign: 'center', background: 'rgba(0,0,0,0.4)', padding: '20px 40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.15)' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 700, marginBottom: '6px' }, children: currentPhoto.caption }), currentPhoto.date && (_jsx("div", { style: { fontSize: '16px', opacity: 0.7, marginBottom: '14px' }, children: currentPhoto.date })), _jsx("div", { style: { fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue-soft)', opacity: 0.9 }, children: "Tap anywhere to wake dashboard" })] })] })), adminModalOpen && (_jsx("div", { style: {
                    position: 'fixed',
                    inset: 0,
                    zIndex: 10000,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'grid',
                    placeItems: 'center',
                    padding: '20px'
                }, children: _jsxs("div", { style: {
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        padding: '36px',
                        borderRadius: '28px',
                        width: '650px',
                        maxWidth: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }, children: [_jsx("h2", { style: { fontSize: '26px', fontWeight: 800 }, children: "Admin Configuration" }), _jsx("button", { type: "button", onClick: () => { setAdminModalOpen(false); setIsAdminAuthenticated(false); }, style: { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), !isAdminAuthenticated ? (_jsxs("form", { onSubmit: handleAdminLogin, style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: [_jsx("p", { style: { color: 'var(--text-secondary)' }, children: "Enter Admin PIN (Default: 1111)" }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '6px' }, children: "Admin PIN" }), _jsx("input", { type: "password", value: adminPin, onChange: e => setAdminPin(e.target.value), placeholder: "PIN", style: { width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', fontSize: '18px' } })] }), adminError && _jsx("div", { style: { color: 'var(--accent-rose)', fontWeight: 600 }, children: adminError }), _jsx("button", { type: "submit", style: { padding: '14px', borderRadius: '12px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, fontSize: '18px', border: 'none', cursor: 'pointer' }, children: "Unlock Admin Settings" })] })) : (_jsxs("form", { onSubmit: handleSaveSettings, style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "House Name" }), _jsx("input", { type: "text", value: settings.house_name || '', onChange: e => setSettings({ ...settings, house_name: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Default Theme" }), _jsxs("select", { value: settings.default_theme || 'light', onChange: e => setSettings({ ...settings, default_theme: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: [_jsx("option", { value: "light", children: "Light Theme" }), _jsx("option", { value: "dark", children: "Dark Theme" })] })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Dimming Enabled" }), _jsxs("select", { value: settings.dimming_enabled || 'true', onChange: e => setSettings({ ...settings, dimming_enabled: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: [_jsx("option", { value: "true", children: "Enabled" }), _jsx("option", { value: "false", children: "Disabled" })] })] })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Dimming Start Time" }), _jsx("input", { type: "text", value: settings.dimming_start || '21:00', onChange: e => setSettings({ ...settings, dimming_start: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Dimming End Time" }), _jsx("input", { type: "text", value: settings.dimming_end || '06:00', onChange: e => setSettings({ ...settings, dimming_end: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] })] }), _jsx("hr", { style: { border: 'none', borderTop: '1px solid var(--border-soft)', margin: '8px 0' } }), _jsx("h3", { style: { fontSize: '18px', fontWeight: 700 }, children: "Immich Integration" }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Immich Server URL" }), _jsx("input", { type: "text", value: settings.immich_url || '', onChange: e => setSettings({ ...settings, immich_url: e.target.value }), placeholder: "https://immich.local", style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Immich API Key" }), _jsx("input", { type: "password", value: settings.immich_api_key || '', onChange: e => setSettings({ ...settings, immich_api_key: e.target.value }), placeholder: "API Key", style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Immich Album ID" }), _jsx("input", { type: "text", value: settings.immich_album_id || '', onChange: e => setSettings({ ...settings, immich_album_id: e.target.value }), placeholder: "Album UUID", style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Immich Tag" }), _jsx("input", { type: "text", value: settings.immich_tag || '', onChange: e => setSettings({ ...settings, immich_tag: e.target.value }), placeholder: "e.g. family", style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] })] }), _jsx("div", { style: { display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }, children: _jsx("button", { type: "submit", style: { padding: '12px 24px', borderRadius: '10px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }, children: "Save Settings" }) })] }))] }) })), _jsxs("main", { className: "wall-stage", children: [_jsxs("header", { className: "wall-header", children: [_jsxs("div", { className: "wall-brand", children: [_jsx("div", { className: "wall-brand-mark", children: "JH" }), _jsxs("div", { children: [_jsx("div", { className: "wall-brand-title", children: "The Joseph House" }), _jsx("div", { className: "wall-brand-sub", children: "2 Google Calendars \u00B7 Immich \u00B7 Open-Meteo" })] })] }), _jsxs("div", { className: "wall-header-right", children: [_jsx("button", { className: "wall-header-pill-btn", type: "button", children: "Timer" }), _jsxs("div", { className: "wall-weather-chip", children: [_jsx("div", { style: { fontSize: '38px', fontWeight: 800 }, children: "68\u00B0" }), _jsxs("div", { style: { textAlign: 'right' }, children: [_jsx("div", { style: { fontWeight: 700 }, children: "Partly Cloudy" }), _jsx("div", { style: { color: 'var(--text-muted)' }, children: "H 73\u00B0 \u00B7 L 51\u00B0" })] })] }), _jsx("button", { className: "wall-header-pill-btn icon-only", type: "button", onClick: toggleTheme, title: "Toggle Theme", children: theme === 'light' ? '🌙' : '☀️' }), _jsxs("div", { className: "wall-clock-block", children: [_jsx("div", { className: "wall-clock-time", children: clockTime || '3:16 PM' }), _jsx("div", { className: "wall-clock-date", children: clockDate || 'Wed, Dec 23' })] })] })] }), _jsxs("section", { className: "wall-card wall-card-today", children: [_jsx("h2", { style: { fontSize: '28px', fontWeight: 800 }, children: "Today (Extended Calendar)" }), _jsx("p", { style: { color: 'var(--text-secondary)', fontSize: '18px' }, children: "Two-way Google Calendar sync active. Reclaimed former Music card space." }), _jsxs("div", { style: { marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }, children: [_jsxs("div", { style: { padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("strong", { children: "3:45 PM \u2014 Soccer Practice" }), _jsx("span", { style: { background: 'var(--accent-blue)', color: '#fff', padding: '4px 10px', borderRadius: '99px', fontSize: '14px' }, children: "In 29 min" })] }), _jsxs("div", { style: { padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("strong", { children: "5:30 PM \u2014 Piano Lesson" }), _jsx("span", { style: { color: 'var(--text-muted)' }, children: "With Ms. Carter" })] }), _jsxs("div", { style: { padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("strong", { children: "7:00 PM \u2014 Family Advent Reading" }), _jsx("span", { style: { color: 'var(--text-muted)' }, children: "Living Room" })] })] })] }), _jsxs("section", { className: "wall-card wall-card-tasks", children: [_jsx("h2", { style: { fontSize: '28px', fontWeight: 800 }, children: "Tasks (No Rewards/Currency)" }), _jsx("p", { style: { color: 'var(--text-secondary)', fontSize: '18px', marginTop: '4px' }, children: "Chore tracking per owner" }), _jsxs("div", { style: { marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }, children: [_jsxs("div", { style: { padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 800, color: 'var(--accent-rose)' }, children: "4/5" }), _jsx("div", { style: { fontWeight: 700, fontSize: '20px', marginTop: '6px' }, children: "Sarah" })] }), _jsxs("div", { style: { padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 800, color: 'var(--accent-blue)' }, children: "2/3" }), _jsx("div", { style: { fontWeight: 700, fontSize: '20px', marginTop: '6px' }, children: "Matt" })] }), _jsxs("div", { style: { padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 800, color: 'var(--accent-green)' }, children: "4/4" }), _jsx("div", { style: { fontWeight: 700, fontSize: '20px', marginTop: '6px' }, children: "Liam" })] }), _jsxs("div", { style: { padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 800, color: 'var(--accent-amber)' }, children: "2/5" }), _jsx("div", { style: { fontWeight: 700, fontSize: '20px', marginTop: '6px' }, children: "Jude" })] })] })] }), _jsxs("div", { className: "wall-note-slip", children: [_jsx("div", { style: { fontSize: '14px', fontWeight: 700, opacity: 0.7 }, children: "NOTE SLIP" }), _jsx("div", { style: { fontSize: '18px', fontWeight: 600, marginTop: '8px' }, children: "Don't forget library books & milk on the way home!" })] }), _jsxs("div", { className: "wall-photo-card", onClick: () => setPhotoIndex(prev => (prev + 1) % (photos.length || 1)), title: "Click to cycle next photo", children: [_jsx("div", { style: {
                                    width: '100%',
                                    height: '270px',
                                    background: 'var(--bg-card-subtle)',
                                    borderRadius: '12px',
                                    overflow: 'hidden',
                                    position: 'relative'
                                }, children: _jsx("img", { src: currentPhoto.url, alt: currentPhoto.caption, style: { width: '100%', height: '100%', objectFit: 'cover' } }) }), _jsx("div", { style: { marginTop: '12px', fontSize: '15px', fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, children: currentPhoto.caption })] }), _jsxs("section", { className: "wall-card wall-card-verse", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("span", { style: { fontSize: '14px', fontWeight: 700, color: 'var(--accent-violet)', textTransform: 'uppercase' }, children: "Bible Verse" }), _jsx("span", { style: { fontSize: '14px', color: 'var(--text-muted)' }, children: verse.reference })] }), _jsxs("blockquote", { style: { fontSize: '22px', fontWeight: 600, lineHeight: 1.35, fontStyle: 'italic' }, children: ["\"", verse.text, "\""] }), _jsxs("div", { style: { fontSize: '14px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("span", { children: "Fetched from bible-verse-api" }), verse.source && _jsxs("span", { style: { opacity: 0.8 }, children: ["(", verse.source, ")"] })] })] }), _jsxs("nav", { className: "wall-dock", children: [_jsx("button", { className: "wall-dock-btn primary", type: "button", children: "\uD83D\uDCC5 Calendar" }), _jsx("button", { className: "wall-dock-btn", type: "button", children: "\u2611 Tasks" }), _jsx("button", { className: "wall-dock-btn", type: "button", children: "\uD83D\uDCDD Notes" })] })] })] }));
}
