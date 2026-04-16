# 🏥 MedChain — Blockchain-Secured Electronic Health Records

A hybrid EHR system using **FastAPI**, **SQLite**, **React (Vite)**, and **Ethereum Smart Contracts (Ganache)** to ensure medical records are tamper-proof and verifiable on-chain.

---

## 📋 Prerequisites

Make sure the following are installed on your system before starting:

| Tool | Version | Purpose |
|------|---------|---------|
| **Python** | 3.10+ | Backend runtime |
| **Node.js** | 18+ | Frontend runtime |
| **Ganache** | Desktop or CLI | Local Ethereum blockchain |

---

## 🚀 How to Run the Project (Step by Step)

### Step 1 — Start Ganache (Blockchain)

Open **Ganache Desktop App** and click **"Quickstart"**.  
Make sure it is running on **`http://127.0.0.1:7545`** (this is the default).

> If using Ganache CLI instead:
> ```bash
> npx ganache --port 7545
> ```

---

### Step 2 — Set Up the Backend

Open a terminal and navigate to the `backend` folder:

```bash
cd backend
```

**2a. Create a virtual environment (first time only):**
```bash
python -m venv venv
```

**2b. Activate the virtual environment:**

- **Windows:**
  ```bash
  .\venv\Scripts\activate
  ```
- **Mac/Linux:**
  ```bash
  source venv/bin/activate
  ```

**2c. Install dependencies (first time only):**
```bash
pip install fastapi uvicorn sqlalchemy python-jose bcrypt python-multipart web3 py-solc-x
```

---

### Step 3 — Deploy the Smart Contract

With Ganache running and the virtual environment active, run:

```bash
python deploy_contract.py
```

You should see output like:
```
Compiling EHRRegistry.sol...
Contract deployed at: 0x...
DEPLOYMENT COMPLETE!
```

> ⚠️ **This must be done once every time you restart Ganache**, because Ganache resets its blockchain state on restart.

---

### Step 4 — Start the Backend Server

```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8001
```

> Leave this terminal running. Open a new terminal for the next step.

---

### Step 5 — Set Up and Start the Frontend

Open a **new terminal** and navigate to the `frontend` folder:

```bash
cd frontend
```

**5a. Install dependencies (first time only):**
```bash
npm install
```

**5b. Start the development server:**
```bash
npm run dev
```

You should see:
```
VITE ready
➜  Local: http://localhost:5173/
```

---

### Step 6 — Open the Application

Open your browser and go to:

```
http://localhost:5173
```

You will see the **MedChain Portal** login page with three portal options: **Admin**, **Doctor**, and **Patient**.

---

## 👤 Default Login Credentials

| Role | Username | Password | Notes |
|------|----------|----------|-------|
| **Admin** | `admin` | `admin123` | Pre-seeded. Use this to create Doctor and Lab accounts. |
| **Doctor** | *(created by Admin)* | *(set by Admin)* | Admin must create this first. |
| **Patient** | *(self-register)* | *(self-set)* | Click "Create Secure Identity" on login page. |
| **Lab Tech** | *(created by Admin)* | *(set by Admin)* | Admin must create this first. |

---

## 🔄 Complete Usage Workflow

### 1. Admin Setup
1. Login as **Admin** (`admin` / `admin123`).
2. Create a **Doctor** account using the "Onboard Doctor" form.
3. Create a **Lab Technician** account using the "Onboard Lab Technician" form.
4. Sign Out.

### 2. Patient Registration
1. On the login page, click **"Create Secure Identity"**.
2. Fill in patient details and register.
3. Note your **UPID** (e.g., `PAT-A1B2C3D4`) — this is your blockchain patient ID.

### 3. Book Appointment
1. Login as **Patient**.
2. Use the **"Book Assessment"** form to select a doctor and date.
3. An appointment token is created.

### 4. Doctor Consultation
1. Login as **Doctor**.
2. See the patient in the **Patient Queue** with a "Pending" badge.
3. Click on the patient → fill in Diagnosis, Symptoms, and Prescription.
4. Submit — the record is **hashed and anchored to the blockchain**.
5. The appointment status changes to **"✓ Completed"** (cannot be redone).

### 5. Verify Blockchain Integrity
1. Login as **Patient**.
2. In the Medical Journey Timeline, click **"Verify Integrity"** on any record.
3. The system compares the database hash against the **blockchain hash**.
4. A green **"VERIFIED"** badge confirms the record is untampered.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, SQLAlchemy, SQLite |
| Auth | JWT (python-jose), bcrypt |
| Blockchain | Solidity (EHRRegistry.sol), Web3.py, Ganache |
| Frontend | React 18, Vite, Axios, Lucide-React |

---

## 📁 Project Structure

```
Karthi/
├── backend/
│   ├── main.py              # FastAPI routes & business logic
│   ├── models.py            # SQLAlchemy database models
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── auth.py              # JWT & bcrypt authentication
│   ├── blockchain.py        # Web3.py smart contract interaction
│   ├── database.py          # SQLite engine & session
│   ├── deploy_contract.py   # Contract compilation & deployment
│   └── EHRRegistry_abi.json # Generated after deployment
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── components/Sidebar.jsx
│   │   └── pages/
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── AdminDashboard.jsx
│   │       ├── DoctorDashboard.jsx
│   │       ├── PatientDashboard.jsx
│   │       └── LabDashboard.jsx
├── EHRRegistry.sol          # Solidity smart contract
├── WORKING.md               # Detailed usage guide
└── README.md                # This file
```

---

## 🛡️ Security Features

- **SHA-256 Hashing** — Every clinical record is hashed deterministically.
- **Smart Contract Anchoring** — Hashes are stored immutably on the Ethereum blockchain.
- **Integrity Verification** — Detects database tampering by comparing DB records against on-chain hashes.
- **Role-Based Access Control (RBAC)** — Patients can only see their own records.
- **Audit Trail** — All critical actions are logged with timestamps and user info.

---

## ❓ Troubleshooting

| Problem | Solution |
|---------|----------|
| Backend won't start | Make sure the virtual environment is activated and all dependencies are installed. |
| "Cannot connect to server" | Ensure the backend is running on port 8001. |
| Contract deployment fails | Make sure Ganache is running on port 7545 before deploying. |
| "Verification source: database_fallback" | Ganache is not running. Start Ganache and redeploy the contract. |
| Login fails for Doctor/Patient | These accounts must be created first (Doctor by Admin, Patient by self-registration). |
