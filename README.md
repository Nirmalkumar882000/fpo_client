# Velaan Bay – Unified Agriculture FPO Platform

> **Single-Port (`localhost:5173`), Dual-Portal Agricultural Trading & FPO Management System.**
> Built with React 18, Vite, Tailwind CSS, Lucide Icons, Recharts, and reactive shared LocalStorage state machines.
> **Zero backend dependencies, zero databases, zero external APIs.**

---

## 🌾 Unified Port & Routing Architecture

Both the **FPO Agent Portal** and the **Buyer Marketplace** run together under a single Vite server on **port 5173**:

| URL Route | Portal | Description & Key Functions |
| :--- | :--- | :--- |
| **`http://localhost:5173/`** | **Command Hub** | Live platform dashboard with real-time counters, 1-click role logins, and interactive sync guide. |
| **`http://localhost:5173/agent/*`** | **FPO Agent Portal** | Enterprise ERP covering all 25 flows (F01–F25): Supplier KYC, offers, QC, dual inventory, pricing, order fulfillment, delivery challans (DC), tax invoices, supplier payouts, and decisions (C01–C15). |
| **`http://localhost:5173/buyer/*`** | **Buyer Marketplace** | E-commerce produce catalog with GI tag certifications, cart stock locks, delivery selection (**₹0 farm pickup**), UPI QR screenshot payments, order tracking, and printable GST invoices. |

A floating **Quick-Switch Pill** appears at the bottom of every page allowing instant 1-click toggling between `/agent` and `/buyer`.

---

## ⚡ Instant Real-Time Data Synchronization

Because both portals run on the same origin (`http://localhost:5173`), **they share the exact same LocalStorage namespace**:

```
           [ BUYER PORTAL (/buyer) ]                    [ AGENT ERP PORTAL (/agent) ]
                       │                                              ▲
                       │ 1. Buyer places order                        │
                       ▼                                              │
           ┌────────────────────────────────────────────────────────┐ │
           │           Shared LocalStorage (Port 5173)              │ │ 2. Order appears in real-time
           │  • vb_platform_orders                                  │ │    Stock locked in farm/whse
           │  • vb_platform_products                                │ │    Dashboard KPI updates
           │  • vb_platform_invoices                                │ │
           │  • vb_platform_complaints                              │ │
           └────────────────────────────────────────────────────────┘ │
                       │                                              │
                       │ 4. Order status -> "Delivered"               │ 3. Agent generates Delivery
                       │    Official GST Invoice downloadable         │    Challan (DC) in 1-click
                       ▲                                              ▼
           [ BUYER ORDER HISTORY ]                      [ AGENT FULFILLMENT QUEUE ]
```

### Complete Process Loop (No File Upload Needed):
1. **Browse & Order (Buyer):** Open `http://localhost:5173/buyer`, add Udangudi Karupatti to cart, and complete checkout.
2. **Instant Receipt (Agent):** Click **"Switch to Agent Portal"** (or open `http://localhost:5173/agent/orders`). The order is already waiting in the fulfillment queue with stock locked.
3. **Fulfill & Invoicing (Agent):** Click **"Generate DC"** in `/agent/orders`. Stock is permanently decremented, and an official GST Tax Invoice is generated automatically (Flow F12 & F13).
4. **Order History & Invoices (Buyer):** Switch back to `/buyer/orders` or `/buyer/invoices`. The order status is now **"Delivered"**, and the official printable tax invoice is ready to download or print.
5. **Live Price Updates:** If the Agent updates produce pricing in `/agent/pricing`, the Buyer Marketplace `/buyer/shop` reflects the new price immediately.

---

## 📁 Source Code Organization

```
c:\personal\fpo/
├── src/
│   ├── agent/                 # All FPO Agent Portal Code
│   │   ├── components/        # Sidebar, Navbar, Tables, Modals, StatCards
│   │   ├── layouts/           # DashboardLayout
│   │   ├── pages/             # 20+ ERP pages (Dashboard, Offers, QC, Orders, DC, Invoices, etc.)
│   │   ├── routes/            # AgentRoutes (/agent/*)
│   │   └── services/          # storageService (reads/writes to shared vb_platform_*)
│   │
│   ├── buyer/                 # All Buyer Marketplace Code
│   │   ├── components/        # Header, Footer, ProductCards, Modals
│   │   ├── layouts/           # BuyerLayout
│   │   ├── pages/             # Shop, ProductDetail, Cart, Checkout, Orders, Invoices, etc.
│   │   ├── routes/            # BuyerRoutes (/buyer/*)
│   │   └── services/          # storageService (reads/writes to shared vb_platform_*)
│   │
│   ├── shared/                # Shared Architecture Layer
│   │   ├── components/        # LandingHub (/), PortalSwitchBanner
│   │   ├── data/              # Initial seed data for Palmyra & native produce
│   │   └── services/          # unifiedStorageService (Single Source of Truth)
│   │
│   ├── routes/
│   │   └── MasterRoutes.jsx   # Top-level router managing /, /agent/*, and /buyer/*
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── package.json               # Single unified project config
├── vite.config.js             # Runs on Port 5173
└── README.md                  # This file
```

---

## 🚀 How to Run

```bash
cd c:\personal\fpo
npm run dev
```

Open your browser at **`http://localhost:5173`**.

---

## 🔐 Demo Credentials

### Agent Portal (`/agent/login`)
- **FPO Admin:** `admin@velaanbay.com` / `Admin@123`
- **Super Admin:** `superadmin@velaanbay.com` / `Admin@123`
- **Sales Staff:** `sales@velaanbay.com` / `Sales@123`
- **QC Staff:** `qc@velaanbay.com` / `Qc@123`
- **Accounts Staff:** `accounts@velaanbay.com` / `Accounts@123`
- **Field Staff:** `field@velaanbay.com` / `Field@123`
*(Or use the 1-click demo login buttons on the login page)*

### Buyer Portal (`/buyer/login`)
- **Registered Buyer:** `buyer@example.com` / `Buyer@123`
*(Or click "Sign In as Demo Buyer" on the login screen)*

# fpo_client
