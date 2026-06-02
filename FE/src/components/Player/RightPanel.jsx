import { usePlayer } from '../../context/PlayerContext';
import LyricsPanel from './LyricsPanel';
import CommentSection from './CommentSection';
import PlaylistAddPanel from './PlaylistAddPanel';

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
  </svg>
);

export default function RightPanel() {
  const { currentSong, showPanel, panelTab, setPanelTab, setShowPanel } = usePlayer();

  if (!showPanel || !currentSong) return null;

  const tabs = [
    { key: 'lyrics', label: '🎤 Lời bài hát' },
    { key: 'comments', label: '💬 Bình luận' },
    { key: 'playlist', label: '➕ Thêm vào' },
  ];

  return (
    <div className="right-panel">
      <div className="panel-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <div style={{ minWidth: 0 }}>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 2 }}>Đang phát</p>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentSong.title}
            </p>
          </div>
          <button className="btn-icon" onClick={() => setShowPanel(false)}>
            <CloseIcon />
          </button>
        </div>
        <div className="panel-tabs">
          {tabs.map(t => (
            <button
              key={t.key}
              className={`panel-tab ${panelTab === t.key ? 'active' : ''}`}
              onClick={() => setPanelTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="panel-body">
        {panelTab === 'lyrics' && <LyricsPanel song={currentSong} />}
        {panelTab === 'comments' && <CommentSection song={currentSong} />}
        {panelTab === 'playlist' && <PlaylistAddPanel song={currentSong} />}
      </div>
    </div>
  );
}
