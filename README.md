# CareDesk – Patient Admission Management

CareDesk is a patient admission management app for recording admissions, updating patient details, and tracking discharges. It includes an analytics dashboard and is a demonstration using fictional patient data.

## Live Application

- **[Open CareDesk](https://care-desk-jade.vercel.app/)**
- Backend API: [https://caredesk-backend-881f.onrender.com](https://caredesk-backend-881f.onrender.com)
- Backend health: [https://caredesk-backend-881f.onrender.com/api/health](https://caredesk-backend-881f.onrender.com/api/health)

## Features

- Dashboard with patient totals, status distribution, ward counts, and seven-day admission trends
- Recent admissions list
- Add, edit, discharge, and delete patient records
- Search by patient name and filter by ward, department, and doctor
- Responsive patient management interface

## Technology Stack

| Area | Technology |
| --- | --- |
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python Flask |
| Database | MongoDB Atlas |
| Database driver | PyMongo |
| Charts | Recharts |
| Frontend hosting | Vercel |
| Backend hosting | Render |

## Run Locally

1. Clone the repository and enter the project folder:

   ```powershell
   git clone https://github.com/LIKHITHT355/CareDesk.git
   cd CareDesk
   ```

2. Create and activate a Python virtual environment, then install backend dependencies:

   ```powershell
   py -m venv backend\.venv
   .\backend\.venv\Scripts\Activate.ps1
   python -m pip install -r backend\requirements.txt
   ```

3. Create `backend\.env` from the example and add your MongoDB Atlas URI:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Example configuration (replace the placeholder with your private connection URI):

   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>/<database>
   DB_NAME=caredesk
   PORT=5000
   FRONTEND_URL=http://localhost:5173
   ```

4. Start the Flask backend from the project folder:

   ```powershell
   python backend\app.py
   ```

5. Open a separate PowerShell terminal, enter the frontend folder, install packages, and start Vite:

   ```powershell
   cd CareDesk\frontend
   npm install
   npm run dev
   ```

   Local URLs: frontend at [http://localhost:5173](http://localhost:5173), backend at [http://localhost:5000](http://localhost:5000).

To optionally add fictional demo records, configure the backend connection first, then run `python backend\seed_data.py` from the project folder. The script skips generated names already in the database and does not remove existing records.

## Screenshots

Desktop and mobile screenshots from the running application:

![CareDesk analytics dashboard](screenshots/Screenshot%202026-12-16%20185517.png)

![CareDesk patient management](screenshots/Screenshot%202026-12-16%20185251.png)

![CareDesk mobile dashboard](screenshots/Screenshot%202026-12-16%20185917.png)

![CareDesk mobile patient management](screenshots/Screenshot%202026-12-16%20190020.png)

## Author

**Likhith T**
GitHub: [LIKHITHT355](https://github.com/LIKHITHT355)
