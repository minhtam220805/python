import { useEffect, useRef, useState, useMemo } from 'react';
import { usePlayer } from '../../context/PlayerContext';

// Parse LRC format: [mm:ss.xx] text
function parseLRC(lrc) {
  if (!lrc) return [];
  const lines = lrc.split('\n');
  const result = [];
  const timeRegex = /\[(\d+):(\d+)\.(\d+)\]/;
  for (const line of lines) {
    const match = timeRegex.exec(line);
    if (!match) continue;
    const minutes = parseInt(match[1]);
    const seconds = parseInt(match[2]);
    const millis = parseInt(match[3]);
    const time = minutes * 60 + seconds + millis / 100;
    const text = line.replace(/\[.*?\]/g, '').trim();
    if (text) result.push({ time, text });
  }
  return result.sort((a, b) => a.time - b.time);
}

export default function LyricsPanel({ song }) {
  const { progress } = usePlayer();
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef(null);
  const activeRef = useRef(null);

  const lines = useMemo(() => parseLRC(song?.lyrics), [song?.lyrics]);

  useEffect(() => {
    if (lines.length === 0) return;
    let idx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (progress >= lines[i].time) idx = i;
      else break;
    }
    setActiveIndex(idx);
  }, [progress, lines]);

  // Auto-scroll
  useEffect(() => {
    if (activeRef.current && containerRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  if (!song?.lyrics) {
    return (
      <div className="lyrics-empty">
        <div style={{ fontSize: '3rem', marginBottom: 12 }}>🎤</div>
        <p>Bài hát này chưa có lời</p>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div>
        <pre style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
          {song.lyrics}
        </pre>
      </div>
    );
  }

  return (
    <div ref={containerRef}>
      {lines.map((line, i) => (
        <p
          key={i}
          ref={i === activeIndex ? activeRef : null}
          className={`lyrics-line ${i === activeIndex ? 'active' : ''}`}
        >
          {line.text}
        </p>
      ))}
    </div>
  );
}
