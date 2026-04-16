from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from typing import List
from fastapi.middleware.cors import CORSMiddleware
import models, schemas, auth, database, blockchain
import uuid
import datetime
import json

app = FastAPI(title="EHR Blockchain System")

# Allow CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create tables
models.Base.metadata.create_all(bind=database.engine)

@app.on_event("startup")
async def startup_event():
    """Seed admin and migrate schema for existing databases."""
    from sqlalchemy import text, inspect
    db = database.SessionLocal()
    
    # Migrate: add transaction_hash columns to existing tables if missing
    try:
        inspector = inspect(database.engine)
        for table_name in ["consultations", "lab_reports", "prescriptions", "in_patients"]:
            try:
                columns = [col["name"] for col in inspector.get_columns(table_name)]
                if "transaction_hash" not in columns:
                    db.execute(text(f"ALTER TABLE {table_name} ADD COLUMN transaction_hash VARCHAR"))
                    print(f"MIGRATION: Added transaction_hash to {table_name}")
            except Exception:
                pass  # Table might not exist yet — create_all will handle it
        db.commit()
    except Exception as e:
        print(f"Migration check skipped: {e}")
    
    # Seed Admin if not exists
    admin = db.query(models.User).filter(models.User.username == "admin").first()
    if not admin:
        hashed_pass = auth.get_password_hash("admin123")
        db_admin = models.User(username="admin", hashed_password=hashed_pass, role="admin")
        db.add(db_admin)
        db.commit()
    db.close()


# ============================================================
# HELPER FUNCTIONS — FIX-4 (Ownership) + FIX-5 (Audit Trail)
# ============================================================

def check_patient_access(patient_id: int, current_user: models.User, db: Session):
    """FIX-4: Verify the requesting user has access to this patient's data.
    - Admin, Doctor, Lab: full access (needed for clinical workflows)
    - Patient: can only access their own records
    """
    if current_user.role in ["admin", "doctor", "lab"]:
        return  # Clinical staff need cross-patient access for their workflows
    if current_user.role == "patient":
        patient = db.query(models.Patient).filter(
            models.Patient.user_id == current_user.id
        ).first()
        if not patient or patient.id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: you can only view your own records"
            )
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")


def log_audit(db: Session, user_id: int, action: str, target_table: str, target_id: int, details: str = None):
    """FIX-5: Log an action to the audit trail."""
    try:
        audit = models.AuditLog(
            user_id=user_id,
            action=action,
            target_table=target_table,
            target_id=target_id,
            details=details
        )
        db.add(audit)
        db.commit()
    except Exception as e:
        print(f"WARNING: Audit log failed: {e}")
        db.rollback()


# ============================================================
# AUTH
# ============================================================

@app.post("/token", response_model=schemas.Token)
async def login_for_access_token(db: Session = Depends(database.get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.username, "role": user.role}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


# ============================================================
# PATIENT MODULE
# ============================================================

@app.post("/patients/", response_model=schemas.Patient)
async def create_patient(patient: schemas.PatientCreate, db: Session = Depends(database.get_db)):
    # Check if username already exists
    existing_user = db.query(models.User).filter(models.User.username == patient.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
        
    # Create user first
    hashed_pass = auth.get_password_hash(patient.password)
    db_user = models.User(username=patient.username, hashed_password=hashed_pass, role="patient")
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    # Create patient profile
    upid = f"PAT-{uuid.uuid4().hex[:8].upper()}"
    db_patient = models.Patient(
        upid=upid,
        name=patient.name,
        age=patient.age,
        gender=patient.gender,
        contact=patient.contact,
        blood_group=patient.blood_group,
        emergency_contact=patient.emergency_contact,
        medical_history=patient.medical_history,
        user_id=db_user.id
    )
    db.add(db_patient)
    db.commit()
    db.refresh(db_patient)
    
    log_audit(db, db_user.id, "REGISTER_PATIENT", "patients", db_patient.id)
    return db_patient

@app.get("/patients/", response_model=List[schemas.Patient])
async def list_patients(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.check_role(["admin", "doctor", "lab"]))):
    return db.query(models.Patient).all()

@app.get("/patients/me", response_model=schemas.Patient)
async def read_patient_me(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return patient


# ============================================================
# DOCTOR & ADMIN MODULE
# ============================================================

@app.post("/doctors/", response_model=schemas.Doctor)
async def create_doctor(
    doctor: schemas.DoctorCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["admin"]))
):
    # Check if username already exists
    existing_user = db.query(models.User).filter(models.User.username == doctor.username).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username already registered"
        )
        
    hashed_pass = auth.get_password_hash(doctor.password)
    db_user = models.User(username=doctor.username, hashed_password=hashed_pass, role="doctor")
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    db_doctor = models.Doctor(
        name=doctor.name,
        department=doctor.department,
        specialization=doctor.specialization,
        user_id=db_user.id
    )
    db.add(db_doctor)
    db.commit()
    db.refresh(db_doctor)
    
    log_audit(db, current_user.id, "CREATE_DOCTOR", "doctors", db_doctor.id)
    return db_doctor

