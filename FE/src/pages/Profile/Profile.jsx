import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { usePlayer } from '../../context/PlayerContext';
import { updateMe, changePassword } from '../../api/auth';
import { getFavorites, getHistory, clearHistory, deleteHistoryItem } from '../../api/social';
import SongCard from '../../components/SongCard/SongCard';
import { useNavigate } from 'react-router-dom';

const TABS = ['Yêu thích', 'Lịch sử nghe', 'Chỉnh sửa hồ sơ'];

export default function Profile() {
  const { user, setUser, logoutUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState(0);
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', profile: { avatar_url: '', bio: '' } });
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', new_password2: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    setForm({
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || '',
      profile: { avatar_url: user.profile?.avatar_url || '', bio: user.profile?.bio || '' }
    });
    getFavorites().then(r => setFavorites(r.data.results || r.data)).catch(() => {});
    getHistory().then(r => setHistory(r.data.results || r.data)).catch(() => {});
  }, [user]);

  const getInitial = () => {
    if (user?.first_name) return user.first_name[0].toUpperCase();
    if (user?.username) return user.username[0].toUpperCase();
    return '?';
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    try {
      const res = await updateMe(form);
      setUser(res.data);
      setMsg('✅ Cập nhật hồ sơ thành công!');
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.email?.[0] || 'Có lỗi xảy ra'));
    } finally { setSaving(false); }
  };

  const handleChangePw = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg('');
    try {
      await changePassword(pwForm);
      setMsg('✅ Đổi mật khẩu thành công!');
      setPwForm({ old_password: '', new_password: '', new_password2: '' });
    } catch (err) {
      const data = err.response?.data;
      setMsg('❌ ' + (data?.old_password?.[0] || data?.new_password?.[0] || 'Có lỗi xảy ra'));
    } finally { setSaving(false); }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Xóa toàn bộ lịch sử nghe?')) return;
    await clearHistory();
    setHistory([]);
  };

  const handleDeleteHistory = async (id) => {
    await deleteHistoryItem(id);
    setHistory(h => h.filter(x => x.id !== id));
  };

  if (!user) return null;

  const favSongs = favorites.map(f => f.song);
  const histSongs = history.map(h => h.song);

  return (
    <div style={{ overflowY: 'auto', height: '100%' }}>
      {/* Hero */}
      <div className="profile-hero">
        <div className="profile-avatar" style={{
          background: user.profile?.avatar_url ? 'transparent' : 'linear-gradient(135deg, #1db954, #135e33)',
          overflow: 'hidden'
        }}>
          {user.profile?.avatar_url
            ? <img src={user.profile.avatar_url} alt="avatar" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
            : getInitial()
          }
        </div>
        <div className="profile-hero-info">
          <p className="type">Hồ sơ cá nhân</p>
          <h1>{user.first_name ? `${user.first_name} ${user.last_name}` : user.username}</h1>
          <div className="profile-stats">
            <span className="profile-stat"><strong>{favorites.length}</strong> bài yêu thích</span>
            <span className="profile-stat"><strong>{history.length}</strong> bài đã nghe</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: '0 20px' }}>
        <div className="profile-tabs">
          {TABS.map((t, i) => (
            <button
              key={i}
              className={`profile-tab ${tab === i ? 'active' : ''}`}
              onClick={() => { setTab(i); setMsg(''); }}
            >
              {t}
            </button>
          ))}
          <button
            onClick={() => { logoutUser(); navigate('/login'); }}
            style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.85rem', padding: '10px 0' }}
          >
            Đăng xuất
          </button>
        </div>

        {/* Tab 0: Yêu thích */}
        {tab === 0 && (
          <div className="profile-content" style={{ padding: 0 }}>
            {favSongs.length === 0 ? (
              <div className="empty-state"><div className="icon">❤️</div><h3>Chưa có bài yêu thích</h3></div>
            ) : (
              <div className="songs-grid">
                {favSongs.map((s, i) => <SongCard key={s.id} song={s} songs={favSongs} index={i} />)}
              </div>
            )}
          </div>
        )}

        {/* Tab 1: Lịch sử nghe */}
        {tab === 1 && (
          <div className="profile-content" style={{ padding: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
              {history.length > 0 && (
                <button onClick={handleClearHistory}
                  style={{ fontSize: '0.8rem', color: '#e53935', fontWeight: 600 }}>
                  Xóa toàn bộ lịch sử
                </button>
              )}
            </div>
            {history.length === 0 ? (
              <div className="empty-state"><div className="icon">🕐</div><h3>Chưa có lịch sử nghe</h3></div>
            ) : (
              <div style={{ background: 'var(--bg-elevated)', borderRadius: 8 }}>
                {history.map((h, i) => (
                  <HistoryRow
                    key={h.id}
                    item={h}
                    index={i}
                    songs={histSongs}
                    onDelete={() => handleDeleteHistory(h.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Chỉnh sửa hồ sơ */}
        {tab === 2 && (
          <div className="profile-content" style={{ padding: '20px 0' }}>
            {msg && (
              <div style={{
                padding: '10px 14px', borderRadius: 8, marginBottom: 16,
                background: msg.startsWith('✅') ? 'rgba(29,185,84,0.1)' : 'rgba(229,57,53,0.1)',
                color: msg.startsWith('✅') ? 'var(--accent)' : '#ef5350',
                fontSize: '0.875rem'
              }}>
                {msg}
              </div>
            )}

            <div className="edit-form">
              <h3>Thông tin cá nhân</h3>
              <form onSubmit={handleSaveProfile}>
                <div className="form-group">
                  <label>Họ</label>
                  <input value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} placeholder="Họ" />
                </div>
                <div className="form-group">
                  <label>Tên</label>
                  <input value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Tên" />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Link ảnh đại diện</label>
                  <input value={form.profile.avatar_url} onChange={e => setForm(f => ({ ...f, profile: { ...f.profile, avatar_url: e.target.value } }))} placeholder="https://..." />
                </div>
                <div className="form-group">
                  <label>Tiểu sử</label>
                  <textarea
                    value={form.profile.bio}
                    onChange={e => setForm(f => ({ ...f, profile: { ...f.profile, bio: e.target.value } }))}
                    placeholder="Mô tả về bản thân..."
                    style={{ width:'100%', background:'var(--bg-surface)', border:'1px solid var(--border)', borderRadius:6, color:'var(--text-primary)', padding:12, fontSize:'0.875rem', minHeight:80, resize:'vertical' }}
                  />
                </div>
                <button type="submit" className="btn-primary" disabled={saving} style={{ padding: '10px 24px' }}>
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </form>
            </div>

            <div className="edit-form">
              <h3>Đổi mật khẩu</h3>
              <form onSubmit={handleChangePw}>
                {['old_password', 'new_password', 'new_password2'].map((name, i) => (
                  <div className="form-group" key={name}>
                    <label>{['Mật khẩu hiện tại', 'Mật khẩu mới', 'Xác nhận mật khẩu mới'][i]}</label>
                    <input
                      type="password"
                      value={pwForm[name]}
                      onChange={e => setPwForm(f => ({ ...f, [name]: e.target.value }))}
                      required
                    />
                  </div>
                ))}
                <button type="submit" className="btn-outline" disabled={saving} style={{ padding: '10px 24px' }}>
                  {saving ? 'Đang đổi...' : 'Đổi mật khẩu'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryRow({ item, index, songs, onDelete }) {
  const { playSongFromQueue, currentSong, isPlaying } = usePlayer();
  const s = item.song;
  const isCurrent = currentSong?.id === s.id;
  const timeAgo = (d) => {
    const diff = (Date.now() - new Date(d)) / 1000;
    if (diff < 60) return 'vừa xong';
    if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
    return `${Math.floor(diff / 86400)} ngày trước`;
  };
  return (
    <div className={`song-row ${isCurrent ? 'playing' : ''}`}
      style={{ gridTemplateColumns: '32px 48px 1fr 120px 100px' }}
    >
      <span className="song-row-num" onClick={() => playSongFromQueue(s, songs, index)}
        style={{ cursor: 'pointer' }}>
        {isCurrent && isPlaying ? <span style={{ color: 'var(--accent)' }}>♪</span> : index + 1}
      </span>
      {s.cover_image_url
        ? <img src={s.cover_image_url} className="song-row-thumb" alt={s.title} onClick={() => playSongFromQueue(s, songs, index)} />
        : <div className="song-row-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => playSongFromQueue(s, songs, index)}>🎵</div>
      }
      <div className="song-row-info" onClick={() => playSongFromQueue(s, songs, index)}>
        <p>{s.title}</p><span>{s.artist}</span>
      </div>
      <span className="song-row-genre" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        {timeAgo(item.listened_at)}
      </span>
      <button onClick={onDelete} style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Xóa</button>
    </div>
  );
}
