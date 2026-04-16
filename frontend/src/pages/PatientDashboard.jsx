import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LayoutDashboard, Calendar, FileText, Pill, Plus, Search, ShieldCheck, Activity, Shield, CheckCircle, XCircle } from 'lucide-react';

const PatientDashboard = () => {
  const [patientData, setPatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [labReports, setLabReports] = useState([]);
  const [inPatientHistory, setInPatientHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [doctors, setDoctors] = useState([]);
  const [verifyResults, setVerifyResults] = useState({});

  // Booking state
  const [booking, setBooking] = useState({ doctor_id: '', date: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const [pRes, aRes, dRes] = await Promise.all([
        axios.get('http://localhost:8001/patients/me', { headers }),
        axios.get('http://localhost:8001/appointments/me', { headers }),
        axios.get('http://localhost:8001/doctors/', { headers })
      ]);

      setPatientData(pRes.data);
      setAppointments(aRes.data);
      setDoctors(dRes.data);

      if (pRes.data.id) {
        const [lRes, prRes, ipRes, cRes] = await Promise.all([
          axios.get(`http://localhost:8001/lab-reports/patient/${pRes.data.id}`, { headers }),
          axios.get(`http://localhost:8001/prescriptions/patient/${pRes.data.id}`, { headers }),
          axios.get(`http://localhost:8001/in-patients/patient/${pRes.data.id}`, { headers }),
          axios.get(`http://localhost:8001/consultations/patient/${pRes.data.id}`, { headers })
        ]);
        setLabReports(lRes.data);
        setPrescriptions(prRes.data);
        setInPatientHistory(ipRes.data);
        setConsultations(cRes.data);
      }
      
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:8001/appointments/', {
        patient_id: patientData.id,
        doctor_id: parseInt(booking.doctor_id),
        appointment_date: new Date(booking.date).toISOString()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Secure Appointment Booked & Identity Hashed');
      fetchData();
      setBooking({ doctor_id: '', date: '' });
    } catch (err) {
      alert('Booking failed. Please check network connectivity.');
    }
  };

  const handleVerify = async (type, id) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:8001/verify/${type}/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVerifyResults(prev => ({ ...prev, [`${type}-${id}`]: res.data }));
    } catch (err) {
      setVerifyResults(prev => ({ ...prev, [`${type}-${id}`]: { status: 'ERROR', error: 'Verification failed' } }));
    }
  };

  const truncateHash = (hash) => {
    if (!hash) return 'N/A';
    return hash.substring(0, 10) + '...' + hash.substring(hash.length - 8);
  };

  const VerifyBadge = ({ type, id }) => {
    const key = `${type}-${id}`;
    const result = verifyResults[key];
    
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>
        <button
          onClick={() => handleVerify(type, id)}
          style={{
            padding: '0.3rem 0.75rem',
            borderRadius: '0.5rem',
            border: '1px solid var(--border-light)',
            background: 'rgba(79, 70, 229, 0.08)',
            color: 'var(--primary)',
            fontSize: '0.75rem',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            transition: 'all 0.2s'
          }}
        >
          <ShieldCheck size={12} /> Verify Integrity
        </button>
        {result && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            padding: '0.25rem 0.6rem',
            borderRadius: '0.4rem',
            fontSize: '0.75rem',
            fontWeight: '700',
            background: result.status === 'VERIFIED' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
            color: result.status === 'VERIFIED' ? 'var(--success)' : 'var(--danger)',
            border: `1px solid ${result.status === 'VERIFIED' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
          }}>
            {result.status === 'VERIFIED' ? <CheckCircle size={12} /> : <XCircle size={12} />}
            {result.status}
          </span>
        )}
      </div>
    );
  };

  const BlockchainHashTag = ({ hash }) => (
    <div style={{ 
      display: 'inline-flex', 
      alignItems: 'center', 
      gap: '0.35rem', 
      padding: '0.2rem 0.5rem', 
      background: 'rgba(79, 70, 229, 0.08)', 
      borderRadius: '0.35rem',
      fontSize: '0.7rem',
      fontFamily: 'monospace',
      color: 'var(--primary)',
      border: '1px solid rgba(79, 70, 229, 0.15)',
      marginTop: '0.5rem'
    }}>
      <Shield size={10} /> {truncateHash(hash)}
    </div>
  );

  if (loading) return <div style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Retrieving Secure Health Profile...</div>;

  return (
    <div className="animate-fade-in" id="dashboard">
      <header style={{ marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          Welcome back, {patientData?.name}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Decentralized health identity: <strong>{patientData?.upid}</strong></p>
      </header>

      {/* Prominent UPID Card */}
      <div className="card" style={{ 
        background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.12) 0%, rgba(14, 165, 233, 0.08) 100%)', 
        marginBottom: '2.5rem', 
        borderLeft: '4px solid var(--primary)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem' }}>Your Blockchain Patient ID (UPID)</p>
          <p style={{ fontSize: '1.75rem', fontWeight: '700', color: 'var(--primary)', letterSpacing: '0.1em', fontFamily: 'monospace' }}>
            {patientData?.upid}
          </p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ padding: '0.4rem 0.8rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '2rem', fontSize: '0.75rem', fontWeight: '700', border: '1px solid rgba(16, 185, 129, 0.2)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Shield size={12} /> IDENTITY VERIFIED
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '2.5rem' }}>
        {/* Left Column - Actions & Profile */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          <div className="card" id="appointments">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Plus size={24} color="var(--primary)" /> Book Assessment
            </h3>
            <form onSubmit={handleBook} style={{ display: 'grid', gap: '1.5rem' }}>
              <div className="input-group">
                <label>Clinical Professional</label>
                <select value={booking.doctor_id} onChange={e => setBooking({...booking, doctor_id: e.target.value})} required>
                  <option value="">Select Practitioner</option>
                  {doctors.map(doc => <option key={doc.id} value={doc.id}>{doc.name} — {doc.department}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label>Preferred Visit Date</label>
                <input type="datetime-local" value={booking.date} onChange={e => setBooking({...booking, date: e.target.value})} required />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Authorize Identity Link
              </button>
            </form>
          </div>

          <div className="card" style={{ borderTop: '4px solid var(--primary)' }}>
            <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>Health Identity Profile</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Blood Group</p>
                  <p style={{ fontWeight: '600' }}>{patientData?.blood_group}</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Age / Gender</p>
                  <p style={{ fontWeight: '600' }}>{patientData?.age}Y / {patientData?.gender}</p>
                </div>
              </div>
              <div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Medical Status</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></div>
                  <span style={{ fontSize: '0.9rem', color: 'var(--success)', fontWeight: '600' }}>Verified on Blockchain</span>
                </div>
              </div>
              <div style={{ padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: '0.75rem', border: '1px solid var(--border-light)' }}>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Recorded History</p>
                <p style={{ fontSize: '0.9rem', lineHeight: '1.4' }}>{patientData?.medical_history || 'No established history'}</p>
              </div>
            </div>
          </div>

          <div className="card" id="prescriptions">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1.25rem' }}>
              <Pill size={20} color="var(--accent)" /> Active Prescriptions
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {prescriptions.map(p => (
                <div key={p.id} style={{ padding: '1rem', background: 'rgba(255,255,255,0.03)', borderRadius: '0.75rem', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontWeight: '700', marginBottom: '0.25rem' }}>{p.medication_name}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    <span>{p.dosage}</span>
                    <span>{p.duration}</span>
                  </div>
                  <BlockchainHashTag hash={p.blockchain_hash} />
                  <VerifyBadge type="prescription" id={p.id} />
                </div>
              ))}
              {prescriptions.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>No active prescriptions.</p>}
            </div>
          </div>
        </div>

        {/* Right Column - Health Timeline */}
        <div className="card" id="lab-reports">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
             <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Activity size={24} color="var(--primary)" /> Medical Journey Timeline
              </h3>
              <div style={{ padding: '0.4rem 0.8rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', borderRadius: '2rem', fontSize: '0.75rem', fontWeight: '700', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <Shield size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} /> BLOCKCHAIN SECURED
              </div>
          </div>
          
          <div style={{ position: 'relative', paddingLeft: '2rem' }}>
            <div style={{ position: 'absolute', left: '0', top: '0', bottom: '0', width: '2px', background: 'var(--border-light)', borderRadius: '1rem' }}></div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              {/* Upcoming Appointments */}
              {appointments.filter(a => a.status === 'scheduled').map(app => (
                <div key={app.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-2.4rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)', border: '4px solid var(--bg-main)' }}></div>
                  <div className="card" style={{ padding: '1.25rem', borderLeft: '4px solid var(--primary)', background: 'rgba(79, 70, 229, 0.03)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontWeight: '700', color: 'var(--primary)' }}>Upcoming Visit: Token #{app.token_id}</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{new Date(app.appointment_date).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Consultations */}
              {consultations.map(c => (
                <div key={c.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-2.4rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--primary)', border: '4px solid var(--bg-main)', opacity: 0.6 }}></div>
                  <div className="card" style={{ padding: '1.5rem', background: 'rgba(255, 255, 255, 0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase' }}>Clinical Assessment</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{new Date(c.timestamp).toLocaleDateString()}</span>
                    </div>
                    <h4 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>{c.diagnosis}</h4>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '1rem' }}>{c.symptoms}</p>
                    <div style={{ padding: '1rem', background: 'rgba(0,0,0,0.2)', borderRadius: '0.75rem', fontSize: '0.9rem', color: 'var(--text-primary)', border: '1px solid var(--border-light)' }}>
                      <strong>Physician Note:</strong> {c.clinical_notes}
                    </div>
                    <BlockchainHashTag hash={c.blockchain_hash} />
                    <VerifyBadge type="consultation" id={c.id} />
                  </div>
                </div>
              ))}

              {/* Lab Reports */}
              {labReports.map(report => (
                <div key={report.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-2.4rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--success)', border: '4px solid var(--bg-main)' }}></div>
                  <div className="card" style={{ padding: '1.5rem', background: 'rgba(16, 185, 129, 0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--success)', textTransform: 'uppercase' }}>Bio-Laboratory Result</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{new Date(report.date).toLocaleDateString()}</span>
                    </div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{report.test_name}</h4>
                    <div style={{ display: 'flex', gap: '2rem' }}>
                      <div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Analysis Result</p>
                        <p style={{ fontWeight: '700', color: 'var(--success)' }}>{typeof report.result === 'object' ? JSON.stringify(report.result) : report.result}</p>
                      </div>
                      <div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Technician</p>
                        <p style={{ color: 'var(--text-primary)' }}>{report.technician_name}</p>
                      </div>
                    </div>
                    <BlockchainHashTag hash={report.blockchain_hash} />
                    <VerifyBadge type="lab-report" id={report.id} />
                  </div>
                </div>
              ))}

              {/* Hospitalization History */}
              {inPatientHistory.map(ip => (
                <div key={ip.id} style={{ position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-2.4rem', top: '0.25rem', width: '12px', height: '12px', borderRadius: '50%', background: 'var(--secondary)', border: '4px solid var(--bg-main)' }}></div>
                  <div className="card" style={{ padding: '1.5rem', background: 'rgba(14, 165, 233, 0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--secondary)', textTransform: 'uppercase' }}>Ward Presence</span>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {new Date(ip.admission_date).toLocaleDateString()} - {ip.discharge_date ? new Date(ip.discharge_date).toLocaleDateString() : 'Active Admission'}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Clinical Location: {ip.room_number}</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}><strong>Management Strategy:</strong> {ip.treatment_plan}</p>
                    <BlockchainHashTag hash={ip.blockchain_hash} />
                  </div>
                </div>
              ))}

              {consultations.length === 0 && labReports.length === 0 && appointments.length === 0 && (
                <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                  Your secure health timeline is currently waiting for Clinical Data.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
