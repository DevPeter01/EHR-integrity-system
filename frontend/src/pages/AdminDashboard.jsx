import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Shield, UserPlus, Users, Activity, Settings, FlaskConical } from 'lucide-react';

const AdminDashboard = () => {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [newDoctor, setNewDoctor] = useState({ 
    username: '', password: '', name: '', department: '', specialization: '' 
  });

  const [newLab, setNewLab] = useState({ username: '', password: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [docRes, patRes] = await Promise.all([
        axios.get('http://localhost:8001/doctors/', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8001/patients/', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setDoctors(docRes.data);
      setPatients(patRes.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:8001/doctors/', newDoctor, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Medical Professional Authorized on Blockchain!');
      setNewDoctor({ username: '', password: '', name: '', department: '', specialization: '' });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error onboarding professional');
    }
  };

  const handleAddLab = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:8001/lab-users/', newLab, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Lab Technician Account Created Successfully!');
      setNewLab({ username: '', password: '' });
    } catch (err) {
      alert(err.response?.data?.detail || 'Error creating lab account');
    }
  };

  if (loading) return <div style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Decrypting Administrator Console...</div>;

  return (
    <div className="animate-fade-in" id="dashboard">
      <header style={{ marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <Shield size={40} color="var(--primary)" /> Control Center
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Global Health Network Administration & Blockchain Verification</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2.5rem' }}>
        {/* Left Column - Onboarding & Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
              <UserPlus size={24} color="var(--primary)" /> Onboard Doctor
            </h3>
            <form onSubmit={handleAddDoctor} style={{ display: 'grid', gap: '1.5rem' }}>
              <div className="input-group">
                <label>Full Legal Name</label>
                <input 
                  type="text" 
                  placeholder="Dr. Samantha Reed"
                  value={newDoctor.name} 
                  onChange={e => setNewDoctor({...newDoctor, name: e.target.value})}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div className="input-group">
                  <label>Portal ID</label>
                  <input 
                    type="text" 
                    placeholder="sreed_doc"
                    value={newDoctor.username} 
                    onChange={e => setNewDoctor({...newDoctor, username: e.target.value})}
                    required
                  />
                </div>
                <div className="input-group">
                  <label>Access Key</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={newDoctor.password} 
                    onChange={e => setNewDoctor({...newDoctor, password: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="input-group">
                <label>Clinical Department</label>
                <select 
                  value={newDoctor.department} 
                  onChange={e => setNewDoctor({...newDoctor, department: e.target.value})}
                  required
                >
                  <option value="">Select Department</option>
                  <option value="Cardiology">Cardiology</option>
                  <option value="Neurology">Neurology</option>
                  <option value="General Medicine">General Medicine</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Internal Medicine">Internal Medicine</option>
                </select>
              </div>
              <div className="input-group">
                <label>Professional Specialization</label>
                <input 
                  type="text" 
                  placeholder="Neuro-oncology Expert"
                  value={newDoctor.specialization} 
                  onChange={e => setNewDoctor({...newDoctor, specialization: e.target.value})}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                Execute Blockchain Authorization
              </button>
            </form>
          </div>

          {/* Lab Technician Creation Form */}
          <div className="card">
            <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
              <FlaskConical size={24} color="var(--secondary)" /> Onboard Lab Technician
            </h3>
            <form onSubmit={handleAddLab} style={{ display: 'grid', gap: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                <div className="input-group">
                  <label>Portal ID</label>
                  <input 
                    type="text" 
                    placeholder="lab_tech01"
                    value={newLab.username} 
                    onChange={e => setNewLab({...newLab, username: e.target.value})}
                    required
                  />
                </div>
                <div className="input-group">
                  <label>Access Key</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={newLab.password} 
                    onChange={e => setNewLab({...newLab, password: e.target.value})}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%', background: 'linear-gradient(135deg, var(--secondary) 0%, var(--primary) 100%)' }}>
                Create Lab Access Identity
              </button>
            </form>
          </div>

          <div id="settings" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid var(--primary)' }}>
              <Users size={32} color="var(--primary)" style={{ marginBottom: '1rem' }} />
              <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--text-primary)' }}>{doctors.length}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase' }}>Authorized Staff</div>
            </div>
            <div className="card" style={{ textAlign: 'center', borderLeft: '4px solid var(--success)' }}>
              <Users size={32} color="var(--success)" style={{ marginBottom: '1rem' }} />
              <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--text-primary)' }}>{patients.length}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase' }}>Registered Patients</div>
            </div>
          </div>
        </div>

        {/* Right Column - Directories */}
        <div className="card" id="patients">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Users size={24} color="var(--primary)" /> Specialized Medical Registry
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.8rem', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '2rem', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
              <Shield size={14} /> On-Chain Verified
            </div>
          </div>

          <div style={{ marginBottom: '3rem' }}>
            <table style={{ borderSpacing: '0 0.5rem' }}>
              <thead>
                <tr>
                  <th>Identity</th>
                  <th>Clinical Domain</th>
                  <th>Network Status</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map(doc => (
                  <tr key={doc.id}>
                    <td>
                      <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{doc.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ID: {doc.username}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.95rem' }}>{doc.department}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--primary)' }}>{doc.specialization}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ 
                        display: 'inline-flex', 
                        alignItems: 'center', 
                        gap: '0.4rem', 
                        padding: '0.3rem 0.75rem', 
                        background: 'rgba(16, 185, 129, 0.1)', 
                        color: 'var(--success)',
                        borderRadius: '0.5rem',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}>
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)' }}></div>
                        Active
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Users size={24} color="var(--primary)" /> Managed Patient Identities
          </h3>
          <table>
            <thead>
              <tr>
                <th>Patient Identity</th>
                <th>Universal PID</th>
                <th>Profile Meta</th>
              </tr>
            </thead>
            <tbody>
              {patients.map(pat => (
                <tr key={pat.id}>
                  <td>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{pat.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{pat.contact}</div>
                  </td>
                  <td>
                    <code style={{ 
                      padding: '0.3rem 0.6rem', 
                      background: 'rgba(79, 70, 229, 0.1)', 
                      color: 'var(--primary)', 
                      borderRadius: '0.4rem',
                      fontSize: '0.9rem',
                      fontWeight: '700'
                    }}>{pat.upid}</code>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {pat.age}Y • {pat.gender} • {pat.blood_group}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
