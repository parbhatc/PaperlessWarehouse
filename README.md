# Paperless Warehouse

An internal warehouse app built to replace handwritten logs. It digitizes **attendance** (clock in/out) and **inspection records** (LP scan, good/bad parts) so teams can log data quickly and export it for reporting—no more paper stacks or manual transcription.

---

## Why This App

In a warehouse, logging attendance and inspection data by hand is slow, error-prone, and hard to search or share. This app lets staff:

- Log clock in/out and inspection results in one place
- View and edit records in clear tables
- **Download records as CSV** for use in spreadsheets or other tools
- Use it on a phone or tablet on the floor

---

## Features

| Area | Description |
|------|-------------|
| **Attendance** | Multiple clock-in/clock-out entries per day. Total hours in plain language (e.g. *2 hours 30 mins*). Add, edit, delete. **Download today’s events as CSV.** |
| **Employees** | Add, edit, delete employees (ID + name). Used in Attendance and as inspector in Inspection. |
| **Projects** | Add, edit, delete projects. Optional when creating inspection records. |
| **Inspection Records** | Log inspector, date, project, part number, LP (scan or type), good/bad parts. Reuse date and part number for the next record. Edit or delete. **Download records as CSV.** |
| **Export** | One-click CSV export for attendance (today’s events) and inspection records. |
| **Mobile** | Responsive layout, large touch targets, works on phones and tablets. |

---

## Tech Stack

| Layer | Stack |
|-------|--------|
| Backend | Node.js, Express, SQLite |
| Frontend | React, Vite, Tailwind CSS |
| Scanner | html5-qrcode (LP/QR scan) |

---

## Getting Started

**Prerequisites:** Node.js (v18+) and npm.

1. **Clone and enter the project**

   ```bash
   git clone https://github.com/YOUR_USERNAME/PaperlessWarehouse.git
   cd PaperlessWarehouse
   ```

2. **Backend**

   ```bash
   cd server
   npm install
   npm run init-db
   npm run dev
   ```

   API: **http://localhost:3001**

3. **Frontend** (new terminal)

   ```bash
   cd client
   npm install
   npm run dev
   ```

   App: **http://localhost:5173**

4. Open **http://localhost:5173**, add employees (and optionally projects), then use **Attendance** and **Inspection Records**. Use **Download CSV** on each page to export data.

---

## Project Structure

| Path | Description |
|------|-------------|
| `server/` | Express API, SQLite DB, init script |
| `client/` | React app (Attendance, Employees, Projects, Inspection, QR scanner) |
| `screenshots/` | README screenshots |
| `SCHEMA_AND_LOGIC.md` | Database schema and business logic |

For schema and logic details, see **[SCHEMA_AND_LOGIC.md](SCHEMA_AND_LOGIC.md)**.
