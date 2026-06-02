import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { usePlayer } from '../../context/PlayerContext';
import { getMyPlaylists, createPlaylist } from '../../api/social';
import { useEffect, useState } from 'react';

const HomeIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
  </svg>
);
const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
  </svg>
);
const LibraryIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z"/>
  </svg>
);
const ProfileIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
);
const AddIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
  </svg>
);
const MusicIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
  </svg>
);

export default function Sidebar() {
  const { user } = useAuth();
  const { currentSong } = usePlayer();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState([]);

  useEffect(() => {
    if (user) {
      getMyPlaylists().then(r => setPlaylists(r.data.results || r.data)).catch(() => {});
    }
  }, [user]);

  const handleCreatePlaylist = async () => {
    try {
      const name = `Playlist #${playlists.length + 1}`;
      const res = await createPlaylist({ name, is_public: false });
      setPlaylists(p => [res.data, ...p]);
      navigate(`/library`);
    } catch (e) { console.error(e); }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--accent)' }}>
          <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
        </svg>
        <span>Melodify</span>
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`} end>
          <HomeIcon /><span>Trang chủ</span>
        </NavLink>
        <NavLink to="/search" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          <SearchIcon /><span>Tìm kiếm</span>
        </NavLink>
        <NavLink to="/library" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
          <LibraryIcon /><span>Thư viện</span>
        </NavLink>
        {user && (
          <NavLink to="/profile" className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <ProfileIcon /><span>Hồ sơ</span>
          </NavLink>
        )}
      </nav>

      <div className="sidebar-library">
        <div className="library-header">
          <h3>Thư viện</h3>
          {user && (
            <button className="btn-icon" onClick={handleCreatePlaylist} title="Tạo playlist mới">
              <AddIcon />
            </button>
          )}
        </div>

        {user ? (
          playlists.length > 0 ? (
            playlists.slice(0, 12).map(pl => (
              <NavLink
                key={pl.id}
                to={`/playlist/${pl.id}`}
                className={({ isActive }) => `playlist-item${isActive ? ' active' : ''}`}
              >
                <div className="playlist-thumb">
                  {pl.cover_image
                    ? <img src={pl.cover_image} alt={pl.name} style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:'4px' }} />
                    : <MusicIcon />
                  }
                </div>
                <div className="playlist-info">
                  <p>{pl.name}</p>
                  <span>Playlist • {pl.song_count} bài</span>
                </div>
              </NavLink>
            ))
          ) : (
            <div style={{ padding: '12px 8px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Chưa có playlist nào
            </div>
          )
        ) : (
          <div style={{ padding: '16px 8px' }}>
            <p style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 8 }}>Tạo playlist đầu tiên</p>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
              Đăng nhập để tạo và lưu playlist của bạn
            </p>
            <button className="btn-outline" style={{ fontSize: '0.8rem', padding: '6px 14px' }}
              onClick={() => navigate('/login')}>
              Đăng nhập
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
