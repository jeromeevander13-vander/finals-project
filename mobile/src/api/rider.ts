import { apiClient, apiErrorMessage } from './http';

export type RiderDelivery = {
  id: number;
  order_number: string;
  order_status: string;
  payment_method: string;
  payment_status: string;
  total_amount: string | number;
  shipping_address: string;
  created_at: string;
  customer: {
    name: string;
    email: string;
    phone: string | null;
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

type DataResponse<T> = { data: T };

async function request<T>(operation: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const response = await operation();
    return response.data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, fallback));
  }
}

export async function fetchRiderDeliveries(): Promise<RiderDelivery[]> {
  const response = await request(
    () => apiClient.get<DataResponse<RiderDelivery[]>>('/v1/rider/orders?per_page=50'),
    'Unable to load your assigned deliveries.',
  );
  return response.data;
}

export async function markRiderDeliveryDelivered(orderId: number): Promise<RiderDelivery> {
  const response = await request(
    () =>
      apiClient.patch<DataResponse<RiderDelivery>>(
        `/v1/rider/orders/${orderId}/status`,
        {},
      ),
    'Unable to update this delivery.',
  );
  return response.data;
}
