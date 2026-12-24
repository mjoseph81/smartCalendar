import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState, useEffect } from 'react';
import './styles/tokens.css';
import './styles/wall.css';
function getWeatherMeta(code) {
    if (code === 0)
        return { icon: '☀️', label: 'Clear' };
    if (code <= 3)
        return { icon: '⛅', label: 'Partly Cloudy' };
    if (code <= 48)
        return { icon: '🌫️', label: 'Fog' };
    if (code <= 67)
        return { icon: '🌧️', label: 'Rain' };
    if (code <= 77)
        return { icon: '❄️', label: 'Snow' };
    if (code <= 82)
        return { icon: '🌦️', label: 'Showers' };
    if (code >= 95)
        return { icon: '⛈️', label: 'Thunderstorm' };
    return { icon: '🌤️', label: 'Fair' };
}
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
    // Navigation & Modals state
    const [activeView, setActiveView] = useState('home');
    const [calendarView, setCalendarView] = useState('month');
    const [cursorDate, setCursorDate] = useState(new Date());
    const [isAddEventOpen, setIsAddEventOpen] = useState(false);
    const [timerModalOpen, setTimerModalOpen] = useState(false);
    const [weatherModalOpen, setWeatherModalOpen] = useState(false);
    const [weather, setWeather] = useState(null);
    // Timer state
    const [timerSeconds, setTimerSeconds] = useState(300);
    const [timerRunning, setTimerRunning] = useState(false);
    // Live Data states
    const [notes, setNotes] = useState([]);
    const [calendarEvents, setCalendarEvents] = useState([]);
    const [tasksBoard, setTasksBoard] = useState({ owners: [] });
    // Form states
    const [newNoteTitle, setNewNoteTitle] = useState('');
    const [newNoteContent, setNewNoteContent] = useState('');
    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventStart, setNewEventStart] = useState('');
    const [newEventEnd, setNewEventEnd] = useState('');
    const [newEventFeed, setNewEventFeed] = useState('family');
    const [newTaskOwnerId, setNewTaskOwnerId] = useState(1);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskRoutine, setNewTaskRoutine] = useState('morning');
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);
    const fetchNotes = async () => {
        try {
            const res = await fetch('/api/notes');
            if (res.ok)
                setNotes(await res.json());
        }
        catch { }
    };
    const fetchCalendarEvents = async () => {
        try {
            const res = await fetch('/api/calendar/events');
            if (res.ok) {
                const data = await res.json();
                setCalendarEvents(Array.isArray(data) ? data : []);
            }
        }
        catch { }
    };
    const fetchTasksBoard = async () => {
        try {
            const res = await fetch('/api/tasks/board');
            if (res.ok) {
                const data = await res.json();
                setTasksBoard(data);
                if (data.owners && data.owners.length > 0 && !newTaskOwnerId) {
                    setNewTaskOwnerId(data.owners[0].id);
                }
            }
        }
        catch { }
    };
    const fetchWeather = async () => {
        try {
            const res = await fetch('/api/weather');
            if (res.ok)
                setWeather(await res.json());
        }
        catch { }
    };
    useEffect(() => {
        fetchNotes();
        fetchCalendarEvents();
        fetchTasksBoard();
        fetchWeather();
        const calInterval = setInterval(fetchCalendarEvents, 5 * 60 * 1000);
        const wxInterval = setInterval(fetchWeather, 15 * 60 * 1000);
        return () => {
            clearInterval(calInterval);
            clearInterval(wxInterval);
        };
    }, []);
    // Timer interval
    useEffect(() => {
        let interval = null;
        if (timerRunning && timerSeconds > 0) {
            interval = setInterval(() => {
                setTimerSeconds(prev => {
                    if (prev <= 1) {
                        setTimerRunning(false);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (interval)
                clearInterval(interval);
        };
    }, [timerRunning, timerSeconds]);
    const formatTimerDisplay = (totalSecs) => {
        const mins = Math.floor(totalSecs / 60);
        const secs = totalSecs % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };
    const handleStartTimer = (secs) => {
        setTimerSeconds(secs);
        setTimerRunning(true);
    };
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
                const shouldDim = start <= end
                    ? currentTimeStr >= start && currentTimeStr < end
                    : currentTimeStr >= start || currentTimeStr < end;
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
            catch { }
        };
        fetchSettings();
    }, []);
    useEffect(() => {
        const fetchVerse = async () => {
            try {
                const res = await fetch('/api/bible-verse');
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.reference && data.text)
                        setVerse(data);
                }
            }
            catch { }
        };
        fetchVerse();
    }, []);
    useEffect(() => {
        const fetchPhotos = async () => {
            try {
                const res = await fetch('/api/immich/photos');
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.photos && data.photos.length > 0)
                        setPhotos(data.photos);
                }
            }
            catch { }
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
                fetchWeather();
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
    // Calendar helpers
    const isSameDay = (d1, d2) => d1.getFullYear() === d2.getFullYear() &&
        d1.getMonth() === d2.getMonth() &&
        d1.getDate() === d2.getDate();
    const eventsForDay = (d) => calendarEvents
        .filter(ev => isSameDay(new Date(ev.start_time), d))
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
    const formatEvTime = (ev) => ev.all_day ? 'All day' : new Date(ev.start_time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const handleCalendarNav = (dir) => {
        if (dir === 'today') {
            setCursorDate(new Date());
            return;
        }
        const next = new Date(cursorDate);
        if (calendarView === 'month')
            next.setMonth(next.getMonth() + (dir === 'next' ? 1 : -1));
        else if (calendarView === 'week')
            next.setDate(next.getDate() + (dir === 'next' ? 7 : -7));
        else
            next.setDate(next.getDate() + (dir === 'next' ? 1 : -1));
        setCursorDate(next);
    };
    const handleCreateEvent = async (e) => {
        e.preventDefault();
        if (!newEventTitle.trim() || !newEventStart)
            return;
        try {
            const res = await fetch('/api/calendar/events', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newEventTitle,
                    start_time: newEventStart,
                    end_time: newEventEnd || undefined,
                    feed_id: newEventFeed
                })
            });
            if (res.ok) {
                setNewEventTitle('');
                setNewEventStart('');
                setNewEventEnd('');
                setIsAddEventOpen(false);
                fetchCalendarEvents();
            }
        }
        catch { }
    };
    const handleDeleteEvent = async (id) => {
        try {
            const res = await fetch(`/api/calendar/events/${id}`, { method: 'DELETE' });
            if (res.ok)
                fetchCalendarEvents();
        }
        catch { }
    };
    // Notes CRUD
    const handleCreateNote = async (e) => {
        e.preventDefault();
        if (!newNoteTitle.trim())
            return;
        try {
            const res = await fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: newNoteTitle, content: newNoteContent })
            });
            if (res.ok) {
                setNewNoteTitle('');
                setNewNoteContent('');
                fetchNotes();
            }
        }
        catch { }
    };
    const handleDeleteNote = async (id) => {
        try {
            const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
            if (res.ok)
                fetchNotes();
        }
        catch { }
    };
    // Tasks CRUD
    const handleToggleTask = async (taskId, currentCompleted) => {
        try {
            const res = await fetch('/api/tasks/toggle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ taskId, completed: currentCompleted !== 1 })
            });
            if (res.ok)
                fetchTasksBoard();
        }
        catch { }
    };
    const handleCreateTask = async (e) => {
        e.preventDefault();
        if (!newTaskTitle.trim())
            return;
        try {
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    owner_id: newTaskOwnerId,
                    title: newTaskTitle,
                    routine: newTaskRoutine,
                    mode: 'each'
                })
            });
            if (res.ok) {
                setNewTaskTitle('');
                fetchTasksBoard();
            }
        }
        catch { }
    };
    const handleDeleteTask = async (taskId) => {
        try {
            const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
            if (res.ok)
                fetchTasksBoard();
        }
        catch { }
    };
    const todayEvents = eventsForDay(new Date());
    const monthStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
    const gridStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1 - monthStart.getDay());
    const monthCells = Array.from({ length: 42 }, (_, i) => {
        const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        return { date: d, inMonth: d.getMonth() === cursorDate.getMonth() };
    });
    const weekStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - cursorDate.getDay());
    const weekDays = Array.from({ length: 7 }, (_, i) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i));
    const currentPhoto = photos[photoIndex] || {
        url: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80',
        caption: "Family Summer '26",
        date: '2026-06-15'
    };
    const latestNote = notes.length > 0 ? notes[0] : null;
    return (_jsxs("div", { className: "wall-viewport", children: [isDimmed && (_jsxs("div", { onClick: handleWakeUp, style: {
                    position: 'fixed', inset: 0, zIndex: 9999,
                    background: 'rgba(5, 8, 15, 0.92)', backdropFilter: 'blur(8px)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'space-between', padding: '80px 100px',
                    cursor: 'pointer', color: '#fff'
                }, children: [_jsx("div", { style: {
                            position: 'absolute', inset: 0,
                            backgroundImage: `url(${currentPhoto.url})`,
                            backgroundSize: 'cover', backgroundPosition: 'center',
                            opacity: 0.35, zIndex: -1
                        } }), _jsxs("div", { style: { textAlign: 'center' }, children: [_jsxs("div", { style: { fontSize: '20px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', opacity: 0.8, marginBottom: '8px' }, children: [settings.house_name || 'The Joseph House', " \u00B7 Immich Screensaver"] }), _jsx("div", { style: { fontSize: '120px', fontWeight: 800, lineHeight: 1 }, children: clockTime }), _jsx("div", { style: { fontSize: '24px', fontWeight: 600, opacity: 0.9, marginTop: '8px' }, children: clockDate })] }), _jsxs("div", { style: { textAlign: 'center', background: 'rgba(0,0,0,0.4)', padding: '20px 40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.15)' }, children: [_jsx("div", { style: { fontSize: '28px', fontWeight: 700, marginBottom: '6px' }, children: currentPhoto.caption }), _jsx("div", { style: { fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue-soft)', opacity: 0.9 }, children: "Tap anywhere to wake dashboard" })] })] })), adminModalOpen && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.7)', display: 'grid', placeItems: 'center', padding: '20px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '36px', borderRadius: '28px', width: '650px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }, children: [_jsx("h2", { style: { fontSize: '26px', fontWeight: 800 }, children: "Admin Configuration" }), _jsx("button", { type: "button", onClick: () => { setAdminModalOpen(false); setIsAdminAuthenticated(false); }, style: { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), !isAdminAuthenticated ? (_jsxs("form", { onSubmit: handleAdminLogin, style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: [_jsx("p", { style: { color: 'var(--text-secondary)' }, children: "Enter Admin PIN (Default: 1111)" }), _jsx("input", { type: "password", value: adminPin, onChange: e => setAdminPin(e.target.value), placeholder: "PIN", style: { width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', fontSize: '18px' } }), adminError && _jsx("div", { style: { color: 'var(--accent-rose)', fontWeight: 600 }, children: adminError }), _jsx("button", { type: "submit", style: { padding: '14px', borderRadius: '12px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, fontSize: '18px', border: 'none', cursor: 'pointer' }, children: "Unlock Admin Settings" })] })) : (_jsxs("form", { onSubmit: handleSaveSettings, style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "House Name" }), _jsx("input", { type: "text", value: settings.house_name || '', onChange: e => setSettings({ ...settings, house_name: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }, children: [_jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Weather Location" }), _jsx("input", { type: "text", value: settings.weather_location || '', onChange: e => setSettings({ ...settings, weather_location: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Units" }), _jsxs("select", { value: settings.weather_units || 'fahrenheit', onChange: e => setSettings({ ...settings, weather_units: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: [_jsx("option", { value: "fahrenheit", children: "Fahrenheit (\u00B0F)" }), _jsx("option", { value: "celsius", children: "Celsius (\u00B0C)" })] })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Latitude" }), _jsx("input", { type: "text", value: settings.weather_lat || '', onChange: e => setSettings({ ...settings, weather_lat: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] }), _jsxs("div", { children: [_jsx("label", { style: { display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }, children: "Longitude" }), _jsx("input", { type: "text", value: settings.weather_lon || '', onChange: e => setSettings({ ...settings, weather_lon: e.target.value }), style: { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } })] })] }), _jsx("div", { style: { display: 'flex', justifyContent: 'flex-end', gap: '12px' }, children: _jsx("button", { type: "submit", disabled: savingSettings, style: { padding: '12px 24px', borderRadius: '10px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }, children: savingSettings ? 'Saving...' : 'Save Settings' }) })] }))] }) })), timerModalOpen && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.7)', display: 'grid', placeItems: 'center', padding: '20px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '36px', borderRadius: '28px', width: '480px', maxWidth: '100%', textAlign: 'center' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }, children: [_jsx("h2", { style: { fontSize: '24px', fontWeight: 800 }, children: "Kitchen & Chore Timer" }), _jsx("button", { type: "button", onClick: () => setTimerModalOpen(false), style: { background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), _jsx("div", { style: { fontSize: '72px', fontWeight: 800, margin: '20px 0', fontFamily: 'monospace', color: timerSeconds === 0 ? 'var(--accent-rose)' : 'var(--text-primary)' }, children: formatTimerDisplay(timerSeconds) }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }, children: [300, 600, 900, 1800].map(sec => (_jsxs("button", { type: "button", onClick: () => handleStartTimer(sec), style: { padding: '10px', borderRadius: '10px', background: 'var(--bg-card-subtle)', border: '1px solid var(--border-soft)', fontWeight: 700, cursor: 'pointer', color: 'var(--text-primary)' }, children: [sec / 60, "m"] }, sec))) }), _jsxs("div", { style: { display: 'flex', justifyContent: 'center', gap: '12px' }, children: [_jsx("button", { type: "button", onClick: () => setTimerRunning(r => !r), style: { padding: '12px 24px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }, children: timerRunning ? 'Pause' : 'Start' }), _jsx("button", { type: "button", onClick: () => { setTimerRunning(false); setTimerSeconds(300); }, style: { padding: '12px 24px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer' }, children: "Reset" })] })] }) })), weatherModalOpen && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '32px', borderRadius: '28px', width: '90vw', maxWidth: '1040px' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }, children: [_jsxs("div", { children: [_jsxs("h2", { style: { fontSize: '28px', fontWeight: 800 }, children: [weather?.location || settings.weather_location || 'Local', " Weather"] }), _jsxs("div", { style: { fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' }, children: ["Source: ", weather?.source || 'Open-Meteo'] })] }), _jsx("button", { type: "button", onClick: () => setWeatherModalOpen(false), style: { background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), weather ? (_jsxs(_Fragment, { children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px', borderRadius: '20px', background: 'var(--bg-card-subtle)', marginBottom: '24px' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '20px' }, children: [_jsx("span", { style: { fontSize: '64px' }, children: getWeatherMeta(weather.weatherCode).icon }), _jsxs("div", { children: [_jsxs("div", { style: { fontSize: '56px', fontWeight: 800, lineHeight: 1 }, children: [weather.currentTemp, "\u00B0", weather.units === 'celsius' ? 'C' : 'F'] }), _jsx("div", { style: { fontSize: '20px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '6px' }, children: getWeatherMeta(weather.weatherCode).label })] })] }), _jsxs("div", { style: { textAlign: 'right', fontSize: '18px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }, children: [_jsxs("div", { children: ["Feels like: ", _jsxs("strong", { children: [weather.apparentTemp, "\u00B0"] })] }), _jsxs("div", { children: ["Wind: ", _jsxs("strong", { children: [weather.windSpeed, " mph"] })] })] })] }), weather.daily.length > 0 && (_jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }, children: weather.daily.map(day => {
                                        const meta = getWeatherMeta(day.weatherCode);
                                        const d = new Date(`${day.date}T12:00:00`);
                                        return (_jsxs("div", { style: { padding: '18px', borderRadius: '18px', background: 'var(--bg-card-subtle)', textAlign: 'center' }, children: [_jsx("div", { style: { fontWeight: 800, fontSize: '16px', marginBottom: '8px' }, children: d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) }), _jsx("div", { style: { fontSize: '36px', margin: '8px 0' }, children: meta.icon }), _jsx("div", { style: { fontSize: '14px', color: 'var(--text-muted)', marginBottom: '8px' }, children: meta.label }), _jsxs("div", { style: { fontSize: '18px', fontWeight: 800 }, children: [day.tempMax, "\u00B0 ", _jsxs("span", { style: { color: 'var(--text-muted)', fontWeight: 600 }, children: ["/ ", day.tempMin, "\u00B0"] })] })] }, day.date));
                                    }) }))] })) : (_jsx("div", { style: { padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '18px' }, children: "Loading weather data..." }))] }) })), _jsxs("main", { className: "wall-stage", children: [_jsxs("header", { className: "wall-header", children: [_jsx("div", { className: "wall-brand", children: _jsxs("div", { children: [_jsx("div", { className: "wall-brand-title", children: settings.house_name || 'The Joseph House' }), _jsx("div", { className: "wall-brand-sub", children: "2 Google Calendars \u00B7 Immich \u00B7 Open-Meteo" })] }) }), _jsxs("div", { className: "wall-header-center", children: [_jsxs("div", { className: "wall-clock-center", children: [_jsx("div", { className: "wall-clock-time", children: clockTime }), _jsx("div", { className: "wall-clock-date", children: clockDate })] }), _jsxs("button", { type: "button", className: "wall-temp-pill", onClick: () => setWeatherModalOpen(true), title: "Open weather forecast", children: [_jsx("span", { style: { fontSize: '32px' }, children: weather ? getWeatherMeta(weather.weatherCode).icon : '🌤️' }), _jsxs("div", { style: { textAlign: 'left' }, children: [_jsx("div", { style: { fontSize: '32px', fontWeight: 800, lineHeight: 1 }, children: weather ? `${weather.currentTemp}°` : '--°' }), _jsx("div", { style: { fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', marginTop: '3px' }, children: weather ? getWeatherMeta(weather.weatherCode).label : 'Weather' })] })] })] }), _jsxs("div", { className: "wall-header-right", children: [_jsx("button", { type: "button", onClick: () => setTheme(prev => (prev === 'light' ? 'dark' : 'light')), className: "wall-header-pill-btn", children: theme === 'light' ? '🌙 Dark' : '☀️ Light' }), _jsx("button", { type: "button", onClick: () => setAdminModalOpen(true), className: "wall-header-pill-btn", children: "\u2699 Admin" })] })] }), _jsxs("section", { className: "wall-card wall-card-today", onClick: () => setActiveView('calendar'), style: { cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '14px', overflow: 'hidden' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("h2", { style: { fontSize: '28px', fontWeight: 800 }, children: "Today" }), _jsxs("span", { style: { fontSize: '14px', fontWeight: 700, color: 'var(--accent-blue)' }, children: [todayEvents.length, " event", todayEvents.length === 1 ? '' : 's'] })] }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', flex: 1 }, children: todayEvents.length === 0 ? (_jsx("div", { style: { color: 'var(--text-muted)', fontSize: '18px', padding: '16px 0' }, children: "No events scheduled for today. Tap to open full calendar." })) : (todayEvents.map(ev => (_jsxs("div", { style: {
                                        padding: '14px 16px',
                                        borderRadius: '14px',
                                        background: 'var(--bg-card-subtle)',
                                        borderLeft: `5px solid ${ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)'}`
                                    }, children: [_jsxs("div", { style: { fontSize: '13px', color: 'var(--text-muted)', fontWeight: 700 }, children: [formatEvTime(ev), " \u00B7 ", ev.feed_id || 'family'] }), _jsx("div", { style: { fontSize: '19px', fontWeight: 700, marginTop: '2px' }, children: ev.title })] }, ev.id)))) })] }), _jsxs("section", { className: "wall-card wall-card-tasks", onClick: () => setActiveView('tasks'), style: { cursor: 'pointer' }, children: [_jsx("h2", { style: { fontSize: '24px', fontWeight: 800, marginBottom: '12px' }, children: "Family Tasks" }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }, children: tasksBoard.owners.length === 0 ? (_jsx("div", { style: { color: 'var(--text-muted)' }, children: "No tasks yet. Tap to manage tasks." })) : (tasksBoard.owners.map(owner => (_jsxs("div", { style: { padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }, children: [_jsxs("div", { style: { fontSize: '28px', fontWeight: 800, color: owner.color || 'var(--accent-blue)' }, children: [owner.completed, "/", owner.total] }), _jsx("div", { style: { fontWeight: 700, fontSize: '20px', marginTop: '6px' }, children: owner.name })] }, owner.id)))) })] }), _jsxs("div", { className: "wall-note-slip", onClick: () => setActiveView('notes'), style: { cursor: 'pointer' }, children: [_jsx("div", { style: { fontSize: '14px', fontWeight: 700, opacity: 0.7 }, children: "NOTE SLIP" }), _jsx("div", { style: { fontSize: '18px', fontWeight: 600, marginTop: '8px' }, children: latestNote ? latestNote.title : "Don't forget library books & milk on the way home!" })] }), _jsxs("div", { className: "wall-photo-card", onClick: () => setPhotoIndex(prev => (prev + 1) % (photos.length || 1)), title: "Click to cycle next photo", children: [_jsx("div", { style: { width: '100%', height: '270px', background: 'var(--bg-card-subtle)', borderRadius: '12px', overflow: 'hidden', position: 'relative' }, children: _jsx("img", { src: currentPhoto.url, alt: currentPhoto.caption, style: { width: '100%', height: '100%', objectFit: 'cover' } }) }), _jsx("div", { style: { marginTop: '12px', fontSize: '15px', fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, children: currentPhoto.caption })] }), _jsxs("section", { className: "wall-card wall-card-verse", children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("span", { style: { fontSize: '14px', fontWeight: 700, color: 'var(--accent-violet)', textTransform: 'uppercase' }, children: "Bible Verse" }), _jsx("span", { style: { fontSize: '14px', color: 'var(--text-muted)' }, children: verse.reference })] }), _jsxs("blockquote", { style: { fontSize: '22px', fontWeight: 600, lineHeight: 1.35, fontStyle: 'italic' }, children: ["\"", verse.text, "\""] }), _jsxs("div", { style: { fontSize: '14px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, children: [_jsx("span", { children: "Fetched from bible-verse-api" }), verse.source && _jsxs("span", { style: { opacity: 0.8 }, children: ["(", verse.source, ")"] })] })] }), activeView === 'calendar' && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', width: '96vw', maxWidth: '1840px', height: '94vh', borderRadius: '28px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '18px' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '10px' }, children: [_jsx("button", { type: "button", onClick: () => handleCalendarNav('prev'), style: { padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }, children: "\u2039" }), _jsx("button", { type: "button", onClick: () => handleCalendarNav('today'), style: { padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }, children: "Today" }), _jsx("button", { type: "button", onClick: () => handleCalendarNav('next'), style: { padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }, children: "\u203A" }), _jsx("h2", { style: { fontSize: '26px', fontWeight: 800, marginLeft: '10px' }, children: calendarView === 'month'
                                                        ? cursorDate.toLocaleDateString([], { month: 'long', year: 'numeric' })
                                                        : calendarView === 'week'
                                                            ? `${weekDays[0].toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${weekDays[6].toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`
                                                            : cursorDate.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }) })] }), _jsxs("div", { style: { display: 'flex', alignItems: 'center', gap: '10px' }, children: [['day', 'week', 'month'].map(v => (_jsx("button", { type: "button", onClick: () => setCalendarView(v), style: {
                                                        padding: '10px 18px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 700, textTransform: 'capitalize',
                                                        background: calendarView === v ? 'var(--accent-blue)' : 'var(--bg-card-subtle)',
                                                        color: calendarView === v ? '#fff' : 'var(--text-primary)'
                                                    }, children: v }, v))), _jsx("button", { type: "button", onClick: () => setIsAddEventOpen(true), style: { padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }, children: "+ Add Event" }), _jsx("button", { type: "button", onClick: () => setActiveView('home'), style: { background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)', marginLeft: '6px' }, children: "\u2715" })] })] }), calendarView === 'month' && (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: 'auto repeat(6, 1fr)', gap: '8px', flex: 1, minHeight: 0 }, children: [['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (_jsx("div", { style: { textAlign: 'center', fontWeight: 700, fontSize: '14px', color: 'var(--text-muted)' }, children: day }, day))), monthCells.map(({ date, inMonth }, idx) => {
                                            const evs = eventsForDay(date);
                                            const today = isSameDay(date, new Date());
                                            return (_jsxs("div", { onClick: () => { setCursorDate(date); setCalendarView('day'); }, style: {
                                                    padding: '8px', borderRadius: '12px', cursor: 'pointer', overflow: 'hidden',
                                                    background: today ? 'rgba(59,130,246,0.14)' : 'var(--bg-card-subtle)',
                                                    border: today ? '2px solid var(--accent-blue)' : '1px solid var(--border-soft)',
                                                    opacity: inMonth ? 1 : 0.45
                                                }, children: [_jsx("div", { style: { fontWeight: 700, fontSize: '14px', marginBottom: '4px' }, children: date.getDate() }), evs.slice(0, 3).map(ev => (_jsx("div", { style: { fontSize: '12px', fontWeight: 600, padding: '2px 6px', borderRadius: '6px', marginBottom: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', background: ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)', color: '#fff' }, children: ev.title }, ev.id))), evs.length > 3 && _jsxs("div", { style: { fontSize: '11px', color: 'var(--text-muted)' }, children: ["+", evs.length - 3, " more"] })] }, idx));
                                        })] })), calendarView === 'week' && (_jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', flex: 1, minHeight: 0 }, children: weekDays.map((day, idx) => {
                                        const evs = eventsForDay(day);
                                        const today = isSameDay(day, new Date());
                                        return (_jsxs("div", { style: { padding: '12px', borderRadius: '14px', background: today ? 'rgba(59,130,246,0.12)' : 'var(--bg-card-subtle)', border: today ? '2px solid var(--accent-blue)' : '1px solid var(--border-soft)', overflowY: 'auto' }, children: [_jsx("div", { style: { fontWeight: 800, fontSize: '16px', marginBottom: '10px' }, children: day.toLocaleDateString([], { weekday: 'short', day: 'numeric' }) }), evs.map(ev => (_jsxs("div", { style: { padding: '8px', borderRadius: '8px', marginBottom: '8px', background: ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)', color: '#fff' }, children: [_jsx("div", { style: { fontSize: '11px', opacity: 0.9 }, children: formatEvTime(ev) }), _jsx("div", { style: { fontSize: '14px', fontWeight: 700 }, children: ev.title })] }, ev.id)))] }, idx));
                                    }) })), calendarView === 'day' && (_jsx("div", { style: { flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }, children: eventsForDay(cursorDate).length === 0 ? (_jsx("div", { style: { padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '20px' }, children: "No events scheduled for this day." })) : (eventsForDay(cursorDate).map(ev => (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderRadius: '14px', background: 'var(--bg-card-subtle)', borderLeft: `6px solid ${ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)'}` }, children: [_jsxs("div", { children: [_jsxs("div", { style: { fontSize: '14px', color: 'var(--text-muted)', fontWeight: 700 }, children: [formatEvTime(ev), " \u00B7 ", ev.feed_id || 'family'] }), _jsx("div", { style: { fontSize: '20px', fontWeight: 700 }, children: ev.title })] }), _jsx("button", { type: "button", onClick: () => handleDeleteEvent(ev.id), style: { padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--accent-rose)', color: '#fff', fontWeight: 700, cursor: 'pointer' }, children: "Delete" })] }, ev.id)))) }))] }) })), isAddEventOpen && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 9500, background: 'rgba(0,0,0,0.65)', display: 'grid', placeItems: 'center', padding: '20px' }, children: _jsxs("form", { onSubmit: handleCreateEvent, style: { background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '28px', borderRadius: '20px', width: '460px', display: 'flex', flexDirection: 'column', gap: '14px' }, children: [_jsx("h3", { style: { fontSize: '22px', fontWeight: 800 }, children: "Add Event" }), _jsx("input", { type: "text", required: true, placeholder: "Event title", value: newEventTitle, onChange: e => setNewEventTitle(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsx("input", { type: "datetime-local", required: true, value: newEventStart, onChange: e => setNewEventStart(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsx("input", { type: "datetime-local", value: newEventEnd, onChange: e => setNewEventEnd(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsxs("select", { value: newEventFeed, onChange: e => setNewEventFeed(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: [_jsx("option", { value: "family", children: "Family Calendar" }), _jsx("option", { value: "work", children: "Work Calendar" })] }), _jsxs("div", { style: { display: 'flex', justifyContent: 'flex-end', gap: '10px' }, children: [_jsx("button", { type: "button", onClick: () => setIsAddEventOpen(false), style: { padding: '10px 18px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }, children: "Cancel" }), _jsx("button", { type: "submit", style: { padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', cursor: 'pointer', fontWeight: 700 }, children: "Save Event" })] })] }) })), activeView === 'tasks' && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', width: '94vw', maxWidth: '1680px', height: '90vh', borderRadius: '28px', padding: '32px', overflowY: 'auto' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }, children: [_jsx("h2", { style: { fontSize: '26px', fontWeight: 800 }, children: "Family Tasks" }), _jsx("button", { type: "button", onClick: () => setActiveView('home'), style: { background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), _jsxs("form", { onSubmit: handleCreateTask, style: { display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }, children: [_jsx("input", { type: "text", placeholder: "New task title...", value: newTaskTitle, onChange: e => setNewTaskTitle(e.target.value), style: { flex: 1, minWidth: '200px', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsx("select", { value: newTaskOwnerId, onChange: e => setNewTaskOwnerId(Number(e.target.value)), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: tasksBoard.owners.map(o => _jsx("option", { value: o.id, children: o.name }, o.id)) }), _jsxs("select", { value: newTaskRoutine, onChange: e => setNewTaskRoutine(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }, children: [_jsx("option", { value: "morning", children: "Morning" }), _jsx("option", { value: "afternoon", children: "Afternoon" }), _jsx("option", { value: "evening", children: "Evening" })] }), _jsx("button", { type: "submit", style: { padding: '12px 20px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }, children: "Add" })] }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '16px' }, children: tasksBoard.owners.map(owner => (_jsxs("div", { style: { background: 'var(--bg-card-subtle)', padding: '16px', borderRadius: '16px' }, children: [_jsxs("div", { style: { fontWeight: 800, fontSize: '18px', marginBottom: '10px' }, children: [owner.name, " (", owner.completed, "/", owner.total, ")"] }), owner.tasks.map(task => (_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-soft)' }, children: [_jsxs("label", { style: { display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }, children: [_jsx("input", { type: "checkbox", checked: task.completed === 1, onChange: () => handleToggleTask(task.id, task.completed) }), _jsx("span", { style: { textDecoration: task.completed === 1 ? 'line-through' : 'none' }, children: task.title })] }), _jsx("button", { type: "button", onClick: () => handleDeleteTask(task.id), style: { background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontWeight: 700 }, children: "Delete" })] }, task.id)))] }, owner.id))) })] }) })), activeView === 'notes' && (_jsx("div", { style: { position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }, children: _jsxs("div", { style: { background: 'var(--bg-card)', color: 'var(--text-primary)', width: '94vw', maxWidth: '1560px', height: '90vh', borderRadius: '28px', padding: '32px', overflowY: 'auto' }, children: [_jsxs("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }, children: [_jsx("h2", { style: { fontSize: '26px', fontWeight: 800 }, children: "Family Notes" }), _jsx("button", { type: "button", onClick: () => setActiveView('home'), style: { background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }, children: "\u2715" })] }), _jsxs("form", { onSubmit: handleCreateNote, style: { display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }, children: [_jsx("input", { type: "text", placeholder: "Note title", value: newNoteTitle, onChange: e => setNewNoteTitle(e.target.value), style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsx("textarea", { placeholder: "Write a note...", value: newNoteContent, onChange: e => setNewNoteContent(e.target.value), rows: 3, style: { padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' } }), _jsx("button", { type: "submit", style: { alignSelf: 'flex-end', padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }, children: "Add Note" })] }), _jsx("div", { style: { display: 'flex', flexDirection: 'column', gap: '12px' }, children: notes.map(note => (_jsxs("div", { style: { background: 'var(--bg-card-subtle)', padding: '16px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontWeight: 800, fontSize: '18px' }, children: note.title }), _jsx("div", { style: { color: 'var(--text-secondary)', marginTop: '4px' }, children: note.content })] }), _jsx("button", { type: "button", onClick: () => handleDeleteNote(note.id), style: { background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontWeight: 700 }, children: "Delete" })] }, note.id))) })] }) })), _jsxs("nav", { className: "wall-dock", children: [_jsx("button", { className: `wall-dock-btn ${isAddEventOpen ? 'primary' : ''}`, type: "button", onClick: () => setIsAddEventOpen(true), children: "\uFF0B Event" }), _jsx("button", { className: `wall-dock-btn ${timerModalOpen || timerRunning ? 'primary' : ''}`, type: "button", onClick: () => setTimerModalOpen(true), children: timerRunning ? `⏱ ${formatTimerDisplay(timerSeconds)}` : '⏱ Timer' }), _jsx("button", { className: `wall-dock-btn ${weatherModalOpen ? 'primary' : ''}`, type: "button", onClick: () => setWeatherModalOpen(true), children: weather ? `${getWeatherMeta(weather.weatherCode).icon} Weather` : '🌤️ Weather' }), _jsx("button", { className: "wall-dock-btn", type: "button", onClick: () => setIsDimmed(true), children: "\uD83C\uDF19 Screensaver" })] })] })] }));
}
