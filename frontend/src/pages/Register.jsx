import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    age: '',
    gender: 'Male',
    contact: '',
    blood_group: 'A+',
    emergency_contact: '',
    medical_history: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await axios.post('http://localhost:8001/patients/', formData);
      alert('Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setError('Cannot connect to server. Please ensure the backend is running on port 8001.');
      } else {
        setError(err.response?.data?.detail || 'Registration failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh', 
      padding: '3rem 2rem',
      background: 'radial-gradient(circle at 100% 100%, #1e293b 0%, #0f172a 100%)' 
    }} className="animate-fade-in">
      <div className="card" style={{ width: '100%', maxWidth: '720px', padding: '3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ 
            width: '56px', 
            height: '56px', 
            background: 'linear-gradient(135deg, var(--success) 0%, var(--primary) 100%)',
            borderRadius: '1rem',
            margin: '0 auto 1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 16px -4px rgba(16, 185, 129, 0.4)'
          }}>
            <UserPlus color="white" size={28} />
          </div>
          <h2 style={{ fontSize: '1.875rem', marginBottom: '0.5rem' }}>Join MedChain</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Establish your secure blockchain medical identity</p>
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

        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="input-group" style={{ gridColumn: 'span 2' }}>
            <label>Login Credentials</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <input name="username" type="text" placeholder="Username" onChange={handleChange} required />
              <input name="password" type="password" placeholder="Password" onChange={handleChange} required />
            </div>
          </div>
          
          <div className="input-group">
            <label>Full Name</label>
            <input name="name" type="text" placeholder="John Doe" onChange={handleChange} required />
          </div>
          
          <div className="input-group">
            <label>Age</label>
            <input name="age" type="number" placeholder="25" onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>Gender</label>
            <select name="gender" onChange={handleChange}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div className="input-group">
            <label>Blood Group</label>
            <select name="blood_group" onChange={handleChange}>
              <option value="A+">A+</option>
              <option value="A-">A-</option>
              <option value="B+">B+</option>
              <option value="B-">B-</option>
              <option value="O+">O+</option>
              <option value="O-">O-</option>
              <option value="AB+">AB+</option>
              <option value="AB-">AB-</option>
            </select>
          </div>

          <div className="input-group">
            <label>Contact Number</label>
            <input name="contact" type="text" placeholder="+1..." onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>Emergency Contact</label>
            <input name="emergency_contact" type="text" placeholder="+1..." onChange={handleChange} required />
          </div>

          <div className="input-group" style={{ gridColumn: 'span 2' }}>
            <label>Medical History</label>
            <textarea name="medical_history" rows="3" placeholder="Allergies, chronic conditions, etc." onChange={handleChange}></textarea>
          </div>

          <button type="submit" className="btn btn-primary" style={{ gridColumn: 'span 2', marginTop: '1rem' }} disabled={loading}>
            {loading ? 'Initializing Blockchain ID...' : 'Create Secure Patient Profile'}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Existing Member? <span 
              style={{ color: 'var(--primary)', cursor: 'pointer', fontWeight: '600' }} 
              onClick={() => navigate('/login')}
            >Member Access</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
