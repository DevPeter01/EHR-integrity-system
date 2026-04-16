from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON, Boolean
from sqlalchemy.orm import relationship
from database import Base
import datetime

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String)  # admin, doctor, patient, lab
    is_active = Column(Boolean, default=True)

class Patient(Base):
    __tablename__ = "patients"
    id = Column(Integer, primary_key=True, index=True)
    upid = Column(String, unique=True, index=True)
    name = Column(String)
    age = Column(Integer)
    gender = Column(String)
    contact = Column(String)
    blood_group = Column(String)
    emergency_contact = Column(String)
    medical_history = Column(Text)  # Encrypted
    blockchain_address = Column(String)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    user = relationship("User")

class Doctor(Base):
    __tablename__ = "doctors"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    department = Column(String)
    specialization = Column(String)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    user = relationship("User")

class Appointment(Base):
    __tablename__ = "appointments"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    appointment_date = Column(DateTime)
    status = Column(String)  # scheduled, completed, cancelled
    token_id = Column(String)

class Consultation(Base):
    __tablename__ = "consultations"
    id = Column(Integer, primary_key=True, index=True)
    appointment_id = Column(Integer, ForeignKey("appointments.id"))
    symptoms = Column(Text)
    diagnosis = Column(Text)
    clinical_notes = Column(Text)
    follow_up_advice = Column(Text)
    blockchain_hash = Column(String)
    transaction_hash = Column(String)       # FIX-6: on-chain TX hash
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    appointment = relationship("Appointment")

class LabReport(Base):
    __tablename__ = "lab_reports"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    test_name = Column(String)
    result = Column(JSON)
    technician_name = Column(String)
    date = Column(DateTime, default=datetime.datetime.utcnow)
    blockchain_hash = Column(String)
    transaction_hash = Column(String)       # FIX-6: on-chain TX hash

class Prescription(Base):
    __tablename__ = "prescriptions"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    doctor_id = Column(Integer, ForeignKey("doctors.id"))
    medication_name = Column(String)
    dosage = Column(String)
    duration = Column(String)
    allergies = Column(Text)
    blockchain_hash = Column(String)
    transaction_hash = Column(String)       # FIX-6: on-chain TX hash
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

class InPatient(Base):
    __tablename__ = "in_patients"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    room_number = Column(String)
    admission_date = Column(DateTime, default=datetime.datetime.utcnow)
    discharge_date = Column(DateTime, nullable=True)
    treatment_plan = Column(Text)
    surgery_records = Column(Text)
    blockchain_hash = Column(String)
    transaction_hash = Column(String)       # FIX-6: on-chain TX hash

# FIX-5: Audit Trail
class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    action = Column(String)          # CREATE_CONSULTATION, VERIFY_RECORD, VIEW_PATIENT_DATA, etc.
    target_table = Column(String)    # consultations, lab_reports, prescriptions, etc.
    target_id = Column(Integer)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    ip_address = Column(String)
    details = Column(Text)           # JSON with context (e.g., verification result)
