import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import Sidebar from './components/Sidebar/Sidebar';
import PlayerBar from './components/Player/PlayerBar';
import RightPanel from './components/Player/RightPanel';
import Home from './pages/Home/Home';
import Login from './pages/Login/Login';
import Register from './pages/Register/Register';
import Search from './pages/Search/Search';
import Profile from './pages/Profile/Profile';
import Library from './pages/Library/Library';
import PlaylistDetail from './pages/PlaylistDetail/PlaylistDetail';
import './index.css';

// ── User Dropdown ────────────────────────────────────────────
function UserControls() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user) {
    return (
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn-outline" onClick={() => navigate('/login')}>Đăng nhập</button>
        <button className="btn-primary" onClick={() => navigate('/register')}>Đăng ký</button>
      </div>
    );
  }

  const initial = (user.first_name || user.username || '?')[0].toUpperCase();

  return (
    <div style={{ position: 'relative' }}>
      <button className="user-avatar-btn" onClick={() => setOpen(o => !o)}>
        {user.profile?.avatar_url
          ? <img src={user.profile.avatar_url} alt={user.username} />
          : initial
        }
      </button>
      {open && (
        <>
          {/* Backdrop */}
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99 }}
            onClick={() => setOpen(false)}
          />
          <div style={{
            position: 'absolute', right: 0, top: 'calc(100% + 8px)',
            background: 'var(--bg-elevated)', borderRadius: 8, padding: 8,
            boxShadow: 'var(--shadow-lg)', minWidth: 200, zIndex: 100,
          }}>
            <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
              <p style={{ fontWeight: 700, fontSize: '0.875rem' }}>{user.first_name || user.username}</p>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{user.email}</p>
            </div>
            {[
              { icon: '👤', label: 'Hồ sơ cá nhân', path: '/profile' },
              { icon: '📚', label: 'Thư viện của tôi', path: '/library' },
            ].map(item => (
              <button key={item.path}
                onClick={() => { navigate(item.path); setOpen(false); }}
                style={{
                  display: 'block', width: '100%', textAlign: 'left',
                  padding: '9px 12px', borderRadius: 6, fontSize: '0.875rem',
                  color: 'var(--text-primary)',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                {item.icon} {item.label}
              </button>
            ))}
            <div style={{ height: 1, background: 'var(--border)', margin: '4px 0' }} />
            <button
              onClick={() => { logoutUser(); setOpen(false); navigate('/login'); }}
              style={{
                display: 'block', width: '100%', textAlign: 'left',
                padding: '9px 12px', borderRadius: 6, fontSize: '0.875rem', color: '#e53935',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
              onMouseLeave={e => e.currentTarget.style.background = ''}
            >
              🚪 Đăng xuất
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ── Layout chính (dùng usePlayer nên phải nằm bên trong PlayerProvider) ──
function AppLayout() {
  const { showPanel } = usePlayer();
  const location = useLocation();
  const isAuthPage = ['/login', '/register'].includes(location.pathname);

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    );
  }

  return (
    <div className={`app-layout ${showPanel ? 'panel-open' : ''}`}>
      {/* Sidebar */}
      <Sidebar />

      {/* Main content area */}
      <main className="main-area">
        {/* Topbar */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
          padding: '10px 20px', flexShrink: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0.5) 0%, transparent 100%)',
        }}>
          <UserControls />
        </div>

        {/* Page routes */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/library" element={<Library />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/playlist/:id" element={<PlaylistDetail />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>

      {/* Right Panel */}
      {showPanel && <RightPanel />}

      {/* Player bar */}
      <div className="player-area">
        <PlayerBar />
      </div>
    </div>
  );
}

// ── Root App ─────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PlayerProvider>
          <AppLayout />
        </PlayerProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
