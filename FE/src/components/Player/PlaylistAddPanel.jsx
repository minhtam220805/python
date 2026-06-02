import { useEffect, useState } from 'react';
import { getMyPlaylists, addSongToPlaylist, removeSongFromPlaylist, toggleFavorite, getFavorites } from '../../api/social';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
);
const AddIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
);
const HeartIcon = ({ filled }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>
);

export default function PlaylistAddPanel({ song }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState([]);
  const [inPlaylists, setInPlaylists] = useState(new Set());
  const [isFav, setIsFav] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !song) return;
    Promise.all([getMyPlaylists(), getFavorites()])
      .then(([plRes, favRes]) => {
        const pls = plRes.data.results || plRes.data;
        setPlaylists(pls);
        // Check which playlists contain this song — via detail later
        const favs = favRes.data.results || favRes.data;
        setIsFav(favs.some(f => f.song.id === song.id));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, song?.id]);

  const handleTogglePlaylist = async (pl) => {
    const has = inPlaylists.has(pl.id);
    try {
      if (has) {
        await removeSongFromPlaylist(pl.id, song.id);
        setInPlaylists(s => { const n = new Set(s); n.delete(pl.id); return n; });
      } else {
        await addSongToPlaylist(pl.id, song.id);
        setInPlaylists(s => new Set([...s, pl.id]));
      }
    } catch (e) { console.error(e); }
  };

  const handleFav = async () => {
    try {
      await toggleFavorite(song.id);
      setIsFav(f => !f);
    } catch (e) { console.error(e); }
  };

  if (!user) {
    return (
      <div className="empty-state">
        <div className="icon">🔒</div>
        <h3>Đăng nhập để lưu nhạc</h3>
        <p style={{ marginBottom: 16 }}>Thêm bài hát vào playlist và yêu thích</p>
        <button className="btn-primary" onClick={() => navigate('/login')}>Đăng nhập</button>
      </div>
    );
  }

  if (loading) return <div className="spinner" />;

  return (
    <div>
      {/* Yêu thích */}
      <div
        className="playlist-panel-item"
        onClick={handleFav}
        style={{ marginBottom: 8 }}
      >
        <div className="playlist-panel-thumb" style={{ color: isFav ? '#e91e63' : 'var(--text-muted)', background: isFav ? 'rgba(233,30,99,0.1)' : undefined }}>
          <HeartIcon filled={isFav} />
        </div>
        <div className="playlist-panel-info">
          <p style={{ color: isFav ? '#e91e63' : undefined }}>
            {isFav ? 'Đã thêm vào Yêu thích' : 'Thêm vào Yêu thích'}
          </p>
          <span>Danh sách yêu thích</span>
        </div>
        {isFav && <CheckIcon style={{ color: '#e91e63' }} />}
      </div>

      <div className="divider" />

      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700 }}>
        Playlist của bạn
      </p>

      {playlists.length === 0 ? (
        <div className="empty-state" style={{ padding: '20px 0' }}>
          <p>Chưa có playlist nào</p>
        </div>
      ) : (
        playlists.map(pl => {
          const has = inPlaylists.has(pl.id);
          return (
            <div
              key={pl.id}
              className="playlist-panel-item"
              onClick={() => handleTogglePlaylist(pl)}
            >
              <div className="playlist-panel-thumb">
                {pl.cover_image
                  ? <img src={pl.cover_image} alt={pl.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }} />
                  : '🎵'
                }
              </div>
              <div className="playlist-panel-info">
                <p>{pl.name}</p>
                <span>{pl.song_count} bài hát</span>
              </div>
              {has
                ? <span className="playlist-panel-check"><CheckIcon /></span>
                : <span style={{ color: 'var(--text-muted)' }}><AddIcon /></span>
              }
            </div>
          );
        })
      )}
    </div>
  );
}
