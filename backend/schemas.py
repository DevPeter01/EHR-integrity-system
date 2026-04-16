from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class UserBase(BaseModel):
    username: str
    role: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    is_active: bool
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

class LabUserCreate(BaseModel):
    username: str
    password: str

class PatientBase(BaseModel):
    name: str
    age: int
    gender: str
    contact: str
    blood_group: str
    emergency_contact: str
    medical_history: str

class PatientCreate(PatientBase):
    username: str
    password: str

class Patient(PatientBase):
    id: int
    upid: str
    blockchain_address: Optional[str] = None
    model_config = {"from_attributes": True}

class AppointmentBase(BaseModel):
    patient_id: int
    doctor_id: int
    appointment_date: datetime

class AppointmentCreate(AppointmentBase):
    pass

class Appointment(AppointmentBase):
    id: int
    status: str
    token_id: str
    model_config = {"from_attributes": True}

class ConsultationBase(BaseModel):
    appointment_id: int
    symptoms: str
    diagnosis: str
    clinical_notes: str
    follow_up_advice: str

class ConsultationCreate(ConsultationBase):
    pass

class Consultation(ConsultationBase):
    id: int
    blockchain_hash: str
    transaction_hash: Optional[str] = None    # FIX-6
    timestamp: datetime
    model_config = {"from_attributes": True}

class LabReportBase(BaseModel):
    patient_id: int
    test_name: str
    result: dict
    technician_name: str

class LabReportCreate(LabReportBase):
    pass

class LabReport(LabReportBase):
    id: int
    date: datetime
    blockchain_hash: str
    transaction_hash: Optional[str] = None    # FIX-6
    model_config = {"from_attributes": True}

class PrescriptionBase(BaseModel):
    patient_id: int
    doctor_id: int
    medication_name: str
    dosage: str
    duration: str
    allergies: Optional[str] = None

class PrescriptionCreate(PrescriptionBase):
    pass

class Prescription(PrescriptionBase):
    id: int
    timestamp: datetime
    blockchain_hash: str
    transaction_hash: Optional[str] = None    # FIX-6
    model_config = {"from_attributes": True}

class DoctorBase(BaseModel):
    name: str
    department: str
    specialization: str

class DoctorCreate(DoctorBase):
    username: str
    password: str

class Doctor(DoctorBase):
    id: int
    user_id: int
    model_config = {"from_attributes": True}

class InPatientBase(BaseModel):
    patient_id: int
    room_number: str
    treatment_plan: str
    surgery_records: Optional[str] = None

class InPatientCreate(InPatientBase):
    pass

class InPatient(InPatientBase):
    id: int
    admission_date: datetime
    discharge_date: Optional[datetime] = None
    blockchain_hash: str
    transaction_hash: Optional[str] = None    # FIX-6
    model_config = {"from_attributes": True}

# FIX-5: Audit Trail schema
class AuditLog(BaseModel):
    id: int
    user_id: int
    action: str
    target_table: str
    target_id: int
    timestamp: datetime
    ip_address: Optional[str] = None
    details: Optional[str] = None
    model_config = {"from_attributes": True}