@app.post("/lab-users/", response_model=schemas.User)
async def create_lab_user(
    user_data: schemas.LabUserCreate,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["admin"]))
):
    existing = db.query(models.User).filter(models.User.username == user_data.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_pass = auth.get_password_hash(user_data.password)
    db_user = models.User(username=user_data.username, hashed_password=hashed_pass, role="lab")
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    log_audit(db, current_user.id, "CREATE_LAB_USER", "users", db_user.id)
    return db_user

@app.get("/doctors/", response_model=List[schemas.Doctor])
async def list_doctors(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Doctor).all()


# ============================================================
# APPOINTMENT MODULE
# ============================================================

@app.post("/appointments/", response_model=schemas.Appointment)
async def create_appointment(
    appointment: schemas.AppointmentCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # FIX-4: If patient, verify they're booking for themselves
    if current_user.role == "patient":
        patient = db.query(models.Patient).filter(
            models.Patient.user_id == current_user.id
        ).first()
        if not patient or patient.id != appointment.patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only book appointments for yourself"
            )
    
    token_id = f"TKN-{uuid.uuid4().hex[:6].upper()}"
    db_appointment = models.Appointment(
        **appointment.dict(),
        token_id=token_id,
        status="scheduled"
    )
    db.add(db_appointment)
    db.commit()
    db.refresh(db_appointment)
    
    log_audit(db, current_user.id, "CREATE_APPOINTMENT", "appointments", db_appointment.id)
    return db_appointment

@app.get("/appointments/me", response_model=List[schemas.Appointment])
async def list_my_appointments(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role == "patient":
        patient = db.query(models.Patient).filter(models.Patient.user_id == current_user.id).first()
        return db.query(models.Appointment).filter(models.Appointment.patient_id == patient.id).all()
    elif current_user.role == "doctor":
        doctor = db.query(models.Doctor).filter(models.Doctor.user_id == current_user.id).first()
        return db.query(models.Appointment).filter(models.Appointment.doctor_id == doctor.id).all()
    return []


# ============================================================
# CONSULTATION MODULE — FIX-1, FIX-2, FIX-6
# ============================================================

@app.post("/consultations/", response_model=schemas.Consultation)
async def create_consultation(
    consultation: schemas.ConsultationCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["doctor"]))
):
    # Generate hash from record data
    record_hash = blockchain.hash_record(consultation.dict())
    
    # Save to DB first (need the auto-generated ID for blockchain record_id)
    db_consultation = models.Consultation(
        **consultation.dict(),
        blockchain_hash=record_hash
    )
    db.add(db_consultation)
    db.commit()
    db.refresh(db_consultation)
    
    # FIX-1 + FIX-6: Store hash on blockchain with unique record ID
    record_id = f"consultation-{db_consultation.id}"
    tx_hash = blockchain.store_on_blockchain(record_id, record_hash)
    if tx_hash:
        db_consultation.transaction_hash = tx_hash
        db.commit()
        db.refresh(db_consultation)
    
    log_audit(db, current_user.id, "CREATE_CONSULTATION", "consultations", db_consultation.id)
    
    # Mark the appointment as completed so the doctor can't redo it
    appointment = db.query(models.Appointment).filter(models.Appointment.id == consultation.appointment_id).first()
    if appointment:
        appointment.status = "completed"
        db.commit()
    
    return db_consultation

@app.get("/consultations/patient/{patient_id}", response_model=List[schemas.Consultation])
async def get_patient_consultations(patient_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # FIX-4: Ownership check
    check_patient_access(patient_id, current_user, db)
    
    return (
        db.query(models.Consultation)
        .join(models.Appointment, models.Consultation.appointment_id == models.Appointment.id)
        .filter(models.Appointment.patient_id == patient_id)
        .all()
    )


# ============================================================
# LAB MODULE — FIX-1, FIX-2, FIX-6
# ============================================================

@app.post("/lab-reports/", response_model=schemas.LabReport)
async def create_lab_report(
    report: schemas.LabReportCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["lab", "admin"]))
):
    record_hash = blockchain.hash_record(report.dict())
    
    db_report = models.LabReport(
        **report.dict(),
        blockchain_hash=record_hash
    )
    db.add(db_report)
    db.commit()
    db.refresh(db_report)
    
    # FIX-1 + FIX-6: Real blockchain storage
    record_id = f"labreport-{db_report.id}"
    tx_hash = blockchain.store_on_blockchain(record_id, record_hash)
    if tx_hash:
        db_report.transaction_hash = tx_hash
        db.commit()
        db.refresh(db_report)
    
    log_audit(db, current_user.id, "CREATE_LAB_REPORT", "lab_reports", db_report.id)
    return db_report

