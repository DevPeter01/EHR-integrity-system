import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield } from 'lucide-react';

const PORTALS = [
  { role: 'Admin', username: 'admin', password: 'admin123', color: '#f59e0b' },
  { role: 'Doctor', username: 'doctor1', password: 'doctor123', color: '#8b5cf6' },
  { role: 'Patient', username: 'patient1', password: 'patient123', color: '#10b981' }
];

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activePortal, setActivePortal] = useState(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const params = new URLSearchParams();
    params.append('username', username);
    params.append('password', password);

    try {
      const response = await axios.post('http://localhost:8001/token', params);
      login(response.data.access_token);
      navigate('/');
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to server. Please ensure the backend is running on port 8001.');
      } else {
        setError(err.response?.data?.detail || 'Invalid username or password');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePortalClick = (portal) => {
    setActivePortal(portal.role);
    setUsername('');
    setPassword('');
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh', 
      padding: '2rem',
      background: 'radial-gradient(circle at 0% 0%, #1e293b 0%, #0f172a 100%)'
    }} className="animate-fade-in">
      <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ 
            width: '64px', 
            height: '64px', 
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
            borderRadius: '1rem',
            margin: '0 auto 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 16px -4px var(--primary-glow)'
          }}>
            <Shield color="white" size={32} />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>MedChain Portal</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Secure Decentralized Health Access</p>
        </div>

        {/* Portal Selector — simple text pills */}
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '0.5rem', 
          marginBottom: '1.5rem',
          flexWrap: 'wrap'
        }}>
          {PORTALS.map((portal) => {
            const isActive = activePortal === portal.role;
            return (
              <span
                key={portal.role}
                onClick={() => handlePortalClick(portal)}
                style={{
                  padding: '0.4rem 1rem',
                  borderRadius: '2rem',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.25s ease',
                  background: isActive ? portal.color : 'rgba(255,255,255,0.05)',
                  color: isActive ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${isActive ? portal.color : 'rgba(255,255,255,0.1)'}`,
                }}
              >
                {portal.role}
              </span>
            );
          })}
        </div>

        {error && (
          <div style={{ 
            padding: '1rem', 
            background: 'rgba(239, 68, 68, 0.1)', 
            border: '1px solid rgba(239, 68, 68, 0.2)',
            borderRadius: '0.75rem',
            color: 'var(--danger)',
            fontSize: '0.9rem',
            marginBottom: '1.5rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Username</label>
            <input 
              type="text" 
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)} 
              required 
            />
          </div>
          <div className="input-group">
            <label>Password</label>
            <input 
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)} 
              required 
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Authenticating...' : 'Sign In to MedChain'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            New Patient? <span 
              style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: '600' }} 
              onClick={() => navigate('/register')}
            >Create Secure Identity</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
