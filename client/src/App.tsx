import React, { useState, useEffect } from 'react';
import './styles/tokens.css';
import './styles/wall.css';

interface BibleVerseData {
  reference: string;
  text: string;
  source?: string;
  error?: string;
}

interface ImmichPhoto {
  id: string;
  url: string;
  thumbUrl: string;
  caption: string;
  date?: string;
}

interface NoteItem {
  id: number;
  title: string;
  content: string;
  updated_at: string;
}

interface CalendarEvent {
  id: number;
  title: string;
  start_time: string;
  end_time?: string;
  all_day?: number;
  owner_id?: string;
  color?: string;
  feed_id?: string;
}

interface TaskItem {
  id: number;
  owner_id: number;
  title: string;
  routine: string;
  completed: number;
  streak: number;
  mode: string;
}

interface TaskOwner {
  id: number;
  name: string;
  color: string;
  avatar: string;
  tasks: TaskItem[];
  total: number;
  completed: number;
}

interface WeatherDay {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
}

interface WeatherData {
  location: string;
  units: 'fahrenheit' | 'celsius';
  currentTemp: number;
  apparentTemp: number;
  windSpeed: number;
  weatherCode: number;
  daily: WeatherDay[];
  source: string;
}

function getWeatherMeta(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: '☀️', label: 'Clear' };
  if (code <= 3) return { icon: '⛅', label: 'Partly Cloudy' };
  if (code <= 48) return { icon: '🌫️', label: 'Fog' };
  if (code <= 67) return { icon: '🌧️', label: 'Rain' };
  if (code <= 77) return { icon: '❄️', label: 'Snow' };
  if (code <= 82) return { icon: '🌦️', label: 'Showers' };
  if (code >= 95) return { icon: '⛈️', label: 'Thunderstorm' };
  return { icon: '🌤️', label: 'Fair' };
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [verse, setVerse] = useState<BibleVerseData>({
    reference: 'Psalm 118:24',
    text: 'This is the day that the LORD has made; let us rejoice and be glad in it.',
    source: 'Cached Fallback'
  });
  const [clockTime, setClockTime] = useState<string>('');
  const [clockDate, setClockDate] = useState<string>('');

  const [photos, setPhotos] = useState<ImmichPhoto[]>([]);
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const [isDimmed, setIsDimmed] = useState<boolean>(false);
  const [manualWake, setManualWake] = useState<boolean>(false);

  const [settings, setSettings] = useState<Record<string, string>>({
    house_name: 'The Joseph House',
    dimming_start: '21:00',
    dimming_end: '06:00',
    dimming_enabled: 'true',
    immich_url: '',
    immich_album_id: '',
  });
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [adminPin, setAdminPin] = useState<string>('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [adminError, setAdminError] = useState<string>('');
  const [savingSettings, setSavingSettings] = useState<boolean>(false);

  // Navigation & Modals state
  const [activeView, setActiveView] = useState<'home' | 'calendar' | 'tasks' | 'notes'>('home');
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('month');
  const [cursorDate, setCursorDate] = useState<Date>(new Date());
  const [isAddEventOpen, setIsAddEventOpen] = useState<boolean>(false);
  const [timerModalOpen, setTimerModalOpen] = useState<boolean>(false);
  const [weatherModalOpen, setWeatherModalOpen] = useState<boolean>(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState<number>(300);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Live Data states
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [tasksBoard, setTasksBoard] = useState<{ owners: TaskOwner[] }>({ owners: [] });

  // Form states
  const [newNoteTitle, setNewNoteTitle] = useState<string>('');
  const [newNoteContent, setNewNoteContent] = useState<string>('');

  const [newEventTitle, setNewEventTitle] = useState<string>('');
  const [newEventStart, setNewEventStart] = useState<string>('');
  const [newEventEnd, setNewEventEnd] = useState<string>('');
  const [newEventFeed, setNewEventFeed] = useState<string>('family');

  const [newTaskOwnerId, setNewTaskOwnerId] = useState<number>(1);
  const [newTaskTitle, setNewTaskTitle] = useState<string>('');
  const [newTaskRoutine, setNewTaskRoutine] = useState<string>('morning');

  const [newOwnerName, setNewOwnerName] = useState<string>('');
  const [newOwnerColor, setNewOwnerColor] = useState<string>('var(--accent-blue)');
  const [ownerEdits, setOwnerEdits] = useState<Record<number, { name: string; color: string }>>({});

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const fetchNotes = async () => {
    try {
      const res = await fetch('/api/notes');
      if (res.ok) setNotes(await res.json());
    } catch {}
  };

  const fetchCalendarEvents = async () => {
    try {
      const res = await fetch('/api/calendar/events');
      if (res.ok) {
        const data = await res.json();
        setCalendarEvents(Array.isArray(data) ? data : []);
      }
    } catch {}
  };

  const fetchTasksBoard = async () => {
    try {
      const res = await fetch('/api/tasks/board');
      if (res.ok) {
        const data = await res.json();
        setTasksBoard(data);
        if (data.owners && data.owners.length > 0) {
          if (!data.owners.some((o: TaskOwner) => o.id === newTaskOwnerId)) {
            setNewTaskOwnerId(data.owners[0].id);
          }
          const nextEdits: Record<number, { name: string; color: string }> = {};
          for (const o of data.owners as TaskOwner[]) {
            nextEdits[o.id] = { name: o.name, color: o.color };
          }
          setOwnerEdits(nextEdits);
        } else {
          setOwnerEdits({});
        }
      }
    } catch {}
  };

  const fetchWeather = async () => {
    try {
      const res = await fetch('/api/weather');
      if (res.ok) setWeather(await res.json());
    } catch {}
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
    let interval: ReturnType<typeof setInterval> | null = null;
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
      if (interval) clearInterval(interval);
    };
  }, [timerRunning, timerSeconds]);

  const formatTimerDisplay = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleStartTimer = (secs: number) => {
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
        const shouldDim =
          start <= end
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
      } catch {}
    };
    fetchSettings();
  }, []);

  useEffect(() => {
    const fetchVerse = async () => {
      try {
        const res = await fetch('/api/bible-verse');
        if (res.ok) {
          const data = await res.json();
          if (data && data.reference && data.text) setVerse(data);
        }
      } catch {}
    };
    fetchVerse();
    const verseInterval = setInterval(fetchVerse, 60 * 1000);
    return () => clearInterval(verseInterval);
  }, []);

  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        const res = await fetch('/api/immich/photos');
        if (res.ok) {
          const data = await res.json();
          if (data && data.photos && data.photos.length > 0) setPhotos(data.photos);
        }
      } catch {}
    };
    fetchPhotos();
  }, []);

  useEffect(() => {
    if (photos.length <= 1) return;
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

  const handleAdminLogin = async (e: React.FormEvent) => {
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
      } else {
        const err = await res.json();
        setAdminError(err.error || 'Invalid PIN');
      }
    } catch {
      setAdminError('Network error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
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
      } else {
        alert('Failed to save settings.');
      }
    } catch {
      alert('Error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // Calendar helpers
  const isSameDay = (d1: Date, d2: Date) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const eventsForDay = (d: Date) =>
    calendarEvents
      .filter(ev => isSameDay(new Date(ev.start_time), d))
      .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  const formatEvTime = (ev: CalendarEvent) =>
    ev.all_day ? 'All day' : new Date(ev.start_time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const handleCalendarNav = (dir: 'prev' | 'today' | 'next') => {
    if (dir === 'today') {
      setCursorDate(new Date());
      return;
    }
    const next = new Date(cursorDate);
    if (calendarView === 'month') next.setMonth(next.getMonth() + (dir === 'next' ? 1 : -1));
    else if (calendarView === 'week') next.setDate(next.getDate() + (dir === 'next' ? 7 : -7));
    else next.setDate(next.getDate() + (dir === 'next' ? 1 : -1));
    setCursorDate(next);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !newEventStart) return;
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
    } catch {}
  };

  const handleDeleteEvent = async (id: number) => {
    try {
      const res = await fetch(`/api/calendar/events/${id}`, { method: 'DELETE' });
      if (res.ok) fetchCalendarEvents();
    } catch {}
  };

  // Notes CRUD
  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim()) return;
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
    } catch {}
  };

  const handleDeleteNote = async (id: number) => {
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      if (res.ok) fetchNotes();
    } catch {}
  };

  // Tasks CRUD
  const handleToggleTask = async (taskId: number, currentCompleted: number) => {
    try {
      const res = await fetch('/api/tasks/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, completed: currentCompleted !== 1 })
      });
      if (res.ok) fetchTasksBoard();
    } catch {}
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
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
    } catch {}
  };

  const handleDeleteTask = async (taskId: number) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (res.ok) fetchTasksBoard();
    } catch {}
  };

  const handleCreateOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOwnerName.trim()) return;
    try {
      const res = await fetch('/api/tasks/owners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newOwnerName.trim(), color: newOwnerColor })
      });
      if (res.ok) {
        setNewOwnerName('');
        fetchTasksBoard();
      }
    } catch {}
  };

  const handleUpdateOwner = async (ownerId: number) => {
    const edit = ownerEdits[ownerId];
    if (!edit || !edit.name.trim()) return;
    try {
      const res = await fetch(`/api/tasks/owners/${ownerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: edit.name.trim(), color: edit.color })
      });
      if (res.ok) fetchTasksBoard();
    } catch {}
  };

  const handleDeleteOwner = async (ownerId: number) => {
    try {
      const res = await fetch(`/api/tasks/owners/${ownerId}`, { method: 'DELETE' });
      if (res.ok) fetchTasksBoard();
    } catch {}
  };

  const todayEvents = eventsForDay(new Date());
  const monthStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1);
  const gridStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), 1 - monthStart.getDay());
  const monthCells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    return { date: d, inMonth: d.getMonth() === cursorDate.getMonth() };
  });
  const weekStart = new Date(cursorDate.getFullYear(), cursorDate.getMonth(), cursorDate.getDate() - cursorDate.getDay());
  const weekDays = Array.from({ length: 7 }, (_, i) =>
    new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i)
  );

  const currentPhoto = photos[photoIndex] || {
    url: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80',
    caption: "Family Summer '26",
    date: '2026-06-15'
  };

  const latestNote = notes.length > 0 ? notes[0] : null;

  return (
    <div className="wall-viewport">
      {/* Full-Screen Scheduled Dimming Screensaver */}
      {isDimmed && (
        <div
          onClick={handleWakeUp}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(5, 8, 15, 0.92)', backdropFilter: 'blur(8px)',
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            justifyContent: 'space-between', padding: '80px 100px',
            cursor: 'pointer', color: '#fff'
          }}
        >
          <div style={{
            position: 'absolute', inset: 0,
            backgroundImage: `url(${currentPhoto.url})`,
            backgroundSize: 'cover', backgroundPosition: 'center',
            opacity: 0.35, zIndex: -1
          }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', opacity: 0.8, marginBottom: '8px' }}>
              {settings.house_name || 'The Joseph House'} · Immich Screensaver
            </div>
            <div style={{ fontSize: '120px', fontWeight: 800, lineHeight: 1 }}>{clockTime}</div>
            <div style={{ fontSize: '24px', fontWeight: 600, opacity: 0.9, marginTop: '8px' }}>{clockDate}</div>
          </div>
          <div style={{ textAlign: 'center', background: 'rgba(0,0,0,0.4)', padding: '20px 40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.15)' }}>
            <div style={{ fontSize: '28px', fontWeight: 700, marginBottom: '6px' }}>{currentPhoto.caption}</div>
            <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue-soft)', opacity: 0.9 }}>
              Tap anywhere to wake dashboard
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {adminModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.7)', display: 'grid', placeItems: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '36px', borderRadius: '28px', width: '650px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '26px', fontWeight: 800 }}>Admin Configuration</h2>
              <button type="button" onClick={() => { setAdminModalOpen(false); setIsAdminAuthenticated(false); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }}>✕</button>
            </div>
            {!isAdminAuthenticated ? (
              <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ color: 'var(--text-secondary)' }}>Enter Admin PIN (Default: 1111)</p>
                <input type="password" value={adminPin} onChange={e => setAdminPin(e.target.value)} placeholder="PIN" style={{ width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', fontSize: '18px' }} />
                {adminError && <div style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{adminError}</div>}
                <button type="submit" style={{ padding: '14px', borderRadius: '12px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, fontSize: '18px', border: 'none', cursor: 'pointer' }}>Unlock Admin Settings</button>
              </form>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>House Name</label>
                    <input type="text" value={settings.house_name || ''} onChange={e => setSettings({ ...settings, house_name: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Weather Location</label>
                      <input type="text" value={settings.weather_location || ''} onChange={e => setSettings({ ...settings, weather_location: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Units</label>
                      <select value={settings.weather_units || 'fahrenheit'} onChange={e => setSettings({ ...settings, weather_units: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}>
                        <option value="fahrenheit">Fahrenheit (°F)</option>
                        <option value="celsius">Celsius (°C)</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Latitude</label>
                      <input type="text" value={settings.weather_lat || ''} onChange={e => setSettings({ ...settings, weather_lat: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Longitude</label>
                      <input type="text" value={settings.weather_lon || ''} onChange={e => setSettings({ ...settings, weather_lon: e.target.value })} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    <button type="submit" disabled={savingSettings} style={{ padding: '12px 24px', borderRadius: '10px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}>
                      {savingSettings ? 'Saving...' : 'Save Settings'}
                    </button>
                  </div>
                </form>

                <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: '20px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '12px' }}>Task Owners</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '14px' }}>
                    {tasksBoard.owners.map(owner => {
                      const edit = ownerEdits[owner.id] || { name: owner.name, color: owner.color };
                      return (
                        <div key={owner.id} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input
                            type="text"
                            value={edit.name}
                            onChange={e => setOwnerEdits({ ...ownerEdits, [owner.id]: { ...edit, name: e.target.value } })}
                            style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                          />
                          <select
                            value={edit.color}
                            onChange={e => setOwnerEdits({ ...ownerEdits, [owner.id]: { ...edit, color: e.target.value } })}
                            style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                          >
                            <option value="var(--accent-blue)">Blue</option>
                            <option value="var(--accent-rose)">Rose</option>
                            <option value="var(--accent-green)">Green</option>
                            <option value="var(--accent-amber)">Amber</option>
                            <option value="var(--accent-violet)">Violet</option>
                          </select>
                          <button type="button" onClick={() => handleUpdateOwner(owner.id)} style={{ padding: '10px 14px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Save</button>
                          <button type="button" onClick={() => handleDeleteOwner(owner.id)} style={{ padding: '10px 14px', borderRadius: '10px', border: 'none', background: 'var(--accent-rose)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Delete</button>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleCreateOwner} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="text"
                      placeholder="New owner name..."
                      value={newOwnerName}
                      onChange={e => setNewOwnerName(e.target.value)}
                      style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    />
                    <select
                      value={newOwnerColor}
                      onChange={e => setNewOwnerColor(e.target.value)}
                      style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    >
                      <option value="var(--accent-blue)">Blue</option>
                      <option value="var(--accent-rose)">Rose</option>
                      <option value="var(--accent-green)">Green</option>
                      <option value="var(--accent-amber)">Amber</option>
                      <option value="var(--accent-violet)">Violet</option>
                    </select>
                    <button type="submit" style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', background: 'var(--accent-green)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ Add</button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Timer Modal */}
      {timerModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.7)', display: 'grid', placeItems: 'center', padding: '20px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '36px', borderRadius: '28px', width: '480px', maxWidth: '100%', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Kitchen & Chore Timer</h2>
              <button type="button" onClick={() => setTimerModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }}>✕</button>
            </div>
            <div style={{ fontSize: '72px', fontWeight: 800, margin: '20px 0', fontFamily: 'monospace', color: timerSeconds === 0 ? 'var(--accent-rose)' : 'var(--text-primary)' }}>
              {formatTimerDisplay(timerSeconds)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', marginBottom: '20px' }}>
              {[300, 600, 900, 1800].map(sec => (
                <button key={sec} type="button" onClick={() => handleStartTimer(sec)} style={{ padding: '10px', borderRadius: '10px', background: 'var(--bg-card-subtle)', border: '1px solid var(--border-soft)', fontWeight: 700, cursor: 'pointer', color: 'var(--text-primary)' }}>
                  {sec / 60}m
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <button type="button" onClick={() => setTimerRunning(r => !r)} style={{ padding: '12px 24px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                {timerRunning ? 'Pause' : 'Start'}
              </button>
              <button type="button" onClick={() => { setTimerRunning(false); setTimerSeconds(300); }} style={{ padding: '12px 24px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-primary)', fontWeight: 700, cursor: 'pointer' }}>
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Weather Modal */}
      {weatherModalOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '32px', borderRadius: '28px', width: '90vw', maxWidth: '1040px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h2 style={{ fontSize: '28px', fontWeight: 800 }}>
                  {weather?.location || settings.weather_location || 'Local'} Weather
                </h2>
                <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Source: {weather?.source || 'Open-Meteo'}
                </div>
              </div>
              <button type="button" onClick={() => setWeatherModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }}>✕</button>
            </div>
            {weather ? (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px', borderRadius: '20px', background: 'var(--bg-card-subtle)', marginBottom: '24px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <span style={{ fontSize: '64px' }}>{getWeatherMeta(weather.weatherCode).icon}</span>
                    <div>
                      <div style={{ fontSize: '56px', fontWeight: 800, lineHeight: 1 }}>
                        {weather.currentTemp}°{weather.units === 'celsius' ? 'C' : 'F'}
                      </div>
                      <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '6px' }}>
                        {getWeatherMeta(weather.weatherCode).label}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '18px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div>Feels like: <strong>{weather.apparentTemp}°</strong></div>
                    <div>Wind: <strong>{weather.windSpeed} mph</strong></div>
                  </div>
                </div>
                {weather.daily.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '14px' }}>
                    {weather.daily.map(day => {
                      const meta = getWeatherMeta(day.weatherCode);
                      const d = new Date(`${day.date}T12:00:00`);
                      return (
                        <div key={day.date} style={{ padding: '18px', borderRadius: '18px', background: 'var(--bg-card-subtle)', textAlign: 'center' }}>
                          <div style={{ fontWeight: 800, fontSize: '16px', marginBottom: '8px' }}>
                            {d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                          </div>
                          <div style={{ fontSize: '36px', margin: '8px 0' }}>{meta.icon}</div>
                          <div style={{ fontSize: '14px', color: 'var(--text-muted)', marginBottom: '8px' }}>{meta.label}</div>
                          <div style={{ fontSize: '18px', fontWeight: 800 }}>
                            {day.tempMax}° <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>/ {day.tempMin}°</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '18px' }}>
                Loading weather data...
              </div>
            )}
          </div>
        </div>
      )}

      <main className="wall-stage">
        {/* Top Bar */}
        <header className="wall-header">
          <div className="wall-brand">
            <div>
              <div className="wall-brand-title">{settings.house_name || 'The Joseph House'}</div>
              <div className="wall-brand-sub">2 Google Calendars · Immich · Open-Meteo</div>
            </div>
          </div>

          <div className="wall-header-center">
            <div className="wall-clock-center">
              <div className="wall-clock-time">{clockTime}</div>
              <div className="wall-clock-date">{clockDate}</div>
            </div>
            <button
              type="button"
              className="wall-temp-pill"
              onClick={() => setWeatherModalOpen(true)}
              title="Open weather forecast"
            >
              <span style={{ fontSize: '32px' }}>{weather ? getWeatherMeta(weather.weatherCode).icon : '🌤️'}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '32px', fontWeight: 800, lineHeight: 1 }}>
                  {weather ? `${weather.currentTemp}°` : '--°'}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', marginTop: '3px' }}>
                  {weather ? getWeatherMeta(weather.weatherCode).label : 'Weather'}
                </div>
              </div>
            </button>
          </div>

          <div className="wall-header-right">
            <button type="button" onClick={() => setTheme(prev => (prev === 'light' ? 'dark' : 'light'))} className="wall-header-pill-btn">
              {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
            </button>
            <button type="button" onClick={() => setAdminModalOpen(true)} className="wall-header-pill-btn">
              ⚙ Admin
            </button>
          </div>
        </header>

        {/* Today / Calendar Card */}
        <section className="wall-card wall-card-today" onClick={() => setActiveView('calendar')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '14px', overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '28px', fontWeight: 800 }}>Today</h2>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-blue)' }}>
              {todayEvents.length} event{todayEvents.length === 1 ? '' : 's'}
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', flex: 1 }}>
            {todayEvents.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '18px', padding: '16px 0' }}>
                No events scheduled for today. Tap to open full calendar.
              </div>
            ) : (
              todayEvents.map(ev => (
                <div
                  key={ev.id}
                  style={{
                    padding: '14px 16px',
                    borderRadius: '14px',
                    background: 'var(--bg-card-subtle)',
                    borderLeft: `5px solid ${ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)'}`
                  }}
                >
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 700 }}>
                    {formatEvTime(ev)} · {ev.feed_id || 'family'}
                  </div>
                  <div style={{ fontSize: '19px', fontWeight: 700, marginTop: '2px' }}>{ev.title}</div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Tasks Summary Card */}
        <section className="wall-card wall-card-tasks" onClick={() => setActiveView('tasks')} style={{ cursor: 'pointer' }}>
          <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '12px' }}>Family Tasks</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, overflowY: 'auto', minHeight: 0 }}>
            {tasksBoard.owners.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No tasks yet. Tap to manage tasks.</div>
            ) : (
              tasksBoard.owners.map(owner => (
                <div
                  key={owner.id}
                  style={{
                    padding: '12px 14px',
                    background: 'var(--bg-card-subtle)',
                    borderRadius: '14px',
                    borderLeft: `4px solid ${owner.color || 'var(--accent-blue)'}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <div style={{ fontWeight: 800, fontSize: '18px' }}>{owner.name}</div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: owner.color || 'var(--accent-blue)' }}>
                      {owner.completed}/{owner.total}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {owner.tasks.slice(0, 3).map(task => (
                      <div
                        key={task.id}
                        style={{
                          fontSize: '14px',
                          fontWeight: 500,
                          color: task.completed === 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                          textDecoration: task.completed === 1 ? 'line-through' : 'none',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {task.completed === 1 ? '✓ ' : '○ '}{task.title}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Note Slip */}
        <div className="wall-note-slip" onClick={() => setActiveView('notes')} style={{ cursor: 'pointer' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, opacity: 0.7 }}>NOTE SLIP</div>
          <div style={{ fontSize: '18px', fontWeight: 600, marginTop: '8px' }}>
            {latestNote ? latestNote.title : "Don't forget library books & milk on the way home!"}
          </div>
        </div>

        {/* Photo Card / Immich */}
        <div
          className="wall-photo-card"
          onClick={() => setPhotoIndex(prev => (prev + 1) % (photos.length || 1))}
          title="Click to cycle next photo"
        >
          <div style={{ width: '100%', height: '270px', background: 'var(--bg-card-subtle)', borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
            <img src={currentPhoto.url} alt={currentPhoto.caption} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ marginTop: '12px', fontSize: '15px', fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {currentPhoto.caption}
          </div>
        </div>

        {/* Bible Verse Card */}
        <section className="wall-card wall-card-verse">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-violet)', textTransform: 'uppercase' }}>Bible Verse</span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>{verse.reference}</span>
          </div>
          <blockquote style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: '22px', fontWeight: 600, lineHeight: 1.35, fontStyle: 'italic' }}>
            "{verse.text}"
          </blockquote>
        </section>

        {/* Centered Action Dock */}
        <nav className="wall-dock">
          <button className={`wall-dock-btn ${isAddEventOpen ? 'primary' : ''}`} type="button" onClick={() => setIsAddEventOpen(true)}>
            ＋ Event
          </button>
          <button className={`wall-dock-btn ${timerModalOpen || timerRunning ? 'primary' : ''}`} type="button" onClick={() => setTimerModalOpen(true)}>
            {timerRunning ? `⏱ ${formatTimerDisplay(timerSeconds)}` : '⏱ Timer'}
          </button>
          <button className={`wall-dock-btn ${weatherModalOpen ? 'primary' : ''}`} type="button" onClick={() => setWeatherModalOpen(true)}>
            {weather ? `${getWeatherMeta(weather.weatherCode).icon} Weather` : '🌤️ Weather'}
          </button>
          <button className="wall-dock-btn" type="button" onClick={() => setIsDimmed(true)}>
            🌙 Screensaver
          </button>
        </nav>
      </main>

      {/* Full Day / Week / Month Calendar Modal (outside scaled wall-stage) */}
      {activeView === 'calendar' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', width: '97vw', height: '95vh', borderRadius: '28px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button type="button" onClick={() => handleCalendarNav('prev')} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }}>‹</button>
                <button type="button" onClick={() => handleCalendarNav('today')} style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }}>Today</button>
                <button type="button" onClick={() => handleCalendarNav('next')} style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }}>›</button>
                <h2 style={{ fontSize: '26px', fontWeight: 800, marginLeft: '10px' }}>
                  {calendarView === 'month'
                    ? cursorDate.toLocaleDateString([], { month: 'long', year: 'numeric' })
                    : calendarView === 'week'
                    ? `${weekDays[0].toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${weekDays[6].toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`
                    : cursorDate.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {(['day', 'week', 'month'] as const).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCalendarView(v)}
                    style={{
                      padding: '10px 18px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 700, textTransform: 'capitalize',
                      background: calendarView === v ? 'var(--accent-blue)' : 'var(--bg-card-subtle)',
                      color: calendarView === v ? '#fff' : 'var(--text-primary)'
                    }}
                  >
                    {v}
                  </button>
                ))}
                <button type="button" onClick={() => setIsAddEventOpen(true)} style={{ padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ Add Event</button>
                <button type="button" onClick={() => setActiveView('home')} style={{ background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)', marginLeft: '6px' }}>✕</button>
              </div>
            </div>

            {calendarView === 'month' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: 'auto repeat(6, 1fr)', gap: '8px', flex: 1, minHeight: 0 }}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} style={{ textAlign: 'center', fontWeight: 700, fontSize: '14px', color: 'var(--text-muted)' }}>{day}</div>
                ))}
                {monthCells.map(({ date, inMonth }, idx) => {
                  const evs = eventsForDay(date);
                  const today = isSameDay(date, new Date());
                  return (
                    <div
                      key={idx}
                      onClick={() => { setCursorDate(date); setCalendarView('day'); }}
                      style={{
                        padding: '8px', borderRadius: '12px', cursor: 'pointer', overflow: 'hidden',
                        background: today ? 'rgba(59,130,246,0.14)' : 'var(--bg-card-subtle)',
                        border: today ? '2px solid var(--accent-blue)' : '1px solid var(--border-soft)',
                        opacity: inMonth ? 1 : 0.45
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px' }}>{date.getDate()}</div>
                      {evs.slice(0, 3).map(ev => (
                        <div key={ev.id} style={{ fontSize: '12px', fontWeight: 600, padding: '2px 6px', borderRadius: '6px', marginBottom: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', background: ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)', color: '#fff' }}>
                          {ev.title}
                        </div>
                      ))}
                      {evs.length > 3 && <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>+{evs.length - 3} more</div>}
                    </div>
                  );
                })}
              </div>
            )}

            {calendarView === 'week' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', flex: 1, minHeight: 0 }}>
                {weekDays.map((day, idx) => {
                  const evs = eventsForDay(day);
                  const today = isSameDay(day, new Date());
                  return (
                    <div key={idx} style={{ padding: '12px', borderRadius: '14px', background: today ? 'rgba(59,130,246,0.12)' : 'var(--bg-card-subtle)', border: today ? '2px solid var(--accent-blue)' : '1px solid var(--border-soft)', overflowY: 'auto' }}>
                      <div style={{ fontWeight: 800, fontSize: '16px', marginBottom: '10px' }}>{day.toLocaleDateString([], { weekday: 'short', day: 'numeric' })}</div>
                      {evs.map(ev => (
                        <div key={ev.id} style={{ padding: '8px', borderRadius: '8px', marginBottom: '8px', background: ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)', color: '#fff' }}>
                          <div style={{ fontSize: '11px', opacity: 0.9 }}>{formatEvTime(ev)}</div>
                          <div style={{ fontSize: '14px', fontWeight: 700 }}>{ev.title}</div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}

            {calendarView === 'day' && (
              <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {eventsForDay(cursorDate).length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '20px' }}>No events scheduled for this day.</div>
                ) : (
                  eventsForDay(cursorDate).map(ev => (
                    <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 20px', borderRadius: '14px', background: 'var(--bg-card-subtle)', borderLeft: `6px solid ${ev.feed_id === 'work' ? 'var(--accent-violet)' : 'var(--accent-blue)'}` }}>
                      <div>
                        <div style={{ fontSize: '14px', color: 'var(--text-muted)', fontWeight: 700 }}>{formatEvTime(ev)} · {ev.feed_id || 'family'}</div>
                        <div style={{ fontSize: '20px', fontWeight: 700 }}>{ev.title}</div>
                      </div>
                      <button type="button" onClick={() => handleDeleteEvent(ev.id)} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: 'var(--accent-rose)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Delete</button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Event Sub-Modal */}
      {isAddEventOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9500, background: 'rgba(0,0,0,0.65)', display: 'grid', placeItems: 'center', padding: '20px' }}>
          <form onSubmit={handleCreateEvent} style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', padding: '28px', borderRadius: '20px', width: '460px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '22px', fontWeight: 800 }}>Add Event</h3>
            <input type="text" required placeholder="Event title" value={newEventTitle} onChange={e => setNewEventTitle(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
            <input type="datetime-local" required value={newEventStart} onChange={e => setNewEventStart(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
            <input type="datetime-local" value={newEventEnd} onChange={e => setNewEventEnd(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
            <select value={newEventFeed} onChange={e => setNewEventFeed(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}>
              <option value="family">Family Calendar</option>
              <option value="work">Work Calendar</option>
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setIsAddEventOpen(false)} style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'transparent', color: 'var(--text-primary)', cursor: 'pointer', fontWeight: 700 }}>Cancel</button>
              <button type="submit" style={{ padding: '10px 18px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', cursor: 'pointer', fontWeight: 700 }}>Save Event</button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks Modal */}
      {activeView === 'tasks' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', width: '94vw', height: '92vh', borderRadius: '28px', padding: '32px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '26px', fontWeight: 800 }}>Family Tasks</h2>
              <button type="button" onClick={() => setActiveView('home')} style={{ background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }}>✕</button>
            </div>
            <form onSubmit={handleCreateTask} style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
              <input type="text" placeholder="New task title..." value={newTaskTitle} onChange={e => setNewTaskTitle(e.target.value)} style={{ flex: 1, minWidth: '200px', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
              <select value={newTaskOwnerId} onChange={e => setNewTaskOwnerId(Number(e.target.value))} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}>
                {tasksBoard.owners.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
              </select>
              <select value={newTaskRoutine} onChange={e => setNewTaskRoutine(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
              <button type="submit" style={{ padding: '12px 20px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Add</button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {tasksBoard.owners.map(owner => (
                <div key={owner.id} style={{ background: 'var(--bg-card-subtle)', padding: '16px', borderRadius: '16px' }}>
                  <div style={{ fontWeight: 800, fontSize: '18px', marginBottom: '10px' }}>{owner.name} ({owner.completed}/{owner.total})</div>
                  {owner.tasks.map(task => (
                    <div key={task.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-soft)' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                        <input type="checkbox" checked={task.completed === 1} onChange={() => handleToggleTask(task.id, task.completed)} />
                        <span style={{ textDecoration: task.completed === 1 ? 'line-through' : 'none' }}>{task.title}</span>
                      </label>
                      <button type="button" onClick={() => handleDeleteTask(task.id)} style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontWeight: 700 }}>Delete</button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Notes Modal */}
      {activeView === 'notes' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9000, background: 'rgba(0,0,0,0.72)', display: 'grid', placeItems: 'center', padding: '16px' }}>
          <div style={{ background: 'var(--bg-card)', color: 'var(--text-primary)', width: '94vw', height: '92vh', borderRadius: '28px', padding: '32px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '26px', fontWeight: 800 }}>Family Notes</h2>
              <button type="button" onClick={() => setActiveView('home')} style={{ background: 'none', border: 'none', fontSize: '26px', cursor: 'pointer', color: 'var(--text-primary)' }}>✕</button>
            </div>
            <form onSubmit={handleCreateNote} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
              <input type="text" placeholder="Note title" value={newNoteTitle} onChange={e => setNewNoteTitle(e.target.value)} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
              <textarea placeholder="Write a note..." value={newNoteContent} onChange={e => setNewNoteContent(e.target.value)} rows={3} style={{ padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }} />
              <button type="submit" style={{ alignSelf: 'flex-end', padding: '10px 20px', borderRadius: '10px', border: 'none', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Add Note</button>
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {notes.map(note => (
                <div key={note.id} style={{ background: 'var(--bg-card-subtle)', padding: '16px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '18px' }}>{note.title}</div>
                    <div style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>{note.content}</div>
                  </div>
                  <button type="button" onClick={() => handleDeleteNote(note.id)} style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontWeight: 700 }}>Delete</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
