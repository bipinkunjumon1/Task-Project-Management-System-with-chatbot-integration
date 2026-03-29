/**
 * Registration page.
 */
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { Alert } from '../components/common/index.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '', email: '', first_name: '', last_name: '',
    role: 'intern', password: '', password2: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.password2) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      const data = err.response?.data;
      if (typeof data === 'object') {
        const messages = Object.values(data).flat().join(' ');
        setError(messages);
      } else {
        setError('Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <div className="auth-logo">
          <i className="bi bi-person-plus" />
        </div>

        <h3 className="text-center fw-bold mb-1">Create account</h3>
        <p className="text-center text-muted mb-4">Join TaskFlow today</p>

        <Alert message={error} type="danger" onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="row g-3 mb-3">
            <div className="col-6">
              <label className="form-label fw-semibold">First Name</label>
              <input name="first_name" className="tf-input" placeholder="John" value={form.first_name} onChange={handleChange} />
            </div>
            <div className="col-6">
              <label className="form-label fw-semibold">Last Name</label>
              <input name="last_name" className="tf-input" placeholder="Doe" value={form.last_name} onChange={handleChange} />
            </div>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Username *</label>
            <input name="username" className="tf-input" placeholder="johndoe" value={form.username} onChange={handleChange} required />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Email *</label>
            <input type="email" name="email" className="tf-input" placeholder="john@example.com" value={form.email} onChange={handleChange} required />
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Role</label>
            <select name="role" className="tf-input" value={form.role} onChange={handleChange}>
              <option value="intern">Intern</option>
              <option value="manager">Manager</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label fw-semibold">Password *</label>
            <input type="password" name="password" className="tf-input" placeholder="At least 8 characters" value={form.password} onChange={handleChange} required />
          </div>

          <div className="mb-4">
            <label className="form-label fw-semibold">Confirm Password *</label>
            <input type="password" name="password2" className="tf-input" placeholder="Repeat password" value={form.password2} onChange={handleChange} required />
          </div>

          <button type="submit" className="btn btn-tf-primary w-100 py-2" disabled={loading}>
            {loading ? <><span className="spinner-border spinner-border-sm me-2" />Creating account...</> : 'Create Account'}
          </button>
        </form>

        <div className="text-center mt-3">
          <p className="text-muted mb-0">
            Already have an account?{' '}
            <Link to="/login" className="fw-semibold" style={{ color: 'var(--tf-primary)' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
