import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { getMyPlaylists, createPlaylist, deletePlaylist, getFavorites, getHistory } from '../../api/social';
import SongCard from '../../components/SongCard/SongCard';

const TABS = ['Playlist', 'Yêu thích', 'Lịch sử nghe'];

export default function Library() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [playlists, setPlaylists] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([getMyPlaylists(), getFavorites(), getHistory()])
      .then(([pl, fav, hist]) => {
        setPlaylists(pl.data.results || pl.data);
        setFavorites(fav.data.results || fav.data);
        setHistory(hist.data.results || hist.data);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await createPlaylist({ name: newName.trim(), is_public: true });
      setPlaylists(p => [res.data, ...p]);
      setNewName('');
    } catch (e) { console.error(e); }
    finally { setCreating(false); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Xóa playlist "${name}"?`)) return;
    await deletePlaylist(id);
    setPlaylists(p => p.filter(x => x.id !== id));
  };

  if (!user) {
    return (
      <div className="page-content">
        <div className="empty-state" style={{ paddingTop: 80 }}>
          <div className="icon">🎵</div>
          <h3>Đăng nhập để xem thư viện</h3>
          <p style={{ marginBottom: 20 }}>Playlist, yêu thích và lịch sử của bạn ở đây</p>
          <button className="btn-primary" onClick={() => navigate('/login')}>Đăng nhập</button>
        </div>
      </div>
    );
  }

  const favSongs = favorites.map(f => f.song);
  const histSongs = history.map(h => h.song);

  return (
    <div className="page-content">
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 20 }}>Thư viện của tôi</h1>

      <div className="library-tabs">
        {TABS.map((t, i) => (
          <button key={i} className={`lib-tab ${tab === i ? 'active' : ''}`} onClick={() => setTab(i)}>
            {t}
          </button>
        ))}
      </div>

      {loading && <div className="spinner" />}

      {/* Playlist tab */}
      {!loading && tab === 0 && (
        <div>
          <form onSubmit={handleCreate} style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Tên playlist mới..."
              style={{
                flex: 1, padding: '10px 16px', background: 'var(--bg-elevated)',
                border: '1px solid var(--border)', borderRadius: 'var(--radius-pill)',
                color: 'var(--text-primary)', fontSize: '0.875rem'
              }}
            />
            <button type="submit" className="btn-primary" disabled={creating || !newName.trim()} style={{ padding: '10px 20px' }}>
              + Tạo mới
            </button>
          </form>

          {playlists.length === 0 ? (
            <div className="empty-state"><div className="icon">📂</div><h3>Chưa có playlist nào</h3></div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
              {playlists.map(pl => (
                <div
                  key={pl.id}
                  style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: 16, cursor: 'pointer', transition: 'background 0.2s' }}
                  onClick={() => navigate(`/playlist/${pl.id}`)}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-elevated)'}
                >
                  <div style={{
                    width: '100%', aspectRatio: '1', background: 'var(--bg-highlight)',
                    borderRadius: 6, marginBottom: 12, overflow: 'hidden',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem'
                  }}>
                    {pl.cover_image
                      ? <img src={pl.cover_image} alt={pl.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : '🎵'
                    }
                  </div>
                  <p style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>{pl.name}</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                    {pl.song_count} bài • {pl.is_public ? '🌐 Công khai' : '🔒 Riêng tư'}
                  </p>
                  <button
                    onClick={e => { e.stopPropagation(); handleDelete(pl.id, pl.name); }}
                    style={{ fontSize: '0.75rem', color: '#e53935' }}
                  >
                    Xóa
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Yêu thích tab */}
      {!loading && tab === 1 && (
        favSongs.length === 0
          ? <div className="empty-state"><div className="icon">❤️</div><h3>Chưa có bài yêu thích nào</h3></div>
          : <div className="songs-grid">
              {favSongs.map((s, i) => <SongCard key={s.id} song={s} songs={favSongs} index={i} />)}
            </div>
      )}

      {/* Lịch sử tab */}
      {!loading && tab === 2 && (
        histSongs.length === 0
          ? <div className="empty-state"><div className="icon">🕐</div><h3>Chưa có lịch sử nghe</h3></div>
          : <div className="songs-grid">
              {histSongs.map((s, i) => <SongCard key={`${s.id}-${i}`} song={s} songs={histSongs} index={i} />)}
            </div>
      )}
    </div>
  );
}
