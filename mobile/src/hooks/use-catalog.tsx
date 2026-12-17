import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAxiosError } from 'axios';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { apiClient, apiErrorMessage } from '@/api/http';

export type CatalogCategory = {
  id: string;
  name: string;
  imageUri: string | null;
};

export type CatalogProduct = {
  id: string;
  name: string;
  categoryId: string;
  imageUri: string | null;
  subtitle: string;
  price: number;
  originalPrice: number | null;
  tag: string | null;
  stock: number;
  shippingFee: number;
};

export type OrderStatus = 'Pending' | 'Packing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export type CatalogOrderLine = {
  productId: string;
  productName: string;
  categoryName: string;
  quantity: number;
  unitPrice: number;
  unitShippingFee: number;
};

export type CatalogOrder = {
  id: string;
  numericId: number;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: CatalogOrderLine[];
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  total: number;
  paymentMethod: 'Cash on Delivery' | 'Online';
  status: OrderStatus;
  createdAt: string;
};

export type VoucherQuote = {
  code: string;
  name: string;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
};

type CatalogProductResponse = {
  id: number;
  category_id: number;
  name: string;
  description: string | null;
  price: string | number;
  original_price: string | number | null;
  stock_qty: number;
  image_url: string | null;
  category?: { id: number; name: string; image_url?: string | null } | null;
};

type OrderResponse = {
  id: number;
  order_number: string;
  order_status: string;
  payment_method: string;
  subtotal: string | number;
  delivery_fee: string | number;
  discount_amount: string | number;
  total_amount: string | number;
  shipping_address: string;
  created_at: string;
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
type Cart = Record<string, number>;

type CatalogContextValue = {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  orders: CatalogOrder[];
  cart: Cart;
  isCatalogLoading: boolean;
  isOrdersLoading: boolean;
  catalogError: string | null;
  setCartQuantity: (productId: string, quantity: number) => void;
  refreshCartProducts: (productIds: string[]) => Promise<string | null>;
  refreshCatalog: (search?: string, categoryId?: string | null) => Promise<void>;
  refreshOrders: () => Promise<void>;
  validateVoucher: (code: string, items: { product_id: number; quantity: number }[]) => Promise<VoucherQuote>;
  placeOrder: (input: {
    items: { product_id: number; quantity: number }[];
    voucher_code?: string;
    payment_method: 'cash_on_delivery' | 'gcash';
    shipping_address: string;
  }) => Promise<CatalogOrder>;
  cancelOrder: (orderId: string) => Promise<CatalogOrder>;
};

const CART_STORAGE_KEY = '@grabit/customer-cart';
const CatalogContext = createContext<CatalogContextValue | null>(null);

function mapProduct(product: CatalogProductResponse): CatalogProduct {
  return {
    id: String(product.id),
    name: product.name,
    categoryId: String(product.category_id),
    imageUri: product.image_url,
    subtitle: product.description ?? '',
    price: Number(product.price),
    originalPrice: product.original_price === null ? null : Number(product.original_price),
    tag: null,
    stock: product.stock_qty,
    shippingFee: 0,
  };
}

function mapStatus(status: string): OrderStatus {
  switch (status) {
    case 'confirmed':
    case 'processing':
    case 'ready_for_pickup':
      return 'Packing';
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
    case 'failed':
      return 'Cancelled';
    default:
      return 'Pending';
  }
}

function mapOrder(order: OrderResponse): CatalogOrder {
  return {
    id: order.order_number,
    numericId: order.id,
    customerName: '',
    customerEmail: '',
    shippingAddress: order.shipping_address,
    items: order.items.map((item) => ({
      productId: String(item.product_id ?? item.id),
      productName: item.product_name,
      categoryName: '',
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      unitShippingFee: 0,
    })),
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.delivery_fee),
    discountAmount: Number(order.discount_amount),
    total: Number(order.total_amount),
    paymentMethod: order.payment_method === 'cash_on_delivery' ? 'Cash on Delivery' : 'Online',
    status: mapStatus(order.order_status),
    createdAt: order.created_at,
  };
}

function errorText(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    return apiErrorMessage(error, fallback);
  }
  return error instanceof Error ? error.message : fallback;
}

