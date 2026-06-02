import { usePlayer } from '../../context/PlayerContext';
import { useAuth } from '../../context/AuthContext';
import { toggleFavorite } from '../../api/social';
import { useState, useCallback } from 'react';

// Format seconds → mm:ss
const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

const PlayIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
);
const PauseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
);
const PrevIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
);
const NextIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zm2.5-6 5.5 3.9V8.1L8.5 12zM16 6h2v12h-2z"/></svg>
);
const ShuffleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></svg>
);
const RepeatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/></svg>
);
const VolumeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
);
const HeartIcon = ({ filled }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
  </svg>
);
const LyricsIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/></svg>
);

export default function PlayerBar() {
  const {
    currentSong, isPlaying, progress, duration,
    volume, isShuffle, repeatMode, showPanel, panelTab,
    togglePlay, nextSong, prevSong, seekTo, setVolume,
    setIsShuffle, setRepeatMode, openPanel, setShowPanel, setPanelTab,
  } = usePlayer();
  const { user } = useAuth();
  const [isFav, setIsFav] = useState(false);

  const handleFav = useCallback(async () => {
    if (!user || !currentSong) return;
    try {
      await toggleFavorite(currentSong.id);
      setIsFav(f => !f);
    } catch (e) { console.error(e); }
  }, [user, currentSong]);

  const handleSeek = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    seekTo(ratio * duration);
  }, [duration, seekTo]);

  const toggleRepeat = () => {
    setRepeatMode(m => m === 'none' ? 'all' : m === 'all' ? 'one' : 'none');
  };

  const togglePanel = (tab) => {
    if (showPanel && panelTab === tab) {
      setShowPanel(false);
    } else {
      openPanel(tab);
    }
  };

  if (!currentSong) {
    return (
      <div className="player-bar" style={{ justifyContent: 'center' }}>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          🎵 Chọn một bài hát để bắt đầu nghe
        </span>
      </div>
    );
  }

  const pct = duration > 0 ? (progress / duration) * 100 : 0;

  return (
    <div className="player-bar">
      {/* Left — Song info */}
      <div className="player-song-info">
        {currentSong.cover_image_url ? (
          <img
            src={currentSong.cover_image_url}
            alt={currentSong.title}
            className="player-thumb"
            onClick={() => togglePanel('lyrics')}
          />
        ) : (
          <div className="player-thumb" onClick={() => togglePanel('lyrics')}
            style={{ display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem', cursor:'pointer' }}>
            🎵
          </div>
        )}
        <div className="info">
          <p>{currentSong.title}</p>
          <span>{currentSong.artist}</span>
        </div>
        {user && (
          <button className={`player-fav-btn btn-icon ${isFav ? 'active' : ''}`} onClick={handleFav} title="Thêm vào yêu thích">
            <HeartIcon filled={isFav} />
          </button>
        )}
      </div>

      {/* Center — Controls */}
      <div className="player-controls">
        <div className="player-btns">
          <button
            className={`player-btn ${isShuffle ? 'active' : ''}`}
            onClick={() => setIsShuffle(s => !s)}
            title="Phát ngẫu nhiên"
          >
            <ShuffleIcon />
          </button>
          <button className="player-btn" onClick={prevSong} title="Bài trước">
            <PrevIcon />
          </button>
          <button className="player-play-btn" onClick={togglePlay}>
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button className="player-btn" onClick={nextSong} title="Bài tiếp">
            <NextIcon />
          </button>
          <button
            className={`player-btn ${repeatMode !== 'none' ? 'active' : ''}`}
            onClick={toggleRepeat}
            title={`Lặp lại: ${repeatMode}`}
          >
            <RepeatIcon />
            {repeatMode === 'one' && (
              <span style={{ fontSize: '0.6rem', position: 'absolute', marginTop: '-8px', marginLeft: '-4px' }}>1</span>
            )}
          </button>
        </div>
        <div className="player-progress">
          <span className="player-time">{fmt(progress)}</span>
          <div className="progress-bar" onClick={handleSeek}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="player-time">{fmt(duration)}</span>
        </div>
      </div>

      {/* Right — Volume & extras */}
      <div className="player-right">
        <button
          className={`player-btn ${showPanel && panelTab === 'lyrics' ? 'active' : ''}`}
          onClick={() => togglePanel('lyrics')}
          title="Lời bài hát"
        >
          <LyricsIcon />
        </button>
        <button
          className={`player-btn ${showPanel && panelTab === 'comments' ? 'active' : ''}`}
          onClick={() => togglePanel('comments')}
          title="Bình luận"
          style={{ fontSize: '0.9rem' }}
        >
          💬
        </button>
        <button
          className={`player-btn ${showPanel && panelTab === 'playlist' ? 'active' : ''}`}
          onClick={() => togglePanel('playlist')}
          title="Thêm vào playlist"
          style={{ fontSize: '0.9rem' }}
        >
          ➕
        </button>
        <div className="volume-control">
          <VolumeIcon />
          <input
            type="range"
            min={0} max={1} step={0.01}
            value={volume}
            onChange={e => setVolume(parseFloat(e.target.value))}
            className="volume-slider"
          />
        </div>
      </div>
    </div>
  );
}
