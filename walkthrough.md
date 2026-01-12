# Financial Report Parsing System - Walkthrough

## Overview
This system is designed to extract key financial data from PDF reports, utilizing a configurable template system. It supports intelligent parsing (simulated) and synchronization to Feishu.

## Key Features
- **PDF Upload**: Drag and drop financial reports.
- **Template Management**: Standard and Custom templates.
- **Bank Report Support**: Specialized template for bank financials with unit support (e.g., Million, %).
- **Data Preview**: Interactive preview of extracted data.
- **Feishu Sync**: Push data to Feishu Multi-dimensional Tables.

## 🚀 How to Run the Project

### 1. Backend (FastAPI)
The backend requires Python and must be started first.

**Location**: `backend/`

**Command**:
```powershell
cd backend
# Windows
py -m uvicorn main:app --reload

# macOS / Linux
./venv/bin/python3 -m uvicorn main:app --reload
```
### Or directly:
```bash
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```
*Note: Make sure your virtual environment is active or dependencies are installed.*

### 2. Frontend (Next.js)
The frontend is a React application built with Next.js.

**Location**: `frontend/`

**Command**:
```powershell
cd frontend
npm run dev
```

**Troubleshooting Frontend Startup**:
If you encounter a "Permission Denied" or security error regarding scripts, use this command to bypass the execution policy for the current session:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass -Force; npm run dev
```

**Access**: Open [http://localhost:3000](http://localhost:3000) in your browser.

## Recent Changes
- **Bank Template**: Added "Bank Financial Report" with fields like NPL Ratio and Capital Adequacy Ratio.
- **Unit Support**: Fields now support units (e.g., "million", "%") which are displayed in the extraction results.
- **Bug Fixes**: Resolved relative import issues in the backend and execution policy restrictions in the frontend.
