import { useState, useEffect, useCallback } from 'react';
import { searchSongs } from '../../api/music';
import SongCard from '../../components/SongCard/SongCard';

export default function Search() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) { setResults([]); setSearched(false); return; }
    setLoading(true);
    try {
      const res = await searchSongs(q);
      setResults(res.data.results || res.data);
      setSearched(true);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  // Debounce 400ms
  useEffect(() => {
    const timer = setTimeout(() => doSearch(query), 400);
    return () => clearTimeout(timer);
  }, [query, doSearch]);

  return (
    <div className="page-content search-page">
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 20 }}>Tìm kiếm</h1>

      <div className="search-input-wrap">
        <span className="icon">🔍</span>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Tên bài hát, ca sĩ, thể loại..."
          autoFocus
        />
      </div>

      {loading && <div className="spinner" />}

      {searched && !loading && (
        <>
          {results.length > 0 ? (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 16 }}>
                Tìm thấy <strong style={{ color: 'var(--text-primary)' }}>{results.length}</strong> kết quả cho "{query}"
              </p>
              <div className="songs-grid">
                {results.map((s, i) => (
                  <SongCard key={s.id} song={s} songs={results} index={i} />
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="icon">🎵</div>
              <h3>Không tìm thấy kết quả</h3>
              <p>Thử tìm kiếm với từ khóa khác</p>
            </div>
          )}
        </>
      )}

      {!searched && !loading && (
        <div className="empty-state" style={{ padding: '40px 0' }}>
          <div className="icon">🔎</div>
          <h3>Tìm kiếm bất cứ điều gì</h3>
          <p>Bài hát, ca sĩ, thể loại...</p>
        </div>
      )}
    </div>
  );
}
