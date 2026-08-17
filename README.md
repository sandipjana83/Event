# ⛓️ QueueChain

**QueueChain** is a decentralized, transparent, and tamper-proof queue management system built on the **Stellar network** using **Soroban smart contracts**, **Next.js**, and **FastAPI**. It combines the cryptographic integrity of blockchain state management with off-chain predictive analytics to provide a seamless queuing experience.

## 🌐 Live Deployment
**Check out the live app here:** [https://queue-chain-five.vercel.app/](https://queue-chain-five.vercel.app/)

---

## 📸 Interface & Workflow

### 1. Landing Page & Wallet Integration
Users are greeted with a premium glassmorphism interface. They connect their **Freighter Wallet** to interact with the decentralized queue.
![Landing Page](assets/landing_page.png)

### 2. On-Chain Transaction & Real-Time Sync
When joining the queue, the user securely signs a Soroban smart contract transaction. The application automatically polls for their real-time queue position and fetches wait-time estimates from the backend.
![Successful Transaction](assets/successful_transaction.png)

---

## 🏗️ System Architecture

The project is divided into three core components:

1. **Soroban Smart Contract (Rust)**:
   - Resides in `/contracts/queue`.
   - Manages the absolute truth of the queue state: `NextTokenId`, `CurrentServingId`, and `UserToken(Address)`.
   - Operations: `join_queue`, `get_position`, `get_current_serving`, `call_next` (Admin), and `remove_from_queue` (Admin).

2. **Frontend App (Next.js + Tailwind CSS)**:
   - Resides in `/frontend`.
   - A highly responsive, modern dark-themed web application.
   - Utilizes `@stellar/stellar-sdk` and `@stellar/freighter-api` to read state via simulated transactions (gas-free reads) and sign state-mutating transactions.

3. **Predictive Backend (FastAPI + PostgreSQL via Supabase)**:
   - Resides in `/backend`.
   - Uses `psycopg2` to communicate with a persistent Supabase PostgreSQL database.
   - Exposes RESTful endpoints (e.g., `/api/estimate_wait`) to calculate anticipated wait times based on historical processing metrics, avoiding expensive on-chain logic.

---

## 🚀 Setup & Installation Guide

### Prerequisites
- [Node.js (v18+)](https://nodejs.org/)
- [Python 3.8+](https://www.python.org/)
- [Rust & Cargo](https://rustup.rs/)
- [Soroban CLI](https://developers.stellar.org/docs/tools/soroban-cli)
- [Freighter Wallet](https://freighter.app/) browser extension configured for **Testnet**.

### 1. Smart Contract Deployment
```bash
# Navigate to the contract folder
cd contracts/queue

# Build the contract
soroban contract build

# Generate an admin identity and deploy to testnet
soroban keys generate queue_admin
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/queue.wasm \
  --source queue_admin \
  --network testnet
```
*(Copy the resulting `CONTRACT_ID` for the environment files).*

### 2. Backend Setup
```bash
cd backend

# (Optional) Create a virtual environment
python -m venv venv
source venv/bin/activate  # Or `venv\Scripts\activate` on Windows

# Install dependencies
pip install -r requirements.txt

# Create .env file (see Environment Variables below)
# Start the server
uvicorn main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Create .env.local file (see Environment Variables below)
# Start the development server
npm run dev
```
Navigate to `http://localhost:3000` in your browser.

---

## 🔐 Environment Variables

You need to set up environment variables in both the `frontend` and `backend` directories. **Never commit your actual secret keys!**

### `frontend/.env.local`
```env
NEXT_PUBLIC_CONTRACT_ID="CALXJFTEF6PCGBGD7RR7RSEQKW6FL5HWYMPR6F2IJMUSKGOIM5DSZDJ7"
NEXT_PUBLIC_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
NEXT_PUBLIC_RPC_URL="https://soroban-testnet.stellar.org:443"
NEXT_PUBLIC_BACKEND_URL="http://localhost:8000" # Optional: For local development
```

### `backend/.env`
```env
CONTRACT_ID="CALXJFTEF6PCGBGD7RR7RSEQKW6FL5HWYMPR6F2IJMUSKGOIM5DSZDJ7"
NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
RPC_URL="https://soroban-testnet.stellar.org:443"
# Supabase Pooler URL (Transaction mode, port 6543)
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres"
```

---

## 🚀 Deployment (Vercel)

This project is configured for unified deployment on Vercel.
- The `vercel.json` file at the root routes `/api/*` traffic to the FastAPI Python backend and the rest to the Next.js frontend.
- When deploying to Vercel, ensure the **Root Directory** is set to `./` (not `frontend`).
- Add the required environment variables (including `DATABASE_URL`) in the Vercel dashboard.

*(Note: The `.soroban/` directory, which holds local CLI identities and secret keys, has been explicitly added to `.gitignore` to prevent credential leakage).*

---

## 🛡️ Security

This project employs multiple security measures:
- **Read-Only Simulations**: Fetches like `get_position` are simulated using dynamically generated dummy keypairs to prevent `accountId is invalid` errors and save gas.
- **Auth Checks**: State-mutating functions like `join_queue` enforce `user.require_auth()` via Soroban.
- **Git Ignore**: Thoroughly ignores `.env`, `.env.local`, `.soroban/`, and local database files.

---

## 📄 License
This project is open-source and available under the MIT License.
