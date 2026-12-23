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
        } else {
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
      } catch (err) {}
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
      } catch (err) {}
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
      } catch (err) {}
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

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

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
      } else {
        alert('Failed to save settings.');
      }
    } catch {
      alert('Error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const currentPhoto = photos[photoIndex] || {
    url: 'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=1200&q=80',
    caption: "Family Summer '26",
    date: '2026-06-15'
  };

  return (
    <div className="wall-viewport">
      {/* Full-Screen Scheduled Dimming Screensaver (REQ-PHO-02) */}
      {isDimmed && (
        <div 
          onClick={handleWakeUp}
          style={{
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
          }}
        >
          <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url(${currentPhoto.url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.35,
            zIndex: -1
          }} />

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', opacity: 0.8, marginBottom: '8px' }}>
              {settings.house_name || 'The Joseph House'} · Immich Screensaver
            </div>
            <div style={{ fontSize: '120px', fontWeight: 800, lineHeight: 1 }}>
              {clockTime || '3:16 PM'}
            </div>
            <div style={{ fontSize: '24px', fontWeight: 600, opacity: 0.9, marginTop: '8px' }}>
              {clockDate || 'Wed, Dec 23'}
            </div>
          </div>

          <div style={{ textAlign: 'center', background: 'rgba(0,0,0,0.4)', padding: '20px 40px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.15)' }}>
            <div style={{ fontSize: '28px', fontWeight: 700, marginBottom: '6px' }}>
              {currentPhoto.caption}
            </div>
            {currentPhoto.date && (
              <div style={{ fontSize: '16px', opacity: 0.7, marginBottom: '14px' }}>
                {currentPhoto.date}
              </div>
            )}
            <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-blue-soft)', opacity: 0.9 }}>
              Tap anywhere to wake dashboard
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {adminModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          background: 'rgba(0,0,0,0.7)',
          display: 'grid',
          placeItems: 'center',
          padding: '20px'
        }}>
          <div style={{
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            padding: '36px',
            borderRadius: '28px',
            width: '650px',
            maxWidth: '100%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '26px', fontWeight: 800 }}>Admin Configuration</h2>
              <button 
                type="button" 
                onClick={() => { setAdminModalOpen(false); setIsAdminAuthenticated(false); }}
                style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-primary)' }}
              >
                ✕
              </button>
            </div>
            {!isAdminAuthenticated ? (
              <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p style={{ color: 'var(--text-secondary)' }}>Enter Admin PIN (Default: 1111)</p>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '6px' }}>Admin PIN</label>
                  <input 
                    type="password" 
                    value={adminPin} 
                    onChange={e => setAdminPin(e.target.value)} 
                    placeholder="PIN"
                    style={{ width: '100%', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)', fontSize: '18px' }}
                  />
                </div>
                {adminError && <div style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{adminError}</div>}
                <button 
                  type="submit"
                  style={{ padding: '14px', borderRadius: '12px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, fontSize: '18px', border: 'none', cursor: 'pointer' }}
                >
                  Unlock Admin Settings
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>House Name</label>
                  <input 
                    type="text" 
                    value={settings.house_name || ''} 
                    onChange={e => setSettings({...settings, house_name: e.target.value})}
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Default Theme</label>
                    <select 
                      value={settings.default_theme || 'light'}
                      onChange={e => setSettings({...settings, default_theme: e.target.value})}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    >
                      <option value="light">Light Theme</option>
                      <option value="dark">Dark Theme</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Dimming Enabled</label>
                    <select 
                      value={settings.dimming_enabled || 'true'}
                      onChange={e => setSettings({...settings, dimming_enabled: e.target.value})}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    >
                      <option value="true">Enabled</option>
                      <option value="false">Disabled</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Dimming Start Time</label>
                    <input 
                      type="text" 
                      value={settings.dimming_start || '21:00'} 
                      onChange={e => setSettings({...settings, dimming_start: e.target.value})}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Dimming End Time</label>
                    <input 
                      type="text" 
                      value={settings.dimming_end || '06:00'} 
                      onChange={e => setSettings({...settings, dimming_end: e.target.value})}
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border-soft)', margin: '8px 0' }} />
                <h3 style={{ fontSize: '18px', fontWeight: 700 }}>Immich Integration</h3>

                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Immich Server URL</label>
                  <input 
                    type="text" 
                    value={settings.immich_url || ''} 
                    onChange={e => setSettings({...settings, immich_url: e.target.value})}
                    placeholder="https://immich.local"
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Immich API Key</label>
                  <input 
                    type="password" 
                    value={settings.immich_api_key || ''} 
                    onChange={e => setSettings({...settings, immich_api_key: e.target.value})}
                    placeholder="API Key"
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Immich Album ID</label>
                    <input 
                      type="text" 
                      value={settings.immich_album_id || ''} 
                      onChange={e => setSettings({...settings, immich_album_id: e.target.value})}
                      placeholder="Album UUID"
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 700, marginBottom: '4px' }}>Immich Tag</label>
                    <input 
                      type="text" 
                      value={settings.immich_tag || ''} 
                      onChange={e => setSettings({...settings, immich_tag: e.target.value})}
                      placeholder="e.g. family"
                      style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-soft)', background: 'var(--bg-card-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                  <button type="submit" style={{ padding: '12px 24px', borderRadius: '10px', background: 'var(--accent-blue)', color: '#fff', fontWeight: 700, border: 'none', cursor: 'pointer' }}>Save Settings</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <main className="wall-stage">
        {/* Header (44, 26 | 1832 × 104) */}
        <header className="wall-header">
          <div className="wall-brand">
            <div className="wall-brand-mark">JH</div>
            <div>
              <div className="wall-brand-title">The Joseph House</div>
              <div className="wall-brand-sub">2 Google Calendars · Immich · Open-Meteo</div>
            </div>
          </div>
          <div className="wall-header-right">
            <button className="wall-header-pill-btn" type="button">Timer</button>
            <div className="wall-weather-chip">
              <div style={{ fontSize: '38px', fontWeight: 800 }}>68°</div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700 }}>Partly Cloudy</div>
                <div style={{ color: 'var(--text-muted)' }}>H 73° · L 51°</div>
              </div>
            </div>
            <button 
              className="wall-header-pill-btn icon-only" 
              type="button" 
              onClick={toggleTheme}
              title="Toggle Theme"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            <div className="wall-clock-block">
              <div className="wall-clock-time">{clockTime || '3:16 PM'}</div>
              <div className="wall-clock-date">{clockDate || 'Wed, Dec 23'}</div>
            </div>
          </div>
        </header>

        {/* Today / Calendar Card (44, 152 | 700 × 688) */}
        <section className="wall-card wall-card-today">
          <h2 style={{ fontSize: '28px', fontWeight: 800 }}>Today (Extended Calendar)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '18px' }}>
            Two-way Google Calendar sync active. Reclaimed former Music card space.
          </p>
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>3:45 PM — Soccer Practice</strong>
              <span style={{ background: 'var(--accent-blue)', color: '#fff', padding: '4px 10px', borderRadius: '99px', fontSize: '14px' }}>In 29 min</span>
            </div>
            <div style={{ padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>5:30 PM — Piano Lesson</strong>
              <span style={{ color: 'var(--text-muted)' }}>With Ms. Carter</span>
            </div>
            <div style={{ padding: '14px', background: 'var(--bg-card-subtle)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>7:00 PM — Family Advent Reading</strong>
              <span style={{ color: 'var(--text-muted)' }}>Living Room</span>
            </div>
          </div>
        </section>

        {/* Tasks Card (772, 152 | 540 × 688) */}
        <section className="wall-card wall-card-tasks">
          <h2 style={{ fontSize: '28px', fontWeight: 800 }}>Tasks (No Rewards/Currency)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '18px', marginTop: '4px' }}>
            Chore tracking per owner
          </p>
          <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent-rose)' }}>4/5</div>
              <div style={{ fontWeight: 700, fontSize: '20px', marginTop: '6px' }}>Sarah</div>
            </div>
            <div style={{ padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent-blue)' }}>2/3</div>
              <div style={{ fontWeight: 700, fontSize: '20px', marginTop: '6px' }}>Matt</div>
            </div>
            <div style={{ padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent-green)' }}>4/4</div>
              <div style={{ fontWeight: 700, fontSize: '20px', marginTop: '6px' }}>Liam</div>
            </div>
            <div style={{ padding: '16px', background: 'var(--bg-card-subtle)', borderRadius: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--accent-amber)' }}>2/5</div>
              <div style={{ fontWeight: 700, fontSize: '20px', marginTop: '6px' }}>Jude</div>
            </div>
          </div>
        </section>

        {/* Note Slip (1342, 182 | 228 × 270) */}
        <div className="wall-note-slip">
          <div style={{ fontSize: '14px', fontWeight: 700, opacity: 0.7 }}>NOTE SLIP</div>
          <div style={{ fontSize: '18px', fontWeight: 600, marginTop: '8px' }}>
            Don't forget library books & milk on the way home!
          </div>
        </div>

        {/* Photo Card / Immich (1584, 156 | 292 × 376 | REQ-PHO-01) */}
        <div 
          className="wall-photo-card"
          onClick={() => setPhotoIndex(prev => (prev + 1) % (photos.length || 1))}
          title="Click to cycle next photo"
        >
          <div style={{ 
            width: '100%', 
            height: '270px', 
            background: 'var(--bg-card-subtle)', 
            borderRadius: '12px', 
            overflow: 'hidden',
            position: 'relative'
          }}>
            <img 
              src={currentPhoto.url} 
              alt={currentPhoto.caption}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
          <div style={{ marginTop: '12px', fontSize: '15px', fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {currentPhoto.caption}
          </div>
        </div>

        {/* Bible Verse Card (1340, 560 | 536 × 280) */}
        <section className="wall-card wall-card-verse">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--accent-violet)', textTransform: 'uppercase' }}>Bible Verse</span>
            <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>{verse.reference}</span>
          </div>
          <blockquote style={{ fontSize: '22px', fontWeight: 600, lineHeight: 1.35, fontStyle: 'italic' }}>
            "{verse.text}"
          </blockquote>
          <div style={{ fontSize: '14px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Fetched from bible-verse-api</span>
            {verse.source && <span style={{ opacity: 0.8 }}>({verse.source})</span>}
          </div>
        </section>

        {/* Centered 3-Button Dock (44, 868 | 1832 × 172) */}
        <nav className="wall-dock">
          <button className="wall-dock-btn primary" type="button">
            📅 Calendar
          </button>
          <button className="wall-dock-btn" type="button">
            ☑ Tasks
          </button>
          <button className="wall-dock-btn" type="button">
            📝 Notes
          </button>
        </nav>
      </main>
    </div>
  );
}

