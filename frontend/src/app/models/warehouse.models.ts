export type MovementType = 'RECEIPT' | 'ISSUE';
export type UserRole = 'ADMIN' | 'STOREKEEPER';

export interface User {
  userId: number;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
}

export interface LoginRequest {
  usernameOrEmail: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface CreateUserRequest {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  active: boolean;
}

export interface UpdateUserRequest {
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export interface ResetPasswordRequest {
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface Category {
  categoryId?: number;
  categoryName: string;
  itemCount?: number;
}

export interface Item {
  itemId?: number;
  itemName: string;
  categoryId: number;
  categoryName?: string;
  unit: string;
  reorderLevel: number;
  unitPrice: number;
  totalAvailableStock?: number;
}

export interface Warehouse {
  warehouseId?: number;
  warehouseName: string;
  location: string;
  capacity: number;
  currentStockUnits?: number;
}

export interface Supplier {
  supplierId?: number;
  supplierName: string;
  contactPerson: string;
  phone: string;
  email: string;
}

export interface StockReceiptRequest {
  itemId: number;
  warehouseId: number;
  supplierId: number;
  quantity: number;
  unitCost: number;
  receiptDate: string;
  referenceNo?: string;
}

export interface StockReceipt {
  receiptId: number;
  itemId: number;
  itemName: string;
  unit: string;
  warehouseId: number;
  warehouseName: string;
  supplierId: number;
  supplierName: string;
  quantity: number;
  unitCost: number;
  receiptDate: string;
  referenceNo: string;
  availableStockAfter?: number;
}

export interface StockIssueRequest {
  itemId: number;
  warehouseId: number;
  quantity: number;
  issueDate: string;
  issuedTo: string;
  referenceNo?: string;
}

export interface StockIssue {
  issueId: number;
  itemId: number;
  itemName: string;
  unit: string;
  warehouseId: number;
  warehouseName: string;
  quantity: number;
  issueDate: string;
  issuedTo: string;
  referenceNo: string;
  availableStockAfter?: number;
}

export interface StockMovement {
  movementId: number;
  itemId: number;
  itemName: string;
  categoryName?: string;
  unit: string;
  warehouseId: number;
  warehouseName: string;
  movementType: MovementType;
  quantity: number;
  movementDate: string;
  referenceNo: string;
}

export interface StockLevel {
  itemId: number;
  itemName: string;
  categoryName: string;
  unit: string;
  reorderLevel: number;
  unitPrice: number;
  warehouseId: number;
  warehouseName: string;
  totalReceipts: number;
  totalIssues: number;
  availableStock: number;
  stockValue: number;
  status: 'IN_STOCK' | 'LOW' | 'CRITICAL' | 'OUT_OF_STOCK';
}

export interface LowStockAlert {
  itemId: number;
  itemName: string;
  warehouseId: number;
  warehouseName: string;
  unit: string;
  availableQuantity: number;
  reorderLevel: number;
  status: 'LOW' | 'CRITICAL';
}

export interface DashboardSummary {
  totalItems: number;
  totalWarehouses: number;
  totalSuppliers: number;
  totalStockUnits: number;
  totalStockValue: number;
  lowStockCount: number;
  recentMovementsCount: number;
  recentReceiptsCount: number;
  recentIssuesCount: number;
  inStockCount: number;
  lowStockBreakdownCount: number;
  outOfStockCount: number;
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}
