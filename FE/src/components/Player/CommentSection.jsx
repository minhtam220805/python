import { useEffect, useState, useRef } from 'react';
import { getComments, addComment, deleteComment, updateComment } from '../../api/social';
import { useAuth } from '../../context/AuthContext';

const timeAgo = (dateStr) => {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return 'vừa xong';
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
};

export default function CommentSection({ song }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editText, setEditText] = useState('');
  const textRef = useRef(null);

  useEffect(() => {
    if (!song) return;
    setLoading(true);
    getComments(song.id)
      .then(r => setComments(r.data.comments || r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [song?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await addComment(song.id, text.trim());
      setComments(c => [res.data, ...c]);
      setText('');
    } catch (err) { console.error(err); }
    finally { setSending(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Xóa bình luận này?')) return;
    try {
      await deleteComment(id);
      setComments(c => c.filter(x => x.id !== id));
    } catch (e) { console.error(e); }
  };

  const startEdit = (c) => {
    setEditId(c.id);
    setEditText(c.content);
  };

  const submitEdit = async (id) => {
    try {
      const res = await updateComment(id, editText.trim());
      setComments(cs => cs.map(c => c.id === id ? res.data : c));
      setEditId(null);
    } catch (e) { console.error(e); }
  };

  const getInitial = (name) => name ? name[0].toUpperCase() : '?';

  if (loading) return <div className="spinner" />;

  return (
    <div>
      {user ? (
        <form className="comment-form" onSubmit={handleSubmit}>
          <textarea
            ref={textRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Chia sẻ cảm nghĩ của bạn về bài hát này..."
            rows={3}
            onKeyDown={e => {
              if (e.key === 'Enter' && e.ctrlKey) handleSubmit(e);
            }}
          />
          <div className="comment-form-actions">
            <button
              className="btn-primary"
              type="submit"
              disabled={sending || !text.trim()}
              style={{ padding: '8px 20px', fontSize: '0.8rem' }}
            >
              {sending ? 'Đang gửi...' : 'Gửi'}
            </button>
          </div>
        </form>
      ) : (
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
          <a href="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Đăng nhập</a> để bình luận
        </p>
      )}

      {comments.length === 0 ? (
        <div className="empty-state">
          <div className="icon">💬</div>
          <h3>Chưa có bình luận</h3>
          <p>Hãy là người đầu tiên bình luận!</p>
        </div>
      ) : (
        comments.map(c => (
          <div key={c.id} className="comment-item">
            <div className="comment-avatar">
              {c.avatar_url
                ? <img src={c.avatar_url} alt={c.username} />
                : getInitial(c.username)
              }
            </div>
            <div className="comment-content">
              <div className="comment-meta">
                <strong>{c.username}</strong>
                <time>{timeAgo(c.created_at)}</time>
                {c.is_edited && <span className="comment-badge">Đã sửa</span>}
              </div>
              {editId === c.id ? (
                <div>
                  <textarea
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    style={{
                      width: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--accent)',
                      borderRadius: '6px', color: 'var(--text-primary)', padding: '8px',
                      fontSize: '0.85rem', resize: 'vertical'
                    }}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button className="comment-action-btn" onClick={() => submitEdit(c.id)} style={{ color: 'var(--accent)' }}>
                      Lưu
                    </button>
                    <button className="comment-action-btn" onClick={() => setEditId(null)}>Hủy</button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="comment-text">{c.content}</p>
                  {user && user.username === c.username && (
                    <div className="comment-actions">
                      <button className="comment-action-btn" onClick={() => startEdit(c)}>Sửa</button>
                      <button className="comment-action-btn danger" onClick={() => handleDelete(c.id)}>Xóa</button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
