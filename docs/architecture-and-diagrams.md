# System Architecture, ER Model & Use Case Documentation

## 1. Layered Application Architecture

```mermaid
flowchart TB
    subgraph Frontend["Angular 19 Frontend (Port 4200)"]
        UI["Angular Material Pages & Dialogs"]
        Services["Angular HttpClient Services"]
        UI --> Services
    end

    subgraph Backend["Spring Boot 3.4.5 REST API (Port 8080)"]
        Controllers["REST Controllers & @RestControllerAdvice"]
        ServicesLayer["Service Layer (@Transactional & Pessimistic Locking)"]
        Repos["Spring Data JPA Repositories"]
        Controllers --> ServicesLayer --> Repos
    end

    subgraph Database["MySQL 8.0 InnoDB"]
        Tables[("8 Tables: categories, items, warehouses, suppliers,\nstock_receipts, stock_issues, stock_movements, users")]
    end

    Services -- "HTTP / JSON REST API" --> Controllers
    Repos -- "JDBC / Hibernate ORM" --> Tables
```

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    CATEGORIES ||--o{ ITEMS : "contains"
    ITEMS ||--o{ STOCK_RECEIPTS : "received in"
    WAREHOUSES ||--o{ STOCK_RECEIPTS : "stores"
    SUPPLIERS ||--o{ STOCK_RECEIPTS : "supplies"
    ITEMS ||--o{ STOCK_ISSUES : "issued in"
    WAREHOUSES ||--o{ STOCK_ISSUES : "dispatches from"
    ITEMS ||--o{ STOCK_MOVEMENTS : "tracked in"
    WAREHOUSES ||--o{ STOCK_MOVEMENTS : "located in"

    CATEGORIES {
        bigint category_id PK
        varchar category_name UK
    }
    ITEMS {
        bigint item_id PK
        varchar item_name UK
        bigint category_id FK
        varchar unit
        int reorder_level
        decimal unit_price
    }
    WAREHOUSES {
        bigint warehouse_id PK
        varchar warehouse_name UK
        varchar location
        int capacity
    }
    SUPPLIERS {
        bigint supplier_id PK
        varchar supplier_name
        varchar contact_person
        varchar phone
        varchar email UK
    }
    STOCK_RECEIPTS {
        bigint receipt_id PK
        bigint item_id FK
        bigint warehouse_id FK
        bigint supplier_id FK
        int quantity
        decimal unit_cost
        date receipt_date
        varchar reference_no UK
    }
    STOCK_ISSUES {
        bigint issue_id PK
        bigint item_id FK
        bigint warehouse_id FK
        int quantity
        date issue_date
        varchar issued_to
        varchar reference_no UK
    }
    STOCK_MOVEMENTS {
        bigint movement_id PK
        bigint item_id FK
        bigint warehouse_id FK
        varchar movement_type
        int quantity
        date movement_date
        varchar reference_no
    }
    USERS {
        bigint user_id PK
        varchar full_name
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar role
        boolean active
        datetime created_at
    }
```

## 3. Use Case Diagram

```mermaid
flowchart LR
    Admin["Storekeeper / Inventory Controller"]

    UC1(["Manage Master Data\n(Items, Categories, Warehouses, Suppliers)"])
    UC2(["Record Stock Receipt\n(+ Auto StockMovement RECEIPT)"])
    UC3(["Record Stock Issue\n(Validate Balance + Auto StockMovement ISSUE)"])
    UC4(["Inspect Immutable Movement Ledger"])
    UC5(["Monitor Dashboard KPIs & Low-Stock Alerts"])
    UC6(["Generate Inventory & Low-Stock Reports"])

    Admin --> UC1
    Admin --> UC2
    Admin --> UC3
    Admin --> UC4
    Admin --> UC5
    Admin --> UC6
```

## 4. Stock Calculation & Concurrency Control

- **Formula**: `Available Stock(item, warehouse) = SUM(RECEIPT quantities) - SUM(ISSUE quantities)`
- **Transactional Integrity**: Every `POST /api/stock-receipts` and `POST /api/stock-issues` executes inside a Spring `@Transactional` boundary, persisting both the transaction row (`stock_receipts` / `stock_issues`) and its corresponding `stock_movements` ledger row atomically.
- **Concurrency Protection**: `ItemRepository.findByIdForUpdate(itemId)` executes `SELECT ... FOR UPDATE` (`LockModeType.PESSIMISTIC_WRITE`) in MySQL InnoDB so concurrent stock issue requests for the same item serialize cleanly and cannot drive stock negative.
- **Insufficient Stock Rejection**: Requesting an issue exceeding available stock returns HTTP `400 Bad Request` with `"Insufficient stock. Available quantity: <N>."` and writes neither `stock_issues` nor `stock_movements`.
