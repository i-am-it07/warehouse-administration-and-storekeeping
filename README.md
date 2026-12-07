# Warehouse Inventory and Stock Movement System

A full-stack, role-based enterprise web application for warehouse administration and storekeeping operations, built with **Angular 19 + Angular Material**, **Spring Boot 3.4.5 + Spring Security (JWT & BCrypt)**, and **MySQL 8.0 (InnoDB)**.

---

## Technology Stack

- **Frontend**: Angular 19, TypeScript, Angular Material, RxJS, Angular HttpClient, HTML5, CSS3
- **Backend**: Java 21+ (verified on JDK 24), Spring Boot 3.4.5, Spring Web, Spring Security, JWT (`jjwt 0.12.6`), Spring Data JPA / Hibernate, Bean Validation
- **Database**: MySQL 8.0 (InnoDB)
- **API & Testing**: RESTful JSON APIs, Postman Collection, JUnit 5 + Mockito

---

## Seeded Accounts & Authentication

Two default user accounts are automatically initialized on startup with BCrypt-hashed passwords:

| Role | Username | Email | Password | Access Scope |
|---|---|---|---|---|
| **ADMIN** (Inventory Controller) | `admin` | `admin@warehouse.com` | `Admin@123` | Full dashboard, master data CRUD, stock operations, reports, and User Management |
| **STOREKEEPER** | `storekeeper` | `storekeeper@warehouse.com` | `Store@123` | Operational dashboard, read-only inventory lookup, stock receipts, stock issues, movements, and reports |

> Change these passwords after logging in via **My Profile → Change Password** or **User Management**.

---

## Key Features & Role-Based Permissions

- **JWT Authentication & Spring Security**: Login via username or email, BCrypt password hashing, Remember Me token lifetimes, Angular route & role guards, dynamic role-based sidebar and header, and HTTP `401`/`403` enforcement on all protected APIs.
- **Role-Specific Dashboards**:
  - **Admin Dashboard**: `Total Items`, `Total Stock Value`, `Low Stock Count`, `Recent Movements`, `Low Stock Alerts`, `Stock by Item / Warehouse` chart, `Inventory Overview` donut chart, and Quick Actions.
  - **Storekeeper Dashboard**: `Total Items`, `Available Stock`, `Stock Receipts`, `Stock Issues`, `Low Stock Alerts`, `Recent Stock Movements`, `Recent Receipts`, `Recent Issues`, and operational Quick Actions.
- **Master Data Management**: Items, Categories, Warehouses, and Suppliers with search, filtering, sorting, pagination, and referential integrity guards (`ADMIN` full CRUD; `STOREKEEPER` read-only Inventory view).
- **Stock Receipts & Stock Issues (`GET` / `POST` only)**: Real-time stock balance calculation (`Available Stock = Total Receipts - Total Issues`), MySQL InnoDB pessimistic write locking (`SELECT ... FOR UPDATE`), insufficient-stock rejection (`"Insufficient stock. Available quantity: X."`), and automatic append-only `stock_movements` ledger entries.
- **User Management (`ADMIN` only)**: Create users, edit roles/details, activate/deactivate accounts (preventing self-deactivation and deactivation of the last active Admin), and reset user passwords.
- **Inventory Reports**: Stock by Item / Warehouse, Movement History, and Low-Stock Report (`LOW` / `CRITICAL`).

### Permission Matrix

| Feature | ADMIN | STOREKEEPER |
|---|---|---|
| Dashboard | Full (Valuation & Charts) | Operational (Receipts, Issues, Alerts) |
| View Items / Categories / Warehouses / Suppliers | Yes | Yes (Read-only Inventory) |
| Add / Edit / Delete Master Data | Yes | No (`403 Forbidden`) |
| Create & View Stock Receipts / Issues | Yes | Yes |
| Edit / Delete Receipts, Issues, or Movements | No | No |
| View Stock & Reports | Yes | Yes |
| Manage Users (`/api/users/**`) | Yes | No (`403 Forbidden`) |

---

## Project Structure

