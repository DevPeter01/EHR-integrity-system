import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Calendar, User, ClipboardList, Pill, CheckCircle, Shield, UserPlus, Activity } from 'lucide-react';

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [inPatients, setInPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [tab, setTab] = useState('appointments'); // 'appointments' or 'inpatients'
  
  // Form states
  const [diagnosis, setDiagnosis] = useState({ symptoms: '', diagnosis: '', notes: '', followUp: '' });
  const [prescription, setPrescription] = useState({ medName: '', dosage: '', duration: '', allergies: '' });
  const [admission, setAdmission] = useState({ patient_id: '', room: '', plan: '', surgery_records: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [appRes, ipRes] = await Promise.all([
        axios.get('http://localhost:8001/appointments/me', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('http://localhost:8001/in-patients/', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setAppointments(appRes.data);
      setInPatients(ipRes.data);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  const handleConsultation = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      
      const consultData = {
        appointment_id: selectedAppointment.id,
        symptoms: diagnosis.symptoms,
        diagnosis: diagnosis.diagnosis,
        clinical_notes: diagnosis.notes,
        follow_up_advice: diagnosis.followUp
      };
      
      const result = await axios.post('http://localhost:8001/consultations/', consultData, { headers });
      
      if (prescription.medName) {
        await axios.post('http://localhost:8001/prescriptions/', {
          patient_id: selectedAppointment.patient_id,
          doctor_id: selectedAppointment.doctor_id,
          medication_name: prescription.medName,
          dosage: prescription.dosage,
          duration: prescription.duration,
          allergies: prescription.allergies || null
        }, { headers });
      }
      
      alert(`Consultation Completed & Blockchain Anchored!\n\nBlockchain Hash:\n${result.data.blockchain_hash}`);
      setSelectedAppointment(null);
      setDiagnosis({ symptoms: '', diagnosis: '', notes: '', followUp: '' });
      setPrescription({ medName: '', dosage: '', duration: '', allergies: '' });
      fetchData();
    } catch (err) {
      alert('Error saving consultation');
    }
  };

  const handleAdmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const result = await axios.post('http://localhost:8001/in-patients/', {
        patient_id: parseInt(admission.patient_id),
        room_number: admission.room,
        treatment_plan: admission.plan,
        surgery_records: admission.surgery_records || null
      }, { headers: { Authorization: `Bearer ${token}` } });
      alert(`Patient Admitted to Ward\n\nBlockchain Hash:\n${result.data.blockchain_hash}`);
      setAdmission({ patient_id: '', room: '', plan: '', surgery_records: '' });
      fetchData();
    } catch (err) {
      alert('Admission failed');
    }
  };

  const handleDischarge = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`http://localhost:8001/in-patients/${id}/discharge`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Patient Discharged Successfully');
      fetchData();
    } catch (err) {
      alert('Discharge failed');
    }
  };

  if (loading) return <div style={{ padding: '3rem', color: 'var(--text-secondary)' }}>Syncing Clinical Data...</div>;

  return (
    <div className="animate-fade-in" id="dashboard">
      <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <ClipboardList size={40} color="var(--primary)" /> Clinical Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Manage consultations and clinical wards.</p>
        </div>
        <div style={{ 
          display: 'flex', 
          background: 'rgba(255,255,255,0.03)', 
          padding: '0.4rem', 
          borderRadius: '1rem',
          border: '1px solid var(--border-light)'
        }}>
          <button 
            style={{ 
              padding: '0.6rem 1.5rem', 
              borderRadius: '0.75rem', 
              border: 'none',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.3s',
              background: tab === 'appointments' ? 'var(--primary)' : 'transparent',
              color: tab === 'appointments' ? 'white' : 'var(--text-secondary)'
            }} 
            onClick={() => setTab('appointments')}
          >
            Out-Patient (OPD)
          </button>
          <button 
            style={{ 
              padding: '0.6rem 1.5rem', 
              borderRadius: '0.75rem', 
              border: 'none',
              cursor: 'pointer',
              fontWeight: '600',
              transition: 'all 0.3s',
              background: tab === 'inpatients' ? 'var(--primary)' : 'transparent',
              color: tab === 'inpatients' ? 'white' : 'var(--text-secondary)'
            }} 
            onClick={() => setTab('inpatients')}
          >
            In-Patient (Ward)
          </button>
        </div>
      </header>

      {tab === 'appointments' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2.5rem' }}>
          {/* Appointment Selection */}
          <div className="card" id="appointments">
            <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Calendar size={20} color="var(--primary)" /> Patient Queue
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Scheduled — clickable */}
              {appointments.filter(a => a.status === 'scheduled').map(app => (
                <div 
                  key={app.id} 
                  className="card"
                  style={{ 
                    padding: '1.25rem',
                    cursor: 'pointer',
                    background: selectedAppointment?.id === app.id ? 'rgba(79, 70, 229, 0.1)' : 'rgba(255, 255, 255, 0.02)',
                    borderColor: selectedAppointment?.id === app.id ? 'var(--primary)' : 'var(--border-light)',
                    transition: 'all 0.2s ease'
                  }}
                  onClick={() => setSelectedAppointment(app)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: '700', fontSize: '1.1rem' }}>Token #{app.token_id}</span>
                    <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '2rem', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', fontWeight: '600', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                      Pending
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Patient ID: {app.patient_id}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '600' }}>
                      {new Date(app.appointment_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </div>
              ))}

              {/* Completed — read-only with green badge */}
              {appointments.filter(a => a.status === 'completed').map(app => (
                <div 
                  key={app.id} 
                  className="card"
                  style={{ 
                    padding: '1.25rem',
                    opacity: 0.65,
                    background: 'rgba(16, 185, 129, 0.04)',
                    borderColor: 'rgba(16, 185, 129, 0.15)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: '700', fontSize: '1.1rem' }}>Token #{app.token_id}</span>
                    <span style={{ 
                      fontSize: '0.75rem', 
                      padding: '0.2rem 0.6rem', 
                      borderRadius: '2rem', 
                      background: 'rgba(16, 185, 129, 0.15)', 
                      color: 'var(--success)', 
                      fontWeight: '700',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem'
                    }}>
                      <CheckCircle size={12} /> Completed
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Patient ID: {app.patient_id}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {new Date(app.appointment_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                </div>
              ))}

              {appointments.length === 0 && <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No appointments assigned.</p>}
            </div>
          </div>

          {/* Consultation Area */}
          <div id="consultations" className="card" style={{ background: selectedAppointment ? 'var(--bg-card)' : 'rgba(255,255,255,0.01)', borderStyle: selectedAppointment ? 'solid' : 'dashed' }}>
            {!selectedAppointment ? (
              <div style={{ height: '400px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <ClipboardList size={64} style={{ opacity: 0.2, marginBottom: '1.5rem' }} />
                <p>Select a patient visit to start clinical recording</p>
              </div>
            ) : (
              <form onSubmit={handleConsultation} className="animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <h3 style={{ color: 'var(--text-primary)' }}>Recording: Token #{selectedAppointment.token_id}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Medical Assessment & Prescription Portal</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--success)', fontWeight: '600' }}>Blockchain Connectivity Active</div>
                    <button type="button" onClick={() => setSelectedAppointment(null)} style={{ background: 'none', border: 'none', color: 'var(--danger)', fontSize: '0.8rem', cursor: 'pointer', padding: '0.2rem' }}>Cancel</button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                  <section>
                    <h4 style={{ color: 'var(--primary)', marginBottom: '1.25rem', fontSize: '0.9rem', textTransform: 'uppercase' }}>Diagnosis Details</h4>
                    <div className="input-group">
                      <label>Presenting Symptoms</label>
                      <textarea rows="3" value={diagnosis.symptoms} onChange={e => setDiagnosis({...diagnosis, symptoms: e.target.value})} placeholder="Describe patient symptoms..." required />
                    </div>
                    <div className="input-group">
                      <label>Clinical Diagnosis</label>
                      <input type="text" value={diagnosis.diagnosis} onChange={e => setDiagnosis({...diagnosis, diagnosis: e.target.value})} placeholder="Primary diagnosis" required />
                    </div>
                    <div className="input-group">
                      <label>Extended Clinical Notes</label>
                      <textarea rows="4" value={diagnosis.notes} onChange={e => setDiagnosis({...diagnosis, notes: e.target.value})} placeholder="Internal clinical records..." />
                    </div>
                    <div className="input-group">
                      <label>Follow-up Advice</label>
                      <input type="text" value={diagnosis.followUp} onChange={e => setDiagnosis({...diagnosis, followUp: e.target.value})} placeholder="Next steps for patient" required />
                    </div>
                  </section>

                  <section>
                    <h4 style={{ color: 'var(--accent)', marginBottom: '1.25rem', fontSize: '0.9rem', textTransform: 'uppercase' }}>Prescription (Optional)</h4>
                    <div className="input-group">
                      <label>Pharmacy Formulation</label>
                      <input type="text" value={prescription.medName} onChange={e => setPrescription({...prescription, medName: e.target.value})} placeholder="Medicine name" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div className="input-group">
                        <label>Dosage Regimen</label>
                        <input type="text" value={prescription.dosage} onChange={e => setPrescription({...prescription, dosage: e.target.value})} placeholder="e.g. 500mg BID" />
                      </div>
                      <div className="input-group">
                        <label>Duration</label>
                        <input type="text" value={prescription.duration} onChange={e => setPrescription({...prescription, duration: e.target.value})} placeholder="e.g. 7 Days" />
                      </div>
                    </div>
                    <div className="input-group">
                      <label>Known Allergies</label>
                      <input type="text" value={prescription.allergies} onChange={e => setPrescription({...prescription, allergies: e.target.value})} placeholder="e.g. Penicillin, Sulfa" />
                    </div>
                    <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(79, 70, 229, 0.05)', borderRadius: '1rem', border: '1px dashed var(--primary)' }}>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                        <Shield size={14} color="var(--primary)" style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                        Saving will create a cryptographic hash of this record and anchor it to the blockchain ledger.
                      </p>
                    </div>
                  </section>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '2rem' }}>
                   Authorize & Sync Clinical Record
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '2.5rem' }}>
          {/* Admission Form */}
          <div className="card" id="inpatients">
            <h3 style={{ marginBottom: '2rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserPlus size={24} color="var(--primary)" /> Ward Admission
            </h3>
            <form onSubmit={handleAdmit} style={{ display: 'grid', gap: '1.5rem' }}>
              <div className="input-group">
                <label>Patient ID</label>
                <input type="number" value={admission.patient_id} onChange={e => setAdmission({...admission, patient_id: e.target.value})} placeholder="System Patient ID" required />
              </div>
              <div className="input-group">
                <label>Assigned Room / Ward</label>
                <input type="text" value={admission.room} onChange={e => setAdmission({...admission, room: e.target.value})} placeholder="e.g. Ward A, Room 302" required />
              </div>
              <div className="input-group">
                <label>Initial Clinical Plan</label>
                <textarea rows="4" value={admission.plan} onChange={e => setAdmission({...admission, plan: e.target.value})} placeholder="Outline treatment objectives..." required />
              </div>
              <div className="input-group">
                <label>Surgery Records (if applicable)</label>
                <textarea rows="3" value={admission.surgery_records} onChange={e => setAdmission({...admission, surgery_records: e.target.value})} placeholder="Details of any planned or completed surgical procedures..." />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                Execute Ward Admission
              </button>
            </form>
          </div>

          {/* Ward Management List */}
          <div className="card">
            <h3 style={{ marginBottom: '2rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={24} color="var(--primary)" /> Active Ward Records
            </h3>
            <table>
              <thead>
                <tr>
                  <th>Patient identity</th>
                  <th>Location</th>
                  <th>Status / Action</th>
                </tr>
              </thead>
              <tbody>
                {inPatients.map(ip => (
                  <tr key={ip.id}>
                    <td>
                      <div style={{ fontWeight: '600' }}>Patient #{ip.patient_id}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        Inbound: {new Date(ip.admission_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--success)' }}></div>
                        {ip.room_number}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button 
                        onClick={() => handleDischarge(ip.id)} 
                        className="btn btn-secondary"
                        style={{ padding: '0.4rem 1rem', fontSize: '0.85rem', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                      >
                        Authorize Discharge
                      </button>
                    </td>
                  </tr>
                ))}
                {inPatients.length === 0 && (
                  <tr>
                    <td colSpan="3" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
                      No patients currently active in ward
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
