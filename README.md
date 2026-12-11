# Cochin Port Authority (CoPA) Data Analytics Portal

An enterprise full-stack, multi-tenant data analytics and invoicing portal built for **Cochin Port Authority (CoPA)**. It streamlines financial-year spreadsheet ingestion, enforces strict Row-Level Security (RLS) across port administrators, shipping agents, and single-voyage VCN stakeholders, and presents interactive Plotly.js operational dashboards alongside a searchable transaction ledger.

---

## Table of Contents

- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Architecture & Data Flow](#architecture--data-flow)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [1. Database & Environment Setup](#1-database--environment-setup)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
- [First-Time Initialization & Usage](#first-time-initialization--usage)
- [API Overview](#api-overview)
- [Security & Multi-Tenant Isolation](#security--multi-tenant-isolation)

---

## Key Features

- **Streaming Excel ETL Pipeline (`ExcelJS`)**: Parses `.xlsx` financial analysis reports via a stream-based `WorkbookReader`, normalizes core columns (`VCN`, `Vessel Name`, `Vessel Type`, `Berth`, `Commodity Group`, `Commodity`, `Party Name`, `Invoice No.`, `Invoice Date`, `Charge Name`, `Revenue`), handles missing vessel/VCN entries with service-category fallbacks, and loads rows into PostgreSQL tables with automatic performance indexes.
- **First-Time Onboarding Wizard**: Automatically detects an uninitialized database (`InitPage`) so an administrator can set a master password and ingest initial financial-year Excel workbooks through the UI.
- **Multi-Role Authentication & Row-Level Security (RLS)**:
  - **Admin (`Port_Admin`)**: Full cross-dataset visibility, dataset ingestion control panel, and access PIN audit log.
  - **Agent/Party**: Restricted exclusively to records matching their `Party Name`.
  - **Single Invoice (`VCN`)**: Restricted exclusively to records matching their Vessel Call Number (`VCN`).
- **Interactive Analytics Dashboards (`Plotly.js`)**:
  - **KPI Summary Cards**: Total Revenue, Unique Vessels, and Billable Items.
  - **Vessel Type Mix (Donut Chart)**: Interactive slice-click drill-down filtering across the dashboard.
  - **Commodity Group Breakdown (Bar Chart)** & **Monthly Revenue Trend**.
  - **Dedicated Views**: `Overview`, `Analytics`, `Vessels`, `Revenue`, `Ledger`, `Reports`, `Settings`, and Admin `Control Panel`.
- **Searchable Transaction Ledger**: Filter and search records by VCN, Vessel Name, or Party Name with drill-down filter synchronization.
- **Credential Self-Service & Admin Audit Log**: Authenticated users can update their password/PIN (`Settings`), while Admins can inspect auto-generated 6-digit entity PINs and upload additional financial-year spreadsheets (`Control Panel`).
- **Built-in Assistant (`CPAIChat`)**: Floating interactive help widget explaining port terminology (`VCN`, `Party Name`), revenue sources, RLS scoping, and dashboard navigation.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, Plotly.js (`react-plotly.js`, `plotly.js-dist-min`), Axios, Lucide React |
| **Backend** | Node.js, Express 4, ExcelJS (streaming `.xlsx` parser), Multer, JSON Web Tokens (`jsonwebtoken`), Morgan |
| **Database** | PostgreSQL (`pg` connection pool, dynamic dataset tables + system tables `users` and `access_control`) |

---

## Architecture & Data Flow

```text
Excel (.xlsx) Upload ──▶ Multer + ExcelJS Streaming Reader
                                │
                                ▼
             Data Cleansing & Column Normalization
                                │
                                ▼
       PostgreSQL (Dynamic FY Tables + Indexed Columns)
            + Auto-generated 6-digit PINs (access_control)
                                │
                                ▼
     Express REST API (/api/data/*) + JWT + RLS WHERE Clauses
                                │
                                ▼
      React (Vite) Dashboard (Plotly.js Charts, Ledger, Chat)
```

---

## Project Structure

```text
CoPA Project/
├── client/                         # React + Vite frontend
│   ├── public/                     # Static assets (logo, login & banner images)
│   └── src/
│       ├── api/client.js           # Axios instance & auth interceptor
│       ├── components/
│       │   ├── admin/              # DatasetUpload, AccessLog
│       │   ├── chat/               # CPAIChat floating assistant
│       │   ├── dashboard/          # KPICards, VesselDonut, CommodityBar, RevenueTrend, FilterBanner
│       │   ├── layout/             # Sidebar, TabNav
│       │   ├── ledger/             # LedgerTable
│       │   └── security/           # CredentialForm
│       ├── context/AuthContext.jsx # Auth & init state management
│       ├── pages/                  # InitPage, LoginPage, DashboardPage
│       └── utils/formatters.js     # Currency and display helpers
│
└── server/                         # Node.js + Express backend
    ├── config/db.js                # PostgreSQL pool, schema init & auto-indexing
    ├── middleware/                 # JWT authMiddleware/adminOnly & Multer upload
    ├── routes/                     # auth.routes.js, data.routes.js, admin.routes.js, security.routes.js
    ├── services/                   # auth.service.js, ingestion.service.js, query.service.js
    └── server.js                   # Express server entry point
```

---

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended, required for `node --watch` in dev mode)
- **PostgreSQL** (running instance with an empty database created, e.g., `cochin_port`)

### 1. Database & Environment Setup

Create a PostgreSQL database (for example `cochin_port`), then create `server/.env` with your database and JWT configuration:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=cochin_port
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
```

### 2. Backend Setup

```bash
cd server
npm install
npm run dev
```

The API server starts on `http://localhost:5000` (or the `PORT` defined in `server/.env`). On startup, `initDatabase()` ensures the `users` and `access_control` system tables exist and verifies performance indexes on any existing dataset tables.

### 3. Frontend Setup

Open a separate terminal from the project root:

```bash
cd client
npm install
npm run dev
```

The Vite development server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## First-Time Initialization & Usage

1. Open `http://localhost:5173` in your browser.
2. When no users exist in the `users` table, the portal automatically opens the **First-Time Initialization** screen (`InitPage`).
3. Set a master password for the `Port_Admin` account and upload one or more `.xlsx` financial analysis reports (optionally customizing dataset labels).
4. Once ingested, log in on `LoginPage` using one of the three access levels:
   - **Admin**: Select `Port_Admin` and enter your master password.
   - **Agent/Party** or **Single Invoice (VCN)**: Select the party/VCN and authenticate with the 6-digit PIN generated during ingestion (viewable by Admins in **Control Panel → Access Log**).

---

## API Overview

| Prefix | Endpoints | Description |
| :--- | :--- | :--- |
| `/api/auth` | `GET /check-init`, `POST /initialize`, `POST /login`, `GET /login-options/:level`, `GET /me` | System initialization check, onboarding ingestion, JWT login, and entity option lookup |
| `/api/data` | `GET /datasets`, `GET /:dataset`, `GET /:dataset/kpis`, `GET /:dataset/vessel-mix`, `GET /:dataset/commodity-split`, `GET /:dataset/monthly-trend` | RLS-filtered ledger rows, KPIs, and chart aggregations (requires JWT) |
| `/api/admin` | `POST /ingest`, `GET /access-log` | Upload additional datasets and inspect entity access PINs (Admin only) |
| `/api/security` | `POST /update-credentials` | Self-service password/PIN update for authenticated users |

---

## Security & Multi-Tenant Isolation

- **Stateless JWT Authentication**: Protected endpoints verify `Authorization: Bearer <token>` headers via `authMiddleware` (24-hour token expiry).
- **Parameterized Row-Level Security (RLS)**: `query.service.js` injects role-based parameterized SQL `WHERE` clauses (`"Party Name" = $1` for `Agent`, `"VCN" = $1` for `VCN`) on every analytics and ledger query, preventing cross-tenant data access.
- **Credential Hashing**: Admin passwords are hashed with SHA-256 prior to storage and verification in the `users` table.
