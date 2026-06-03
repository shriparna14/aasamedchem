# Deployment Guide - AasaMedChem Pharmaceutical B2B System

Follow these instructions to deploy the database, backend, and frontend of the AasaMedChem Pharmaceutical B2B portal to production environments.

---

## 1. Database Deployment: Neon PostgreSQL

Neon provides serverless PostgreSQL hosting which fits the database requirements of this B2B system.

1.  **Create Neon Account & Project**:
    *   Sign in at [neon.tech](https://neon.tech/) and create a new project.
    *   Select your preferred region and choose PostgreSQL v15 or newer.
2.  **Retrieve Connection URI**:
    *   Once initialized, copy the **Connection String** from your dashboard. It looks like:
        `postgres://<user>:<password>@<endpoint-id>.neon.tech/<dbname>?sslmode=require`
3.  **Construct Schema & Populate Seed Data**:
    *   **Option A (Automatic script)**: You can execute the setup script locally to construct the schema and load seed accounts automatically onto Neon. First, configure your `DATABASE_URL` in `backend/.env`, open a terminal in the `backend/` directory, and run:
        ```bash
        npm run setup:neon
        ```
    *   **Option B (Manual SQL Console)**: Alternatively, go to Neon's **SQL Editor** tab on your project console, copy the SQL contents of [backend/db/init.sql](file:///c:/Users/anush/OneDrive/Desktop/drive/backend/db/init.sql), paste them into the editor, and click **Run**. This will create all users, products, quotations, and orders schema tables.

---

## 2. Backend Deployment: Render or Railway

### Option A: Render
1.  **Register Account**:
    *   Go to [render.com](https://render.com/) and authorize using your Git provider.
2.  **Create Web Service**:
    *   Click **New +** and choose **Web Service**.
    *   Connect your repository containing the project.
3.  **Service Settings**:
    *   **Root Directory**: `backend`
    *   **Runtime**: `Node`
    *   **Build Command**: `npm install`
    *   **Start Command**: `npm start`
4.  **Environment Variables**:
    Under the **Environment** tab, insert the following key-value pairs:
    *   `DATABASE_URL` = (Your Neon connection string copied in Step 1)
    *   `JWT_SECRET` = (A secure random string, e.g. `2f28fb8...`)
    *   `JWT_EXPIRES_IN` = `7d`
    *   `NODE_ENV` = `production`
5.  **Deploy**:
    *   Click **Deploy Web Service**. Render will spin up the server and provide you with a public endpoint URL, e.g., `https://aasamedchem-api.onrender.com`.

### Option B: Railway
1.  **Start Project**:
    *   Go to [railway.app](https://railway.app/) and create a new project.
2.  **Deploy repo**:
    *   Select **Deploy from GitHub repo** and connect your repository.
3.  **Railway variables**:
    *   In the service configuration settings, set the **Root Directory** to `backend`.
    *   Add variables `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN` (`7d`), and `NODE_ENV` (`production`). Railway will automatically detect Node and launch the server.

---

## 3. Frontend Deployment: Vercel

Vercel is optimized for building and serving modern Vite React apps.

1.  **Initialize Vercel Project**:
    *   Sign in at [vercel.com](https://vercel.com/) and click **Add New** ➔ **Project**.
    *   Import your repository.
2.  **Build Settings**:
    *   **Root Directory**: `frontend`
    *   **Framework Preset**: `Vite`
    *   **Build Command**: `npm run build`
    *   **Output Directory**: `dist`
    *   **Install Command**: `npm install`
3.  **React Router URL Redirects configuration**:
    *   Since React Router DOM uses client-side routing, page refreshes on subpaths (like `/dashboard`, `/products`) will return 404 on Vercel by default unless configured.
    *   Create a file `frontend/vercel.json` with the following configuration:
        ```json
        {
          "rewrites": [
            { "source": "/(.*)", "destination": "/index.html" }
          ]
        }
        ```
4.  **Configure Environment Variables**:
    *   Add `VITE_API_URL` under variables, pointing it to your deployed Render or Railway API URL:
        `VITE_API_URL` = `https://aasamedchem-api.onrender.com/api`
5.  **Deploy**:
    *   Click **Deploy**. Vercel will build the React bundles and host your portal on a custom `.vercel.app` domain.
