import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, ClipboardList, FlaskConical, Pill, Settings, LogOut, Shield, FileText, BedDouble } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, section: 'dashboard', roles: ['admin', 'doctor', 'patient', 'lab'] },
    { name: 'Patients', icon: <Users size={20} />, section: 'patients', roles: ['admin', 'doctor'] },
    { name: 'Appointments', icon: <Calendar size={20} />, section: 'appointments', roles: ['doctor', 'patient'] },
    { name: 'Consultations', icon: <ClipboardList size={20} />, section: 'consultations', roles: ['doctor'] },
    { name: 'Prescriptions', icon: <Pill size={20} />, section: 'prescriptions', roles: ['doctor', 'patient'] },
    { name: 'Lab Reports', icon: <FlaskConical size={20} />, section: 'lab-reports', roles: ['lab', 'patient'] },
    { name: 'In-Patients', icon: <BedDouble size={20} />, section: 'inpatients', roles: ['doctor', 'admin'] },
    { name: 'Settings', icon: <Settings size={20} />, section: 'settings', roles: ['admin'] },
  ];

  const filteredMenu = menuItems.filter(item => item.roles.includes(user?.role));

  const handleMenuClick = (section) => {
    // Navigate to home first (if not already there)
    navigate('/');
    // Then scroll to the section after a short delay for render
    setTimeout(() => {
      const el = document.getElementById(section);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  return (
    <div className="sidebar" style={{ 
      background: 'var(--bg-main)', 
      borderRight: '1px solid var(--border-light)',
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      overflow: 'hidden'
    }}>
      <div style={{ marginBottom: '2rem', cursor: 'pointer' }} onClick={() => navigate('/')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ 
            width: '40px', 
            height: '40px', 
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
            borderRadius: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px var(--primary-glow)'
          }}>
            <Shield color="white" size={20} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700', letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
            MedChain
          </h2>
        </div>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1, overflowY: 'auto' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Main Menu</p>
        {filteredMenu.map(item => (
          <div 
            key={item.name}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '1rem', 
              padding: '0.75rem 1rem', 
              borderRadius: '0.75rem',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              background: 'rgba(255, 255, 255, 0.05)',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }}
            onMouseOver={e => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              e.currentTarget.style.transform = 'translateX(4px)';
            }}
            onMouseOut={e => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
            onClick={() => handleMenuClick(item.section)}
          >
            <div style={{ color: 'var(--primary)' }}>{item.icon}</div>
            <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{item.name}</span>
          </div>
        ))}
      </nav>

      <div style={{ marginTop: 'auto', paddingTop: '1rem' }}>
        <div style={{ padding: '1rem', background: 'var(--bg-glass)', borderRadius: '1rem', marginBottom: '1rem' }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Logged in as</p>
          <p style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-primary)' }}>{user?.username}</p>
          <p style={{ fontSize: '0.85rem', color: 'var(--primary)', textTransform: 'capitalize' }}>{user?.role}</p>
        </div>

        <div 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '1rem', 
            padding: '0.875rem 1rem', 
            borderRadius: '0.75rem',
            cursor: 'pointer',
            color: 'var(--danger)',
            background: 'rgba(239, 68, 68, 0.05)',
            transition: 'all 0.3s ease'
          }}
          onMouseOver={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
          onMouseOut={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)'}
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span style={{ fontWeight: 600 }}>Sign Out</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