@app.get("/lab-reports/patient/{patient_id}", response_model=List[schemas.LabReport])
async def get_patient_lab_reports(patient_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # FIX-4: Ownership check
    check_patient_access(patient_id, current_user, db)
    return db.query(models.LabReport).filter(models.LabReport.patient_id == patient_id).all()


# ============================================================
# PRESCRIPTION MODULE — FIX-1, FIX-2, FIX-6
# ============================================================

@app.post("/prescriptions/", response_model=schemas.Prescription)
async def create_prescription(
    prescription: schemas.PrescriptionCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["doctor"]))
):
    record_hash = blockchain.hash_record(prescription.dict())
    
    db_prescription = models.Prescription(
        **prescription.dict(),
        blockchain_hash=record_hash
    )
    db.add(db_prescription)
    db.commit()
    db.refresh(db_prescription)
    
    # FIX-1 + FIX-6: Real blockchain storage
    record_id = f"prescription-{db_prescription.id}"
    tx_hash = blockchain.store_on_blockchain(record_id, record_hash)
    if tx_hash:
        db_prescription.transaction_hash = tx_hash
        db.commit()
        db.refresh(db_prescription)
    
    log_audit(db, current_user.id, "CREATE_PRESCRIPTION", "prescriptions", db_prescription.id)
    return db_prescription

@app.get("/prescriptions/patient/{patient_id}", response_model=List[schemas.Prescription])
async def get_patient_prescriptions(patient_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # FIX-4: Ownership check
    check_patient_access(patient_id, current_user, db)
    return db.query(models.Prescription).filter(models.Prescription.patient_id == patient_id).all()


# ============================================================
# IN-PATIENT MODULE — FIX-1, FIX-6
# ============================================================

@app.post("/in-patients/", response_model=schemas.InPatient)
async def admit_patient(
    admission: schemas.InPatientCreate, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["doctor", "admin"]))
):
    record_hash = blockchain.hash_record(admission.dict())
    
    db_admission = models.InPatient(
        **admission.dict(),
        blockchain_hash=record_hash
    )
    db.add(db_admission)
    db.commit()
    db.refresh(db_admission)
    
    # FIX-1 + FIX-6: Real blockchain storage
    record_id = f"inpatient-{db_admission.id}"
    tx_hash = blockchain.store_on_blockchain(record_id, record_hash)
    if tx_hash:
        db_admission.transaction_hash = tx_hash
        db.commit()
        db.refresh(db_admission)
    
    log_audit(db, current_user.id, "ADMIT_PATIENT", "in_patients", db_admission.id)
    return db_admission

@app.get("/in-patients/", response_model=List[schemas.InPatient])
async def list_active_in_patients(db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # List those not yet discharged
    return db.query(models.InPatient).filter(models.InPatient.discharge_date == None).all()

@app.get("/in-patients/patient/{patient_id}", response_model=List[schemas.InPatient])
async def get_patient_in_patient_history(patient_id: int, db: Session = Depends(database.get_db), current_user: models.User = Depends(auth.get_current_user)):
    # FIX-4: Ownership check
    check_patient_access(patient_id, current_user, db)
    return db.query(models.InPatient).filter(models.InPatient.patient_id == patient_id).all()

@app.put("/in-patients/{admission_id}/discharge", response_model=schemas.InPatient)
async def discharge_patient(
    admission_id: int, 
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["doctor", "admin"]))
):
    db_admission = db.query(models.InPatient).filter(models.InPatient.id == admission_id).first()
    if not db_admission:
        raise HTTPException(status_code=404, detail="Admission record not found")
    
    db_admission.discharge_date = datetime.datetime.utcnow()
    db.commit()
    db.refresh(db_admission)
    
    log_audit(db, current_user.id, "DISCHARGE_PATIENT", "in_patients", admission_id)
    return db_admission


# ============================================================
# TAMPER DETECTION / VERIFICATION MODULE — FIX-2
# Now compares DB hash vs BLOCKCHAIN hash (not DB vs DB)
# ============================================================

