# 🏥 MedChain EHR — Working Guide

This document explains how to use the **MedChain Electronic Health Records** portal and demonstrates its hybrid Blockchain-Database features.

---

## 🚀 1. Setup & Startup

Before using the portal, ensure all components are running:

1.  **Blockchain**: Open **Ganache** and ensure it's listening on `http://127.0.0.1:7545`.
2.  **Backend**: 
    ```bash
    cd backend
    .\venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8001
    ```
3.  **Frontend**:
    ```bash
    cd frontend
    npm run dev
    ```
    *(Open the URL shown, e.g., http://localhost:5173)*

---

## 👥 2. User Roles & Login

| Role | Username | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Create Doctors and Lab Technicians. |
| **Patient** | *Register New* | *Self-set* | Book appointments, view records, verify integrity. |
| **Doctor** | *Created by Admin* | *Set by Admin* | Add diagnosis, prescriptions, admit patients. |
| **Lab** | *Created by Admin* | *Set by Admin* | Upload lab test results. |

---

## 🔄 3. Typical System Workflow

Follow these steps to see the full system in action:

### Step 1: Admin Onboarding
1.  Login as **Admin** (`admin` / `admin123`).
2.  Go to the **Doctor** tab and create a new Doctor account.
3.  Go to the **Lab** tab and create a new Lab Technician account.
4.  Logout.

### Step 2: Patient Registration & Booking
1.  Click **"Create Secure Identity"** on the login page.
2.  Register a new Patient. Note your **UPID** (e.g., `PAT-A1B2C3D4`) on the dashboard.
3.  Go to **"Book Appointment"**, select a doctor, and pick a date.
4.  Logout.

### Step 3: Doctor Consultation
1.  Login as the **Doctor** you created.
2.  View your **Appointments**. Locate the patient's appointment.
3.  Click **"Add Consultation"**. 
4.  Enter Symptoms, Diagnosis, and Clinical Notes.
5.  **Submit**. You will see a "Blockchain Hash" generated. This data is now anchored to Ganache.
6.  Logout.

### Step 4: Patient Verification (The Blockchain Magic)
1.  Login as the **Patient**.
2.  Locate the Consultation in your **Past Records**.
3.  Click the **"Verify Integrity"** button.
4.  The system will show **"VERIFIED"** with a green badge. 
    - This confirms the data in the database matches the **tamper-proof hash** stored on the blockchain.

---

## 🛡️ 4. Key Security Features

### 🔗 Blockchain Anchoring
Every time a Doctor or Lab Tech submits a record, the system:
1.  Creates a **SHA-256 Hash** of the clinical data.
2.  Sends that hash to the `EHRRegistry` smart contract on **Ganache**.
3.  Stores the **Transaction Hash** for full traceability.

### 🕵️ Audit Trail
The Admin can view the **Audit Logs** to see:
- Who accessed which record.
- When verification was performed.
- Every login and data modification event.

### 🛂 Role-Based Access (RBAC)
- Doctors can see all patients but only add records for their department.
- Patients are strictly forbidden from seeing other patients' records.
- Lab Techs can only see records relevant to their tests.

---

## ❓ Troubleshooting

- **"Tampered" Status?**: This happens if the database was manually edited or the blockchain anchoring failed.
- **Backend Connection Error?**: Ensure Python `uvicorn` is running on port 8001.
- **Blockchain Mismatch?**: Ensure Ganache was running *before* you submitted the record.
