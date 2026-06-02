import { useEffect, useState } from 'react';
import { getRecommendations, getTopSongs, getGenres, getGenreSongs } from '../../api/music';
import SongCard from '../../components/SongCard/SongCard';
import { usePlayer } from '../../context/PlayerContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { playSongFromQueue } = usePlayer();
  const [recommendations, setRecommendations] = useState({ songs: [], type: 'popular', based_on_genres: [] });
  const [topSongs, setTopSongs] = useState([]);
  const [genres, setGenres] = useState([]);
  const [activeGenre, setActiveGenre] = useState(null);
  const [genreSongs, setGenreSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getRecommendations(),
      getTopSongs(12),
      getGenres(),
    ]).then(([recRes, topRes, genreRes]) => {
      setRecommendations(recRes.data);
      setTopSongs(topRes.data.results || topRes.data);
      setGenres(genreRes.data.results || genreRes.data);
    }).catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeGenre) { setGenreSongs([]); return; }
    getGenreSongs(activeGenre).then(r => {
      setGenreSongs(r.data.songs || r.data.results || r.data);
    }).catch(console.error);
  }, [activeGenre]);

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Chào buổi sáng ☀️';
    if (h < 18) return 'Chào buổi chiều 🌤';
    return 'Chào buổi tối 🌙';
  };

  return (
    <div className="page-content">
      {/* Hero greeting */}
      <div style={{
        background: 'linear-gradient(180deg, rgba(29,185,84,0.2) 0%, transparent 100%)',
        margin: '-20px -20px 0',
        padding: '32px 20px 20px',
        marginBottom: 24
      }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 8 }}>
          {getGreeting()}{user ? `, ${user.first_name || user.username}` : ''}
        </h1>
        {!user && (
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 16 }}>
            Đăng nhập để nghe nhạc phù hợp với sở thích của bạn
          </p>
        )}
        {!user && (
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-primary" onClick={() => navigate('/register')}>Đăng ký miễn phí</button>
            <button className="btn-outline" onClick={() => navigate('/login')}>Đăng nhập</button>
          </div>
        )}
      </div>

      {/* Thể loại */}
      <section className="section">
        <div className="section-header"><h2>Thể loại</h2></div>
        <div className="genres-row">
          <button
            className={`genre-chip ${activeGenre === null ? 'active' : ''}`}
            onClick={() => setActiveGenre(null)}
          >
            Tất cả
          </button>
          {genres.map(g => (
            <button
              key={g.id}
              className={`genre-chip ${activeGenre === g.id ? 'active' : ''}`}
              onClick={() => setActiveGenre(activeGenre === g.id ? null : g.id)}
            >
              {g.name} {g.song_count !== undefined && <span style={{ opacity: 0.7 }}>({g.song_count})</span>}
            </button>
          ))}
        </div>

        {/* Genre songs */}
        {activeGenre && genreSongs.length > 0 && (
          <div className="songs-grid">
            {genreSongs.map((s, i) => (
              <SongCard key={s.id} song={s} songs={genreSongs} index={i} />
            ))}
          </div>
        )}
      </section>

      {/* Đề xuất */}
      {!activeGenre && (
        <section className="section">
          <div className="section-header">
            <h2>
              {recommendations.type === 'personalized'
                ? `🎯 Dành riêng cho bạn — ${recommendations.based_on_genres.join(', ')}`
                : '🔥 Đang thịnh hành'
              }
            </h2>
          </div>
          {loading ? (
            <div className="spinner" />
          ) : (
            <div className="songs-grid">
              {recommendations.songs.map((s, i) => (
                <SongCard key={s.id} song={s} songs={recommendations.songs} index={i} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Top bài hát */}
      {!activeGenre && (
        <section className="section">
          <div className="section-header">
            <h2>📈 Top bài hát</h2>
          </div>
          <div style={{ background: 'var(--bg-elevated)', borderRadius: '8px', overflow: 'hidden' }}>
            {topSongs.map((s, i) => (
              <TopRow key={s.id} song={s} index={i} songs={topSongs} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TopRow({ song, index, songs }) {
  const { playSongFromQueue, currentSong, isPlaying } = usePlayer();
  const isCurrent = currentSong?.id === song.id;
  return (
    <div
      className={`song-row ${isCurrent ? 'playing' : ''}`}
      onClick={() => playSongFromQueue(song, songs, index)}
    >
      <span className="song-row-num">
        {isCurrent && isPlaying
          ? <span style={{ color: 'var(--accent)' }}>♪</span>
          : index + 1
        }
      </span>
      {song.cover_image_url
        ? <img src={song.cover_image_url} className="song-row-thumb" alt={song.title} />
        : <div className="song-row-thumb" style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>🎵</div>
      }
      <div className="song-row-info">
        <p>{song.title}</p>
        <span>{song.artist}</span>
      </div>
      <span className="song-row-genre">{song.genres?.map(g => g.name).join(', ')}</span>
      <span className="song-row-listens">{(song.total_listens || 0).toLocaleString()}</span>
    </div>
  );
}
