import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPlaylistDetail, updatePlaylist, removeSongFromPlaylist } from '../../api/social';
import { usePlayer } from '../../context/PlayerContext';
import { useAuth } from '../../context/AuthContext';

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { playSongFromQueue, currentSong, isPlaying } = usePlayer();
  const [playlist, setPlaylist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    getPlaylistDetail(id)
      .then(r => {
        setPlaylist(r.data);
        setEditName(r.data.name);
      })
      .catch(() => navigate('/library'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveName = async () => {
    if (!editName.trim()) return;
    try {
      const res = await updatePlaylist(id, { name: editName.trim() });
      setPlaylist(p => ({ ...p, name: res.data.name }));
      setEditing(false);
    } catch (e) { console.error(e); }
  };

  const handleRemoveSong = async (songId) => {
    try {
      await removeSongFromPlaylist(id, songId);
      setPlaylist(p => ({ ...p, songs: p.songs.filter(s => s.id !== songId) }));
    } catch (e) { console.error(e); }
  };

  const handlePlayAll = () => {
    if (!playlist?.songs?.length) return;
    playSongFromQueue(playlist.songs[0], playlist.songs, 0);
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;
  if (!playlist) return null;

  const isOwner = user && user.username === playlist.owner;

  return (
    <div style={{ overflowY: 'auto', height: '100%' }}>
      {/* Hero */}
      <div className="playlist-hero">
        <div className="playlist-hero-cover">
          {playlist.songs?.[0]?.cover_image_url
            ? <img src={playlist.songs[0].cover_image_url} alt={playlist.name}
                style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:8 }} />
            : '🎵'
          }
        </div>
        <div className="playlist-hero-info">
          <p style={{ fontSize:'0.78rem', textTransform:'uppercase', letterSpacing:1, color:'var(--text-secondary)', marginBottom:8 }}>
            Playlist
          </p>
          {editing ? (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
              <input
                value={editName}
                onChange={e => setEditName(e.target.value)}
                style={{ fontSize:'1.5rem', fontWeight:800, background:'var(--bg-elevated)', border:'1px solid var(--accent)', borderRadius:6, color:'var(--text-primary)', padding:'4px 12px' }}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') setEditing(false); }}
                autoFocus
              />
              <button className="btn-primary" onClick={handleSaveName} style={{ padding:'8px 16px' }}>Lưu</button>
              <button onClick={() => setEditing(false)} style={{ color:'var(--text-secondary)' }}>Hủy</button>
            </div>
          ) : (
            <h1
              className="playlist-hero-info"
              onClick={() => isOwner && setEditing(true)}
              style={{ fontSize:'2.5rem', fontWeight:800, marginBottom:8, cursor: isOwner ? 'pointer' : 'default' }}
              title={isOwner ? 'Click để đổi tên' : ''}
            >
              {playlist.name}
            </h1>
          )}
          {playlist.description && (
            <p style={{ color:'var(--text-secondary)', fontSize:'0.875rem', marginBottom:8 }}>{playlist.description}</p>
          )}
          <p style={{ color:'var(--text-secondary)', fontSize:'0.85rem' }}>
            {playlist.owner} • {playlist.songs?.length || 0} bài hát •{' '}
            {playlist.is_public ? '🌐 Công khai' : '🔒 Riêng tư'}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div style={{ padding: '20px 20px 0', display:'flex', gap:16, alignItems:'center' }}>
        {playlist.songs?.length > 0 && (
          <button className="btn-primary" onClick={handlePlayAll}
            style={{ width:56, height:56, borderRadius:'50%', padding:0, fontSize:'1.5rem', display:'flex', alignItems:'center', justifyContent:'center' }}>
            ▶
          </button>
        )}
        <span style={{ color:'var(--text-secondary)', fontSize:'0.875rem' }}>
          {playlist.songs?.length} bài hát
        </span>
      </div>

      {/* Song list */}
      <div style={{ padding: '12px 20px' }}>
        {playlist.songs?.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🎵</div>
            <h3>Playlist này chưa có bài hát</h3>
            <p>Thêm bài hát từ trang chủ hoặc tìm kiếm</p>
          </div>
        ) : (
          <div style={{ background:'var(--bg-elevated)', borderRadius:8, overflow:'hidden' }}>
            {playlist.songs.map((s, i) => {
              const isCurrent = currentSong?.id === s.id;
              return (
                <div key={s.id}
                  className={`song-row ${isCurrent ? 'playing' : ''}`}
                  style={{ gridTemplateColumns: isOwner ? '32px 48px 1fr 80px' : '32px 48px 1fr' }}
                >
                  <span className="song-row-num" onClick={() => playSongFromQueue(s, playlist.songs, i)} style={{ cursor:'pointer' }}>
                    {isCurrent && isPlaying ? <span style={{ color:'var(--accent)' }}>♪</span> : i + 1}
                  </span>
                  {s.cover_image_url
                    ? <img src={s.cover_image_url} className="song-row-thumb" alt={s.title} onClick={() => playSongFromQueue(s, playlist.songs, i)} />
                    : <div className="song-row-thumb" style={{ display:'flex', alignItems:'center', justifyContent:'center' }}
                        onClick={() => playSongFromQueue(s, playlist.songs, i)}>🎵</div>
                  }
                  <div className="song-row-info" onClick={() => playSongFromQueue(s, playlist.songs, i)}>
                    <p>{s.title}</p><span>{s.artist}</span>
                  </div>
                  {isOwner && (
                    <button
                      onClick={() => handleRemoveSong(s.id)}
                      style={{ color:'var(--text-muted)', fontSize:'0.78rem', padding:'4px 8px' }}
                    >
                      Xóa
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
