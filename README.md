# AasaMedChem Pharmaceutical Inventory & Order Management System

A production-ready B2B Pharmaceutical portal managing raw chemical compounds, Active Pharmaceutical Ingredients (APIs), custom RFQ quotations, and logistics order tracking. Built for role-based authentication (ADMIN, SELLER, BUYER) and high-precision unit math.

---

## 🚀 Technologies

*   **Frontend**: React (Vite, JavaScript), Tailwind CSS, React Router DOM, Axios, React Hook Form, Lucide React, and `big.js` (for high-precision client-side calculations).
*   **Backend**: Node.js, Express.js, JWT, bcryptjs, raw PostgreSQL queries (`pg` connection pool), and `big.js` (for high-precision server-side calculations).
*   **Database**: PostgreSQL (Neon PostgreSQL) - using `NUMERIC(30,10)` for quantities and price metrics.

---

## 📁 Repository Structure

```
aasamedchem/
├── backend/
│   ├── config/db.js          # Raw connection pool configuration (with SSL support)
│   ├── controllers/          # Business logic layers (Auth, Products, Quotations, Orders, Stats)
│   ├── db/init.sql           # Database table schemas and seed scripts
│   ├── middleware/auth.js    # JWT verification & role authorization guards
│   ├── routes/               # Express endpoints router maps
│   ├── utils/conversion.js   # Precision arithmetic utils for g/kg, mL/L conversions
│   ├── server.js             # Main server entry
│   └── package.json
└── frontend/
    ├── src/
    │   ├── context/          # AuthSession & Toast notifications providers
    │   ├── layouts/          # DashboardLayout (role-dependent sidebar)
    │   ├── pages/            # View components (Home, Catalog, Inventory, RFQs, Orders, Users)
    │   ├── services/api.js   # Axios instance with request header token injection
    │   ├── utils/conversion.js # Matching frontend precision math functions
    │   ├── index.css         # Styling, custom scrollbars, and toast animations
    │   └── main.jsx          # Scaffolding mount
    ├── tailwind.config.js    # Customized color system (Slate, Light Blue primary)
    └── package.json
```

---

## ⚙️ Local Configuration & Setup

### Prerequisites
*   Node.js (v18+)
*   PostgreSQL local database or Cloud Neon Instance

### 1. Database Setup
Execute the initialization DDL script located in `backend/db/init.sql` on your PostgreSQL database to construct the schemas and insert default users and products.

### 2. Backend Config
1. Go into the backend directory:
    ```bash
    cd backend
    ```
2. Install Node dependencies:
    ```bash
    npm install
    ```
3. Create a `.env` file based on `.env.example`:
    ```env
    PORT=5000
    DATABASE_URL=postgres://<username>:<password>@localhost:5432/<dbname>
    JWT_SECRET=your_super_secret_jwt_key
    JWT_EXPIRES_IN=7d
    NODE_ENV=development
    ```
4. Run precision calculations test script to verify setup:
    ```bash
    node test_calculations.js
    ```
5. Start server in development mode:
    ```bash
    npm run dev
    ```

### 3. Frontend Config
1. In a new shell, navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2. Install frontend dependencies:
    ```bash
    npm install
    ```
3. Launch development server:
    ```bash
    npm run dev
    ```
4. Access the web portal in your browser at: `http://localhost:5173`

---

## 🔑 Seed Test Credentials

The database initialization script installs seed accounts (all accounts use default password **`password123`**):

| Role | Username | Email | Default Password | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin@aasamedchem.com` | `password123` | System administrator with full permissions |
| **Seller** | `alpha_seller` | `seller@alpha.com` | `password123` | Chemical vendor (Alpha Chemicals) |
| **Seller** | `merck_seller` | `seller@merck.com` | `password123` | Chemical vendor (Merck Sourcing) |
| **Buyer** | `apex_pharma_buyer` | `buyer@apex.com` | `password123` | Pharmaceutical purchaser (Apex Pharma) |
| **Buyer** | `medlife_buyer` | `buyer@medlife.com` | `password123` | Pharmaceutical purchaser (Medlife labs) |

### 📦 Seed Product Catalog

The catalog is loaded with the following baseline pharmaceutical chemicals:

| SKU | Product Name | CAS Number | Category | Type / Unit | Price per Unit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PH-ACE-001` | Acetaminophen (Paracetamol) USP Powder | `103-90-2` | API | Weight (`g`) | ₹0.025 / g |
| `PH-IPA-002` | Isopropyl Alcohol 99.9% Tech Grade | `67-63-0` | Solvent | Volume (`mL`) | ₹0.0035 / mL |
| `PH-GEL-003` | Sterile Empty Gelatin Capsules Size 00 | `9000-70-8` | Excipient | Count (`item`) | ₹0.0125 / item |
| `PH-AMO-004` | Amoxicillin Trihydrate USP Compacted | `61336-70-7` | API | Weight (`g`) | ₹0.098 / g |
| `PH-ETH-005` | Ethanol 96% Extra Pure | `64-17-5` | Solvent | Volume (`mL`) | ₹0.0062 / mL |
| `PH-LAC-006` | Lactose Monohydrate Fine Powder | `63-42-3` | Excipient | Weight (`g`) | ₹0.0045 / g |

---

## 💡 Precision Sourcing Flow
*   **Weight base**: Grams (`g`). Users can request quotes in `kg`, which are converted internally via `Big(kg).times(1000)` and stored with `NUMERIC(30,10)` scale.
*   **Volume base**: Milliliters (`mL`). Users can request in Liters (`L`), which translates to `Big(L).times(1000)`.
*   **Counting base**: Items (`item`).
*   **Inventory Safety**: Placing an order locks inventory quantities. If an Admin rejects or cancels an order, the locked quantities are returned to the active inventory catalog.