export function CatalogProvider({ children }: PropsWithChildren) {
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [orders, setOrders] = useState<CatalogOrder[]>([]);
  const [cart, setCart] = useState<Cart>({});
  const [cartReady, setCartReady] = useState(false);
  const [isCatalogLoading, setIsCatalogLoading] = useState(false);
  const [isOrdersLoading, setIsOrdersLoading] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const catalogRequestId = useRef(0);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then((savedCart) => {
        if (!active || !savedCart) {
          return;
        }
        const parsed: unknown = JSON.parse(savedCart);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const validCart = Object.fromEntries(
            Object.entries(parsed).filter(
              ([, quantity]) => Number.isInteger(quantity) && Number(quantity) > 0,
            ),
          ) as Cart;
          setCart(validCart);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCatalogError(`Could not restore your saved cart: ${errorText(error, 'Storage error')}`);
        }
      })
      .finally(() => {
        if (active) {
          setCartReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartReady) {
      return;
    }
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart)).catch((error: unknown) => {
      setCatalogError(`Could not save your cart: ${errorText(error, 'Storage error')}`);
    });
  }, [cart, cartReady]);

  const refreshCatalog = useCallback(async (search = '', categoryId: string | null = null) => {
    const requestId = ++catalogRequestId.current;
    setIsCatalogLoading(true);
    setCatalogError(null);
    try {
      const query = new URLSearchParams({ per_page: '50' });
      if (search.trim()) {
        query.set('search', search.trim());
      }
      if (categoryId) {
        query.set('category_id', categoryId);
      }
      const [categoryResponse, productResponse] = await Promise.all([
        apiClient.get<DataResponse<{ id: number; name: string; image_url?: string | null }[]>>(
          '/v1/categories',
        ),
        apiClient.get<DataResponse<CatalogProductResponse[]>>(`/v1/products?${query.toString()}`),
      ]);
      if (requestId === catalogRequestId.current) {
        setCategories(
          categoryResponse.data.data.map((category) => ({
            id: String(category.id),
            name: category.name,
            imageUri: category.image_url ?? null,
          })),
        );
        setProducts(productResponse.data.data.map(mapProduct));
      }
    } catch (error) {
      if (requestId === catalogRequestId.current) {
        setCatalogError(errorText(error, 'Unable to load the store catalog.'));
      }
    } finally {
      if (requestId === catalogRequestId.current) {
        setIsCatalogLoading(false);
      }
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    setIsOrdersLoading(true);
    try {
      const response = await apiClient.get<DataResponse<OrderResponse[]>>('/v1/orders?per_page=50');
      setOrders(response.data.data.map(mapOrder));
    } catch (error) {
      setCatalogError(errorText(error, 'Unable to load your orders.'));
    } finally {
      setIsOrdersLoading(false);
    }
  }, []);

  const setCartQuantity = useCallback((productId: string, quantity: number) => {
    setCart((current) => {
      const next = { ...current };
      if (quantity > 0) {
        next[productId] = quantity;
      } else {
        delete next[productId];
      }
      return next;
    });
  }, []);

  const refreshCartProducts = useCallback(
    async (productIds: string[]) => {
      const results = await Promise.all(
        productIds.map(async (id) => {
          try {
            const response = await apiClient.get<DataResponse<CatalogProductResponse>>(
              `/v1/products/${id}`,
            );
            return { id, product: mapProduct(response.data.data) };
          } catch (error) {
            if (isAxiosError(error) && error.response?.status === 404) {
              return { id, product: null };
            }
            throw error;
          }
        }),
      );
      let cartChanged = false;
      const unavailable = results.some(({ product }) => product === null);
      results.forEach(({ id, product }) => {
        if (!product) {
          setCartQuantity(id, 0);
          cartChanged = true;
          return;
        }
        setProducts((current) => [
          ...current.filter((item) => item.id !== product.id),
          product,
        ]);
        if (cart[id] > product.stock) {
          setCartQuantity(id, product.stock);
          cartChanged = true;
        }
      });

      if (unavailable) {
        return 'Unavailable products were removed from your cart.';
      }
      return cartChanged ? 'Cart quantities were updated to match available stock.' : null;
    },
    [cart, setCartQuantity],
  );

  const validateVoucher = useCallback(
    async (code: string, items: { product_id: number; quantity: number }[]) => {
      const response = await apiClient.post<DataResponse<{
        code: string;
        name: string;
        subtotal: string | number;
        delivery_fee: string | number;
        discount_amount: string | number;
        total_amount: string | number;
      }>>('/v1/vouchers/validate', { code, items });
      return {
        code: response.data.data.code,
        name: response.data.data.name,
        subtotal: Number(response.data.data.subtotal),
        deliveryFee: Number(response.data.data.delivery_fee),
        discountAmount: Number(response.data.data.discount_amount),
        totalAmount: Number(response.data.data.total_amount),
      };
    },
    [],
  );

  const placeOrder = useCallback(
    async (input: {
      items: { product_id: number; quantity: number }[];
      voucher_code?: string;
      payment_method: 'cash_on_delivery' | 'gcash';
      shipping_address: string;
    }) => {
      const response = await apiClient.post<DataResponse<OrderResponse>>('/v1/orders', input);
      const order = mapOrder(response.data.data);
      setOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
      await refreshCatalog();
      return order;
    },
    [refreshCatalog],
  );

  const cancelOrder = useCallback(
    async (orderId: string) => {
      const existingOrder = orders.find(
        (item) => item.id === orderId || String(item.numericId) === orderId,
      );
      const targetId = existingOrder?.numericId ?? Number(orderId);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        throw new Error('Unable to identify this order.');
      }

      try {
        const response = await apiClient.patch<DataResponse<OrderResponse>>(
          `/v1/orders/${targetId}/cancel`,
        );
        const updatedOrder = mapOrder(response.data.data);
        setOrders((current) =>
          current.map((item) => (item.numericId === targetId ? updatedOrder : item)),
        );
        await refreshCatalog();
        return updatedOrder;
      } catch (error) {
        throw new Error(errorText(error, 'Unable to cancel this order.'));
      }
    },
    [orders, refreshCatalog],
  );

  const value = useMemo(
    () => ({
      categories,
      products,
      orders,
      cart,
      isCatalogLoading,
      isOrdersLoading,
      catalogError,
      setCartQuantity,
      refreshCartProducts,
      refreshCatalog,
      refreshOrders,
      validateVoucher,
      placeOrder,
      cancelOrder,
    }),
    [
      categories,
      products,
      orders,
      cart,
      isCatalogLoading,
      isOrdersLoading,
      catalogError,
      setCartQuantity,
      refreshCartProducts,
      refreshCatalog,
      refreshOrders,
      validateVoucher,
      placeOrder,
      cancelOrder,
    ],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error('useCatalog must be used within a CatalogProvider.');
  }
  return context;
}