# OurMoney: Financial Resilience for Conflict Zones

> **"Where physical liquidity vanishes, digital trust must prevail."**

![OurMoney Banner](https://via.placeholder.com/1200x400?text=OurMoney+Project)

---

## 📜 The Genesis
**OurMoney** is not just an accounting app; it is a **digital survival tool** conceptualized and engineered during a specialized technical training program. 

Born from the harsh realities of the **war in Gaza**, this project targets a specific, crippling economic phenomenon: **The Liquidity Crisis**. In a landscape where banks are inaccessible, ATMs are empty, and physical cash (Shekels, Dollars, Dinars) has virtually disappeared, institutions and relief teams are forced to operate on credit, debt, and trust.
*OurMoney stands as a testament to how technology can be adapted to serve critical humanitarian and operational needs in the most challenging environments.*—a ledger that never sleeps, never needs a signal, and never forgets a transaction.

---

## 🧩 The Challenge: Navigating the Fog of War

The operational constraints in Gaza presented unique engineering challenges that standard financial software could not solve:

1.  **The Vanishing Cash Economy:** With no physical money, organizations moved to a complex system of internal transfers, debts, and delayed payments. Tracking "who owes who" became more important than counting cash in hand.
2.  **The Connectivity Blackout:** Internet access is sporadic at best. Cloud-native apps (like Quickbooks or Xero) are useless when the network is down for days.
3.  **Currency Volatility:** User-defined exchange rates are essential. The "street rate" during a crisis differs wildly from the "official bank rate," and users need the power to dictate the reality of *their* market.

---

## 💡 The Solution: An "Offline-First" Fortress

**OurMoney** re-imagines financial management with a philosophy of **Digital Sovereignty**. It does not rely on a server to tell you your balance. It lives on your device.

### 🛡️ 1. Zero-Connectivity Architecture
The entire application is built as a **PWA (Progressive Web App)** backed by `IndexedDB`.
*   **How it works:** Every click, every transaction, and every edit is saved instantly to the device's encrypted browser database. 
*   **The Result:** You can run a million-dollar relief operation from a tablet in a basement with zero signal.

### 💱 2. Multi-Currency Intelligence
The app doesn't just "support" multiple currencies; it treats them as fluid assets.
*   **Dynamic Exchange:** Instantly toggle the valuation of your entire portfolio based on daily street rates (ILS, USD, JOD).
*   **Unified Reporting:** View your total net worth in a primary currency while maintaining distinct ledgers for each cash/bank pot.

### 🏛️ 3. Institutional-Grade Structure
Designed for complexity, not just personal expenses.
*   **Project-Based Accounting:** Track funds allocated to specific relief projects or departments separately.
*   **Attachment Evidence:** Store digital receipts and agreements directly within transaction records—critical for post-crisis auditing.

---

## 🛠️ Engineering for Constraints (The Stack)

This project serves as a high-level case study in **Constraints-Based Engineering**. We chose every tool for maximum efficiency and minimum resource usage.

| Component | Choice | reasoning |
| :--- | :--- | :--- |
| **Core** | **React 19 + TypeScript** | Type safety ensures code reliability when debugging in the field is impossible. |
| **Engine** | **Vite** | For ultra-fast load times and optimized bundling on low-end devices. |
| **Database** | **IndexedDB (idb)** | A browser-native NoSQL database capable of storing thousands of records locally. |
| **Styling** | **Tailwind CSS** | To build a premium, high-contrast UI that remains lightweight (small bundle size). |
| **Mobile** | **Capacitor** | Bridges the web code to native Android APIs, allowing file exports and native feel. |
| **Exports** | **ExcelJS & jsPDF** | Client-side generation of complex reports. No server needed to create a PDF. |

---

## 🎨 Design Philosophy: "Calm in the Chaos"
The UI was intentionally designed to be **visually soothing yet highly informative**.
*   **Glassmorphism & Gradients:** A modern aesthetic that signals professionalism and builds user trust.
*   **Dark Mode First:** Optimized for battery saving and low-light environments.
*   **One-Click Actions:** Minimized friction for recording transactions quickly.

---

## 🚀 Getting Started

### Prerequisites
*   Node.js (v18+)
*   npm or yarn

### Installation
1.  **Clone the Source:**
    ```bash
    git clone https://github.com/your-username/ourmoney.git
    cd ourmoney
    ```

2.  **Ignite the Engine:**
    ```bash
    npm install
    npm run dev
    ```

3.  **Compile for Deployment:**
    ```bash
    npm run build
    ```

### 📱 Android Deployment (Capacitor)
Turn this web app into a native APK:
```bash
npx cap sync
npx cap open android
```

---

## 🌟 Acknowledgments
This project was developed as part of an **Advanced Software Engineering Training Track**. It represents the culmination of learning modern web technologies applied to humanitarian problem-solving.

> *Built with ❤️ and code, for a future that rebuilds.*
