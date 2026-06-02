import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../../api/auth';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const navigate = useNavigate();
  const { loginUser } = useAuth();
  const [form, setForm] = useState({
    username: '', email: '', first_name: '', last_name: '', password: '', password2: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      const res = await register(form);
      const { user, tokens } = res.data;
      loginUser(user, tokens);
      navigate('/');
    } catch (err) {
      const data = err.response?.data || {};
      const flat = {};
      for (const [k, v] of Object.entries(data)) {
        flat[k] = Array.isArray(v) ? v[0] : v;
      }
      setErrors(flat);
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, type = 'text', placeholder = '') => (
    <div className="form-group">
      <label>{label}</label>
      <input
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        required
      />
      {errors[name] && <p style={{ color: '#ef5350', fontSize: '0.8rem', marginTop: 4 }}>{errors[name]}</p>}
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--accent)' }}>
            <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
          </svg>
          <span>Melodify</span>
        </div>

        <h1>Tạo tài khoản</h1>
        <p className="subtitle">Miễn phí, mãi mãi</p>

        {errors.non_field_errors && (
          <div className="form-error">{errors.non_field_errors}</div>
        )}

        <form onSubmit={handleSubmit}>
          {field('username', 'Tên đăng nhập', 'text', 'Chọn tên đăng nhập')}
          {field('email', 'Email', 'email', 'your@email.com')}
          <div className="form-row">
            {field('first_name', 'Họ', 'text', 'Nguyễn')}
            {field('last_name', 'Tên', 'text', 'Văn A')}
          </div>
          {field('password', 'Mật khẩu', 'password', 'Tối thiểu 8 ký tự')}
          {field('password2', 'Xác nhận mật khẩu', 'password', 'Nhập lại mật khẩu')}
          <button className="btn-submit" type="submit" disabled={loading}>
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <div className="auth-link">
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </div>
      </div>
    </div>
  );
}
