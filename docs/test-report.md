# Verification & Test Report

## 1. Unit Tests (`mvn test`)
- **Suites:** `StockServicesTest` (`5/5` passed) and `UserServiceTest` (`4/4` passed) — **Total: `9/9` passed** (`0` failures, `0` errors)
- **Covered Cases:**
  1. `createReceipt_savesReceiptAndCorrespondingMovement` — verifies `StockReceipt` persistence, automatic `StockMovement` creation with `RECEIPT`, and calculated `availableStockAfter`.
  2. `createIssue_sufficientStock_savesIssueAndMovement` — verifies `StockIssue` persistence, `ISSUE` movement creation, and balance reduction.
  3. `createIssue_insufficientStock_rejectsWithExactMessageAndSavesNothing` — verifies `"Insufficient stock. Available quantity: 20."` exception and confirms neither `StockIssue` nor `StockMovement` is saved.
  4. `deleteCategory_referencedByItems_throwsReferentialIntegrityException` — verifies `ReferentialIntegrityException` when deleting a category in use.
  5. `createCategory_duplicateName_throwsDuplicateResourceException` — verifies duplicate category rejection.
  6. `createUser_hashesPasswordWithBcrypt` — verifies BCrypt hashing of created user passwords.
  7. `createUser_duplicateEmail_throwsDuplicateResourceException` — verifies duplicate user email rejection.
  8. `updateStatus_selfDeactivation_rejected` — verifies Admins cannot deactivate their own account.
  9. `updateStatus_lastActiveAdmin_rejected` — verifies the last active Admin cannot be deactivated.

## 2. Live Spring Boot + MySQL 8.0 API & Concurrency Integration Tests
Executed against live `Spring Boot 3.4.5` (`http://localhost:8080/api`) connected to `MySQL 8.0.42` (`warehouse_inventory_db`) and Angular dev server (`http://localhost:4200` returning HTTP `200`).

| Scenario | Expected Outcome | Observed Outcome | Status |
|---|---|---|---|
| **TEST 1**: Create new item (`E2E Brass Valve`) | `201 Created`, item saved in MySQL | `201 Created`, `itemId: 8`, persisted in `items` | **PASS** |
| **TEST 2**: Create stock receipt of `10` units | Available stock increases by `10` | `201 Created`, `availableStockAfter: 10`, `RECEIPT` movement logged | **PASS** |
| **TEST 3**: Create stock issue of `4` units | Available stock decreases by `4` | `201 Created`, `availableStockAfter: 6`, `ISSUE` movement logged | **PASS** |
| **TEST 4**: Issue `10` units when `6` available | `400 Bad Request` with exact error, stock unchanged | `400 Bad Request`, `"Insufficient stock. Available quantity: 6."` | **PASS** |
| **TEST 5**: Delete referenced vs unreferenced master record | `409 Conflict` when referenced, `204 No Content` when unreferenced | Item with movements returned `409`; unused category returned `204` | **PASS** |
| **TEST 6**: Search & filter items (`?search=Brass&categoryId=...`) | Matching filtered items returned | Returned `1` matching item | **PASS** |
| **TEST 7**: Check low-stock API (`/api/reports/low-stock`) | Items below `reorderLevel` returned with `LOW`/`CRITICAL` | Returned `CRITICAL` (`2 < 8` in WH1) and `LOW` (`5 < 8` in WH3) | **PASS** |
| **TEST 8**: Verify persistence directly in MySQL | Records remain stored in MySQL tables | Verified in `items` and `stock_movements` via `mysql` CLI | **PASS** |
| **Duplicate Item / Supplier Email** | `409 Conflict` | Both returned `409 Conflict` | **PASS** |
| **Invalid Foreign Key** | `404 Not Found` | Returned `404 Not Found` (`Item not found with id: 999999`) | **PASS** |
| **Zero / Negative Qty / Empty Fields** | `400 Bad Request` | All three returned `400 Bad Request` | **PASS** |
| **Multi-Warehouse Tracking** | Independent balances per warehouse | `E2E Brass Valve` tracked separately in WH1 vs WH2/WH3 | **PASS** |
| **Concurrent Stock Issues** | Two simultaneous `4`-unit issues against `6` available -> 1 succeeds, 1 rejected | Job 1 `201 Created`; Job 2 `400 Bad Request` (`"Insufficient stock. Available quantity: 2."`); final stock `2` | **PASS** |

## 3. Role-Based Access Control (RBAC) & Security Verification
Executed against live `Spring Boot 3.4.5` with Spring Security + JWT + BCrypt + `MySQL 8.0.42`:
- **Unauthenticated Requests (`/api/items`, `/api/users`, `/api/dashboard/summary`)**: Rejected with `401 Unauthorized`.
- **Invalid Credentials Login**: Rejected with `401 Unauthorized`.
- **Login by Username & Email**: `admin` / `admin@warehouse.com` (`ADMIN`) and `storekeeper` (`STOREKEEPER`) succeeded with `200 OK` and valid JWT + `/api/auth/me` profile.
- **Storekeeper API Restrictions (`403 Forbidden`)**: Verified `STOREKEEPER` token receives `403 Forbidden` on `GET /api/users`, `POST /api/items`, `PUT /api/items/1`, `DELETE /api/items/1`, `POST /api/categories`, `POST /api/warehouses`, and `POST /api/suppliers`.
- **Storekeeper Allowed Endpoints (`200 OK`)**: Verified `GET /api/items`, `GET /api/dashboard/summary`, and `GET /api/reports/low-stock` succeed.
- **Admin User Management & Lifecycle**: Created user (`201`), logged in as new user (`200`), reset password (`200`), logged in with reset password (`200`), deactivated user (`200`), verified deactivated user login fails (`403`) and existing JWT is invalidated (`401`), and verified Admin self-deactivation fails (`400`).

## 4. Frontend Production Build (`ng build`)
- **Command:** `npm run build` inside `frontend/`
- **Result:** Succeeded with exit code `0`, generating lazy-loaded chunks in `frontend/dist/frontend` (`665.22 kB` initial bundle, `168.85 kB` estimated transfer size).
