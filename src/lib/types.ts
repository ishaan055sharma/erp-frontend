export type Role = "ADMIN" | "SALES" | "WAREHOUSE" | "ACCOUNTS";

export type User = { id: string; name: string; email: string; role: Role };

export type CustomerType = "RETAIL" | "WHOLESALE" | "DISTRIBUTOR";
export type CustomerStatus = "LEAD" | "ACTIVE" | "INACTIVE";

export type Customer = {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  businessName?: string | null;
  gstNumber?: string | null;
  customerType: CustomerType;
  address?: string | null;
  status: CustomerStatus;
  followUpDate?: string | null;
  notes?: string | null;
  createdAt?: string;
  followUps?: FollowUp[];
  challans?: Challan[];
};

export type FollowUp = {
  id: string;
  note: string;
  followUpAt?: string | null;
  createdAt?: string;
};

export type Product = {
  id: string;
  name: string;
  sku: string;
  category?: string | null;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location?: string | null;
  createdAt?: string;
  stockMovements?: StockMovement[];
};

export type StockMovement = {
  id: string;
  quantity: number;
  type: "IN" | "OUT";
  reason?: string | null;
  createdAt?: string;
};

export type ChallanStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export type ChallanItem = {
  id?: string;
  productId?: string;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
};

export type Challan = {
  id: string;
  challanNumber: string;
  customerId: string;
  status: ChallanStatus;
  totalQuantity: number;
  createdAt: string;
  customer?: Partial<Customer> & { name: string; mobile: string };
  items?: ChallanItem[];
};

export type Pagination = { page: number; limit: number; total: number; totalPages: number };
export type Paged<T> = { data: T[]; pagination: Pagination };