```text
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/warehouse/inventory/
│       │   ├── config/          # CORS & default RBAC user seeding
│       │   ├── controller/      # REST controllers (Auth, Users, Master Data, Stock, Reports, Dashboard)
│       │   ├── dto/             # Request & response DTOs with Bean Validation
│       │   ├── entity/          # JPA entities (8 tables including users)
│       │   ├── exception/       # Global @RestControllerAdvice exception handler
│       │   ├── repository/      # Spring Data JPA repositories & pessimistic locks
│       │   ├── security/        # Spring Security filter chain, JWT service & UserDetails
│       │   └── service/         # Transactional business logic & stock calculation
│       ├── main/resources/
│       │   ├── application.properties
│       │   ├── schema.sql       # InnoDB tables, foreign keys, unique constraints & indexes
│       │   └── data.sql         # Idempotent initial warehouse & inventory data
│       └── test/java/com/warehouse/inventory/service/
├── frontend/
│   ├── angular.json
│   ├── package.json
│   └── src/
│       ├── environments/
│       └── app/
│           ├── components/layout/    # Dynamic RBAC sidebar, top bar, notifications & profile menu
│           ├── core/                 # Auth interceptor, route/role guards & utilities
│           ├── models/               # TypeScript interfaces
│           ├── pages/                # Login, Dashboard, Items, Categories, Warehouses, Suppliers, Receipts, Issues, Movements, Reports, Users, Profile
│           ├── services/             # Angular HttpClient services
│           └── shared/               # Reusable status badges & confirm dialogs
├── docs/
│   ├── api-documentation.md
│   ├── architecture-and-diagrams.md
│   └── test-report.md
└── postman/
    └── Warehouse_Inventory_API.postman_collection.json
```

---

## Setup & Execution

### 1. Prerequisites
- Java 21+ (verified on JDK 24)
- Maven 3.9+
- Node.js 20+ and npm 10+
- MySQL 8.0 running on `localhost:3306`

### 2. Configure MySQL Credentials
Create `backend/src/main/resources/application-local.properties` (git-ignored) or set `DB_USERNAME` / `DB_PASSWORD` environment variables:
```properties
spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```
On startup, Spring Boot automatically creates `warehouse_inventory_db` if missing, executes `schema.sql` to ensure all 8 InnoDB tables and indexes exist, runs idempotent `data.sql`, and seeds the default Admin and Storekeeper accounts.

### 3. Run the Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```

### 4. Run the Frontend (`http://localhost:4200`)
```bash
cd frontend
npm install
npm start
```
Open `http://localhost:4200` in your browser and sign in.

### 5. Tests & Documentation
- **Backend Unit Tests**: `cd backend && mvn test` (`9/9` tests passing)
- **Frontend Production Build**: `cd frontend && npm run build`
- **Postman Collection**: Import [Warehouse_Inventory_API.postman_collection.json](postman/Warehouse_Inventory_API.postman_collection.json) (`Login as ADMIN` / `Login as STOREKEEPER` automatically saves the JWT to `{{jwtToken}}`).
- **Additional Docs**:
  - [API Documentation](docs/api-documentation.md)
  - [Architecture, ER & Use Case Diagrams](docs/architecture-and-diagrams.md)
  - [Verification & Test Report](docs/test-report.md)

---

## Architecture & Database Diagrams

### Entity-Relationship (ER) Diagram
![Entity-Relationship Diagram](docs/screenshots/er-diagram.png)

### Three-Tier Architecture
![Three-Tier Architecture](docs/screenshots/architecture-diagram.png)

### Use Case Diagram
![Use Case Diagram](docs/screenshots/use-case-diagram.png)

---

## Live Application Screenshots (`http://localhost:4200`)

All screenshots below were captured from the live Angular 19 + Spring Boot 3.4.5 + MySQL 8.0 application in [`docs/screenshots/`](docs/screenshots/).

| View | Screenshot |
|---|---|
| **Login Page** | ![Login Page](docs/screenshots/01-login.png) |
| **Admin Dashboard (Inventory Controller)** | ![Admin Dashboard](docs/screenshots/02-dashboard-admin.png) |
| **Storekeeper Dashboard (Daily Operations)** | ![Storekeeper Dashboard](docs/screenshots/11-dashboard-storekeeper.png) |
| **Inventory Items List** | ![Inventory Items](docs/screenshots/03-items-list.png) |
| **Add Inventory Item Dialog (Validation)** | ![Add Item Dialog](docs/screenshots/04-item-create-dialog.png) |
| **Delete Item Confirmation Dialog** | ![Delete Item Dialog](docs/screenshots/12-item-delete-dialog.png) |
| **Warehouses Management** | ![Warehouses](docs/screenshots/05-warehouses.png) |
| **Stock Receipts (Live Stock Preview)** | ![Stock Receipts](docs/screenshots/06-stock-receipts.png) |
| **Stock Issues (Availability Guard)** | ![Stock Issues](docs/screenshots/07-stock-issues.png) |
| **Stock Movement History Ledger** | ![Stock Movements](docs/screenshots/08-stock-movements.png) |
| **Inventory Reports** | ![Reports](docs/screenshots/09-reports.png) |
| **User Management (Admin Only)** | ![User Management](docs/screenshots/10-user-management.png) |