@app.get("/verify/consultation/{consultation_id}")
async def verify_consultation(
    consultation_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    record = db.query(models.Consultation).filter(models.Consultation.id == consultation_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record_data = {
        "appointment_id": record.appointment_id,
        "symptoms": record.symptoms,
        "diagnosis": record.diagnosis,
        "clinical_notes": record.clinical_notes,
        "follow_up_advice": record.follow_up_advice
    }
    current_hash = blockchain.hash_record(record_data)
    
    # FIX-2: Compare with BLOCKCHAIN, not with DB column
    record_id = f"consultation-{consultation_id}"
    blockchain_hash = blockchain.get_blockchain_hash(record_id)
    
    if blockchain_hash is not None:
        is_valid = (current_hash == blockchain_hash)
        verification_source = "blockchain"
        stored_hash = blockchain_hash
    else:
        # Fallback: compare with DB hash (less secure, but works offline)
        is_valid = (current_hash == record.blockchain_hash)
        verification_source = "database_fallback"
        stored_hash = record.blockchain_hash
    
    log_audit(db, current_user.id, "VERIFY_CONSULTATION", "consultations", consultation_id,
              json.dumps({"status": "VERIFIED" if is_valid else "TAMPERED", "source": verification_source}))
    
    return {
        "record_id": consultation_id,
        "record_type": "consultation",
        "stored_hash": stored_hash,
        "computed_hash": current_hash,
        "is_tampered": not is_valid,
        "status": "VERIFIED" if is_valid else "TAMPERED",
        "verification_source": verification_source
    }

@app.get("/verify/lab-report/{report_id}")
async def verify_lab_report(
    report_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    record = db.query(models.LabReport).filter(models.LabReport.id == report_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record_data = {
        "patient_id": record.patient_id,
        "test_name": record.test_name,
        "result": record.result,
        "technician_name": record.technician_name
    }
    current_hash = blockchain.hash_record(record_data)
    
    # FIX-2: Compare with BLOCKCHAIN
    record_id_str = f"labreport-{report_id}"
    blockchain_hash = blockchain.get_blockchain_hash(record_id_str)
    
    if blockchain_hash is not None:
        is_valid = (current_hash == blockchain_hash)
        verification_source = "blockchain"
        stored_hash = blockchain_hash
    else:
        is_valid = (current_hash == record.blockchain_hash)
        verification_source = "database_fallback"
        stored_hash = record.blockchain_hash
    
    log_audit(db, current_user.id, "VERIFY_LAB_REPORT", "lab_reports", report_id,
              json.dumps({"status": "VERIFIED" if is_valid else "TAMPERED", "source": verification_source}))
    
    return {
        "record_id": report_id,
        "record_type": "lab_report",
        "stored_hash": stored_hash,
        "computed_hash": current_hash,
        "is_tampered": not is_valid,
        "status": "VERIFIED" if is_valid else "TAMPERED",
        "verification_source": verification_source
    }

@app.get("/verify/prescription/{prescription_id}")
async def verify_prescription(
    prescription_id: int,
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    record = db.query(models.Prescription).filter(models.Prescription.id == prescription_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record_data = {
        "patient_id": record.patient_id,
        "doctor_id": record.doctor_id,
        "medication_name": record.medication_name,
        "dosage": record.dosage,
        "duration": record.duration,
        "allergies": record.allergies
    }
    current_hash = blockchain.hash_record(record_data)
    
    # FIX-2: Compare with BLOCKCHAIN
    record_id_str = f"prescription-{prescription_id}"
    blockchain_hash = blockchain.get_blockchain_hash(record_id_str)
    
    if blockchain_hash is not None:
        is_valid = (current_hash == blockchain_hash)
        verification_source = "blockchain"
        stored_hash = blockchain_hash
    else:
        is_valid = (current_hash == record.blockchain_hash)
        verification_source = "database_fallback"
        stored_hash = record.blockchain_hash
    
    log_audit(db, current_user.id, "VERIFY_PRESCRIPTION", "prescriptions", prescription_id,
              json.dumps({"status": "VERIFIED" if is_valid else "TAMPERED", "source": verification_source}))
    
    return {
        "record_id": prescription_id,
        "record_type": "prescription",
        "stored_hash": stored_hash,
        "computed_hash": current_hash,
        "is_tampered": not is_valid,
        "status": "VERIFIED" if is_valid else "TAMPERED",
        "verification_source": verification_source
    }


# ============================================================
# AUDIT LOG ENDPOINT — FIX-5
# ============================================================

@app.get("/audit-logs/", response_model=List[schemas.AuditLog])
async def list_audit_logs(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.check_role(["admin"]))
):
    """Admin-only endpoint to view the full audit trail."""
    return db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).limit(200).all()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
