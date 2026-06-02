import { usePlayer } from '../../context/PlayerContext';

const PlayIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
);

export default function SongCard({ song, songs, index }) {
  const { playSongFromQueue, currentSong, isPlaying } = usePlayer();
  const isCurrentlyPlaying = currentSong?.id === song.id && isPlaying;

  const handlePlay = (e) => {
    e.stopPropagation();
    playSongFromQueue(song, songs || [song], index || 0);
  };

  return (
    <div
      className={`song-card ${isCurrentlyPlaying ? 'playing' : ''}`}
      onClick={handlePlay}
    >
      <div className="song-card-img-wrap">
        {song.cover_image_url ? (
          <img src={song.cover_image_url} alt={song.title} />
        ) : (
          <div style={{
            width: '100%', aspectRatio: '1', background: 'var(--bg-elevated)',
            borderRadius: '4px', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '2.5rem'
          }}>
            🎵
          </div>
        )}
        <button className="play-btn-overlay" onClick={handlePlay}>
          {isCurrentlyPlaying
            ? <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            : <PlayIcon />
          }
        </button>
      </div>
      <p className="song-card-title">{song.title}</p>
      <p className="song-card-artist">{song.artist}</p>
      {song.genres && song.genres.length > 0 && (
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
          {song.genres.map(g => g.name).join(', ')}
        </p>
      )}
    </div>
  );
}
