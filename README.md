# SecureVault - Secure Permission-Based PDF File Locker

SecureVault is a robust web application built with a React frontend and Flask backend, leveraging MySQL, JWT authentication, and AES-256 (Fernet) encryption to provide a highly secure environment for storing, managing, and accessing PDF documents. 

It was built exactly according to the provided PRD.

## Tech Stack
* **Frontend**: React (Vite), React Router v6, TailwindCSS, Axios, React-PDF, React Dropzone, React Hot Toast
* **Backend**: Python (Flask), Flask-SQLAlchemy, Flask-JWT-Extended, Cryptography (Fernet), Flask-Limiter, PyMySQL

## 1. Setup Environment

### System Requirements
* Python 3.10+
* Node.js 18+
* MySQL 8+

Create a root directory for the project:
```bash
mkdir SecureVault
cd SecureVault
```

## 2. Backend Setup (`securevault-backend`)

### Basic setup
1. Navigate to the backend directory: `cd securevault-backend`
2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

### Database & Environment
1. Start your local MySQL server and create a database named `securevault`.
2. Copy `.env.example` to `.env`.
3. Fill in the `.env` variables. **Crucially, generate your FERNET_KEY**:
   ```bash
   python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```
   Paste the output base64 string into `FERNET_KEY=` in `.env`.
4. Run the schema script to create the tables:
   ```bash
   mysql -u root -p securevault < schema.sql
   ```
   *(Ensure you create at least one `admin` user manually in the DB to login first, using `werkzeug.security.generate_password_hash` to hash the password).*

### Run the Backend Server
```bash
python run.py
```
The server will start on `http://127.0.0.1:5000`.

## 3. Frontend Setup (`securevault-frontend`)

1. Navigate to the frontend directory: `cd securevault-frontend`
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
The frontend will start on `http://localhost:5173`.

## 4. Usage Rules
* **Login**: The login mechanism enforces a 5 attempt / 15-minute lock.
* **Encryption**: Files uploaded by Admins are immediately encrypted via AES-256 before disk allocation. Decryption occurs purely in-memory when viewing/downloading. Raw file paths are never exposed.
* **Access Control**: Users must have explicit explicit permissions recorded in the DB to interact with any record.
