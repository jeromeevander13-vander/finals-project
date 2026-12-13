import { apiFetch } from './client';

export type AdminOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'ready_for_pickup'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export type AdminOrderFilter =
  | 'all'
  | 'pending'
  | 'packing'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type AdminMetrics = {
  net_revenue: number;
  total_orders: number;
  net_profit: number | null;
  cost_tracking_missing: number;
  low_stock_alerts: number;
  pending_orders: number;
};

export type AdminProduct = {
  id: number;
  name: string;
  description: string | null;
  category_id: number;
  category_name: string | null;
  image_url: string | null;
  price: string | number;
  cost_price: string | number | null;
  stock_qty: number;
  low_stock_threshold: number;
  is_active: boolean;
};

export type AdminProductInput = {
  category_id: number;
  name: string;
  description: string | null;
  base_price: number;
  cost_price: number | null;
  stock_qty: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_active: boolean;
};

export type AdminCategory = {
  id: number;
  name: string;
  slug: string;
  image_url: string | null;
  is_active: boolean;
};

export type AdminOrder = {
  id: number;
  order_number: string;
  order_status: AdminOrderStatus;
  payment_method: string;
  payment_status: string;
  subtotal: string | number;
  delivery_fee: string | number;
  discount_amount: string | number;
  total_amount: string | number;
  shipping_address: string;
  notes: string | null;
  created_at: string;
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
  } | null;
  rider: {
    id: number;
    name: string;
  } | null;
  items: {
    id: number;
    product_id: number | null;
    product_name: string;
    quantity: number;
    unit_price: string | number;
    line_total: string | number;
  }[];
};

export type AdminRider = {
  id: number;
  name: string;
};

export type AdminDashboardData = {
  metrics: AdminMetrics;
  low_stock_products: AdminProduct[];
};

type DataResponse<T> = {
  data: T;
};

type PagedResponse<T> = {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    total: number;
  };
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await apiFetch(path, { ...options, headers });
  const body = await response.text();
  let payload: unknown;

  if (body.trim()) {
    try {
      payload = JSON.parse(body);
    } catch (error) {
      if (!(error instanceof SyntaxError)) {
        throw error;
      }

      throw new Error(`The admin API returned a non-JSON response (HTTP ${response.status}).`);
    }
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === 'object'
        ? (payload as { message?: string; errors?: Record<string, string[]> })
        : undefined;
    const validationMessage = errorPayload?.errors
      ? Object.values(errorPayload.errors).flat()[0]
      : undefined;

    throw new Error(
      validationMessage || errorPayload?.message || `Admin request failed (${response.status}).`,
    );
  }

  if (payload === undefined) {
    throw new Error(`The admin API returned an empty response (HTTP ${response.status}).`);
  }

  return payload as T;
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  const response = await request<DataResponse<AdminDashboardData>>('/v1/admin/dashboard');
  return response.data;
}

export async function fetchAdminOrders(
  status: AdminOrderFilter,
): Promise<PagedResponse<AdminOrder>> {
  const query = new URLSearchParams({ status, per_page: '50' });
  return request<PagedResponse<AdminOrder>>(`/v1/admin/orders?${query.toString()}`);
}

export async function fetchAdminProducts(
  search = '',
  categoryId: number | null = null,
): Promise<PagedResponse<AdminProduct>> {
  const query = new URLSearchParams({ per_page: '50' });

  if (search.trim()) {
    query.set('search', search.trim());
  }
  if (categoryId !== null) {
    query.set('category_id', String(categoryId));
  }

  return request<PagedResponse<AdminProduct>>(`/v1/admin/products?${query.toString()}`);
}

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  const response = await request<DataResponse<AdminCategory[]>>('/v1/admin/categories');
  return response.data;
}

export async function createAdminCategory(input: {
  name: string;
  image_url?: string;
}): Promise<AdminCategory> {
  const response = await request<DataResponse<AdminCategory>>('/v1/admin/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function createAdminProduct(input: AdminProductInput): Promise<AdminProduct> {
  const response = await request<DataResponse<AdminProduct>>('/v1/admin/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function updateAdminProduct(
  productId: number,
  input: AdminProductInput,
): Promise<AdminProduct> {
  const response = await request<DataResponse<AdminProduct>>(`/v1/admin/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return response.data;
}

export async function fetchAdminRiders(): Promise<AdminRider[]> {
  const response = await request<DataResponse<AdminRider[]>>('/v1/admin/riders');
  return response.data;
}

export async function updateAdminOrder(
  orderId: number,
  changes: { order_status: AdminOrderStatus; rider_id: number | null },
): Promise<AdminOrder> {
  const response = await request<DataResponse<AdminOrder>>(`/v1/admin/orders/${orderId}`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
  return response.data;
}

export async function adjustAdminProductStock(
  productId: number,
  quantityChange: number,
  reason: string,
): Promise<AdminProduct> {
  const response = await request<DataResponse<AdminProduct>>(
    `/v1/admin/products/${productId}/stock`,
    {
      method: 'PATCH',
      body: JSON.stringify({ quantity_change: quantityChange, reason }),
    },
  );
  return response.data;
}
