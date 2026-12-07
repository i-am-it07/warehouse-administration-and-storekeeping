-- Warehouse Inventory and Stock Movement System - Idempotent Initial Seed Data

INSERT IGNORE INTO categories (category_name) VALUES
('Fasteners & Hardware'),
('Electrical Components'),
('Safety Equipment'),
('Packaging Materials'),
('Lubricants & Fluids');

INSERT IGNORE INTO warehouses (warehouse_name, location, capacity) VALUES
('Central Distribution Hub', 'Sector 14, Industrial Estate', 25000),
('North Regional Depot', 'Plot 8, Logistics Park North', 15000),
('East Logistics Annex', 'Bay 4, Port Terminal Road', 12000);

INSERT IGNORE INTO suppliers (supplier_name, contact_person, phone, email) VALUES
('Apex Industrial Supplies', 'Rajesh Mehta', '+91-9820112233', 'sales@apexindustrial.com'),
('Global Safety Gear Co.', 'Anita Sharma', '+91-9811445566', 'orders@globalsafetygear.com'),
('Prime Packaging Corp.', 'Vikram Patel', '+91-9845778899', 'supply@primepackaging.com'),
('VoltEdge Components Ltd.', 'Neha Kapoor', '+91-9876554433', 'dispatch@voltedgecomponents.com');

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Hex Bolts M10', c.category_id, 'Boxes', 25, 18.50
FROM categories c WHERE c.category_name = 'Fasteners & Hardware';

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Circuit Breakers 32A', c.category_id, 'Units', 20, 42.00
FROM categories c WHERE c.category_name = 'Electrical Components';

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Nitrile Work Gloves', c.category_id, 'Pairs', 40, 6.75
FROM categories c WHERE c.category_name = 'Safety Equipment';

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Corrugated Cartons 18x12', c.category_id, 'Bundles', 30, 24.00
FROM categories c WHERE c.category_name = 'Packaging Materials';

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Hydraulic Oil ISO 46', c.category_id, 'Drums', 15, 135.00
FROM categories c WHERE c.category_name = 'Lubricants & Fluids';

INSERT IGNORE INTO items (item_name, category_id, unit, reorder_level, unit_price)
SELECT 'Industrial Safety Helmets', c.category_id, 'Units', 20, 19.25
FROM categories c WHERE c.category_name = 'Safety Equipment';

-- Initial Stock Receipts (only inserted if reference_no does not exist)
INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 120, 17.50, '2026-11-10', 'RCPT-2026-0001'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Hex Bolts M10' AND w.warehouse_name = 'Central Distribution Hub' AND s.email = 'sales@apexindustrial.com';

INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 60, 40.00, '2026-11-12', 'RCPT-2026-0002'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Circuit Breakers 32A' AND w.warehouse_name = 'North Regional Depot' AND s.email = 'dispatch@voltedgecomponents.com';

INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 150, 6.25, '2026-11-14', 'RCPT-2026-0003'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Nitrile Work Gloves' AND w.warehouse_name = 'Central Distribution Hub' AND s.email = 'orders@globalsafetygear.com';

INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 90, 22.50, '2026-11-16', 'RCPT-2026-0004'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Corrugated Cartons 18x12' AND w.warehouse_name = 'East Logistics Annex' AND s.email = 'supply@primepackaging.com';

INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 30, 130.00, '2026-11-18', 'RCPT-2026-0005'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Hydraulic Oil ISO 46' AND w.warehouse_name = 'Central Distribution Hub' AND s.email = 'sales@apexindustrial.com';

INSERT IGNORE INTO stock_receipts (item_id, warehouse_id, supplier_id, quantity, unit_cost, receipt_date, reference_no)
SELECT i.item_id, w.warehouse_id, s.supplier_id, 25, 18.00, '2026-11-20', 'RCPT-2026-0006'
FROM items i, warehouses w, suppliers s
WHERE i.item_name = 'Industrial Safety Helmets' AND w.warehouse_name = 'North Regional Depot' AND s.email = 'orders@globalsafetygear.com';

-- Initial Stock Issues (ensuring positive stock balances, including some low/critical examples)
INSERT IGNORE INTO stock_issues (item_id, warehouse_id, quantity, issue_date, issued_to, reference_no)
SELECT i.item_id, w.warehouse_id, 45, '2026-11-15', 'Assembly Line A', 'ISS-2026-0001'
FROM items i, warehouses w
WHERE i.item_name = 'Hex Bolts M10' AND w.warehouse_name = 'Central Distribution Hub';

INSERT IGNORE INTO stock_issues (item_id, warehouse_id, quantity, issue_date, issued_to, reference_no)
SELECT i.item_id, w.warehouse_id, 52, '2026-11-17', 'Electrical Maintenance', 'ISS-2026-0002'
FROM items i, warehouses w
WHERE i.item_name = 'Circuit Breakers 32A' AND w.warehouse_name = 'North Regional Depot';

INSERT IGNORE INTO stock_issues (item_id, warehouse_id, quantity, issue_date, issued_to, reference_no)
SELECT i.item_id, w.warehouse_id, 125, '2026-11-19', 'Packaging Floor B', 'ISS-2026-0003'
FROM items i, warehouses w
WHERE i.item_name = 'Nitrile Work Gloves' AND w.warehouse_name = 'Central Distribution Hub';

INSERT IGNORE INTO stock_issues (item_id, warehouse_id, quantity, issue_date, issued_to, reference_no)
SELECT i.item_id, w.warehouse_id, 20, '2026-11-22', 'Fleet Workshop', 'ISS-2026-0004'
FROM items i, warehouses w
WHERE i.item_name = 'Hydraulic Oil ISO 46' AND w.warehouse_name = 'Central Distribution Hub';

-- Corresponding Stock Movements (idempotent per reference_no)
INSERT INTO stock_movements (item_id, warehouse_id, movement_type, quantity, movement_date, reference_no)
SELECT r.item_id, r.warehouse_id, 'RECEIPT', r.quantity, r.receipt_date, r.reference_no
FROM stock_receipts r
WHERE NOT EXISTS (
    SELECT 1 FROM stock_movements m WHERE m.reference_no = r.reference_no AND m.movement_type = 'RECEIPT'
);

INSERT INTO stock_movements (item_id, warehouse_id, movement_type, quantity, movement_date, reference_no)
SELECT iss.item_id, iss.warehouse_id, 'ISSUE', iss.quantity, iss.issue_date, iss.reference_no
FROM stock_issues iss
WHERE NOT EXISTS (
    SELECT 1 FROM stock_movements m WHERE m.reference_no = iss.reference_no AND m.movement_type = 'ISSUE'
);
