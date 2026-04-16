import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FlaskConical, Upload, CheckCircle, FileText, Shield, Clock } from 'lucide-react';

const LabDashboard = () => {
  const [report, setReport] = useState({ patient_id: '', test_name: '', result: '', technician: '' });
  const [loading, setLoading] = useState(false);
  const [lastHash, setLastHash] = useState(null);
  const [patients, setPatients] = useState([]);
  const [pastReports, setPastReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      // Fetch patients list so lab can look up reports
      const pRes = await axios.get('http://localhost:8001/patients/', { headers });
      setPatients(pRes.data);

      // Fetch lab reports for all patients to show past submissions
      const allReports = [];
      for (const patient of pRes.data) {
        try {
          const rRes = await axios.get(`http://localhost:8001/lab-reports/patient/${patient.id}`, { headers });
          allReports.push(...rRes.data.map(r => ({ ...r, patientName: patient.name, patientUpid: patient.upid })));
        } catch (e) { /* skip if no reports */ }
      }
      setPastReports(allReports.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (err) {
      console.error(err);
    }
    setLoadingReports(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setLoading(true);
    setLastHash(null);
    try {
      const token = localStorage.getItem('token');
      // Simplifying result as a single string field for the MVP JSON storage
      const res = await axios.post('http://localhost:8001/lab-reports/', {
        patient_id: parseInt(report.patient_id),
        test_name: report.test_name,
        result: { value: report.result },
        technician_name: report.technician
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLastHash(res.data.blockchain_hash);
      alert(`Lab report uploaded and secured on Blockchain!\n\nBlockchain Hash:\n${res.data.blockchain_hash}`);
      setReport({ patient_id: '', test_name: '', result: '', technician: '' });
      fetchInitialData(); // Refresh past reports
    } catch (err) {
      alert('Error uploading report');
    }
    setLoading(false);
  };

  return (
    <div className="animate-fade-in" id="dashboard">
      <header style={{ marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <FlaskConical size={40} color="var(--secondary)" /> Laboratory Terminal
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Secure diagnostic analysis and blockchain-anchored reporting.</p>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem' }}>
        {/* Left: Upload Form */}
        <div className="card">
          <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              background: 'rgba(14, 165, 233, 0.1)', 
              borderRadius: '1.25rem', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              margin: '0 auto 1rem',
              border: '1px solid rgba(14, 165, 233, 0.2)'
            }}>
              <Upload size={32} color="var(--secondary)" />
            </div>
            <h3 style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>Broadcast Diagnostic Result</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Enter clinical data to initiate cryptographic hashing</p>
          </div>

          <form onSubmit={handleUpload} style={{ display: 'grid', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="input-group">
                <label>Subject Identity (Patient ID)</label>
                <input 
                  type="number" 
                  value={report.patient_id} 
                  onChange={e => setReport({...report, patient_id: e.target.value})}
                  required
                  placeholder="Internal ID"
                />
              </div>
              <div className="input-group">
                <label>Investigation Protocol</label>
                <select 
                  value={report.test_name} 
                  onChange={e => setReport({...report, test_name: e.target.value})}
                  required
                >
                  <option value="">Select Test Type</option>
                  <option value="Blood Analysis">Blood Analysis</option>
                  <option value="Radiographic X-Ray">Radiographic X-Ray</option>
                  <option value="Molecular MRI">Molecular MRI</option>
                  <option value="Electrocardiogram">Electrocardiogram</option>
                  <option value="Urine Cytology">Urine Cytology</option>
                  <option value="Pathology Report">Pathology Report</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label>Detailed Clinical Observations</label>
              <textarea 
                value={report.result} 
                onChange={e => setReport({...report, result: e.target.value})}
                required
                placeholder="Record precise findings and metrics..."
                style={{ minHeight: '150px' }}
              />
            </div>

            <div className="input-group">
              <label>Authorizing Technician</label>
              <input 
                type="text" 
                value={report.technician} 
                onChange={e => setReport({...report, technician: e.target.value})}
                required
                placeholder="Electronic signature name"
              />
            </div>

            <div style={{ 
              padding: '1.25rem', 
              background: 'rgba(79, 70, 229, 0.05)', 
              borderRadius: '1rem', 
              fontSize: '0.85rem', 
              color: 'var(--text-secondary)', 
              display: 'flex', 
              gap: '0.75rem',
              border: '1px dashed var(--primary)',
              lineHeight: '1.5'
            }}>
              <Shield size={20} color="var(--primary)" style={{ flexShrink: 0 }} />
              <span>
                <strong>Security Protocol:</strong> Submitting this form will generate a unique SHA-256 hash of the content and anchor it to the decentralized medical registry. Accuracy is vital.
              </span>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '1.25rem' }}>
              {loading ? 'Executing Blockchain Sync...' : 'Authorize & Anchor Report'}
            </button>
          </form>

          {/* Show last blockchain hash */}
          {lastHash && (
            <div style={{ 
              marginTop: '1.5rem', 
              padding: '1.25rem', 
              background: 'rgba(16, 185, 129, 0.08)', 
              borderRadius: '0.75rem', 
              border: '1px solid rgba(16, 185, 129, 0.2)' 
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <CheckCircle size={16} color="var(--success)" />
                <span style={{ fontWeight: '700', color: 'var(--success)', fontSize: '0.9rem' }}>Report Anchored Successfully</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Blockchain Hash:</p>
              <code style={{ 
                fontSize: '0.75rem', 
                color: 'var(--primary)', 
                background: 'rgba(79, 70, 229, 0.1)', 
                padding: '0.4rem 0.6rem', 
                borderRadius: '0.4rem',
                wordBreak: 'break-all',
                display: 'block'
              }}>{lastHash}</code>
            </div>
          )}
        </div>

        {/* Right: Past Reports */}
        <div className="card">
          <h3 style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-primary)' }}>
            <FileText size={24} color="var(--secondary)" /> Submitted Report Archive
          </h3>

          {loadingReports ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading reports...</div>
          ) : pastReports.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <FileText size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p>No reports submitted yet.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '600px', overflowY: 'auto' }}>
              {pastReports.map(r => (
                <div key={r.id} style={{ 
                  padding: '1.25rem', 
                  background: 'rgba(255,255,255,0.02)', 
                  borderRadius: '0.75rem', 
                  border: '1px solid var(--border-light)',
                  transition: 'all 0.2s'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '1rem' }}>{r.test_name}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Clock size={12} /> {new Date(r.date).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                    Patient: <strong>{r.patientName || `#${r.patient_id}`}</strong>
                    {r.patientUpid && <span style={{ marginLeft: '0.5rem', color: 'var(--primary)', fontFamily: 'monospace', fontSize: '0.8rem' }}>({r.patientUpid})</span>}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Tech: {r.technician_name}
                  </div>
                  {r.blockchain_hash && (
                    <div style={{ 
                      marginTop: '0.5rem',
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '0.35rem', 
                      padding: '0.2rem 0.5rem', 
                      background: 'rgba(79, 70, 229, 0.08)', 
                      borderRadius: '0.35rem',
                      fontSize: '0.7rem',
                      fontFamily: 'monospace',
                      color: 'var(--primary)',
                      border: '1px solid rgba(79, 70, 229, 0.15)'
                    }}>
                      <Shield size={10} /> {r.blockchain_hash.substring(0, 10)}...{r.blockchain_hash.substring(r.blockchain_hash.length - 8)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LabDashboard;
