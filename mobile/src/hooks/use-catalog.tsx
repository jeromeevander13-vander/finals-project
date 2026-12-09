import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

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

export type OrderStatus = 'Pending' | 'Preparing' | 'Out for Delivery' | 'Delivered';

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
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: CatalogOrderLine[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: 'Cash on Delivery' | 'GCash';
  status: OrderStatus;
  createdAt: string;
};

export type CatalogProductInput = Omit<CatalogProduct, 'id'>;
export type NewCatalogOrder = Omit<CatalogOrder, 'id' | 'status' | 'createdAt'>;

type CatalogContextValue = {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  orders: CatalogOrder[];
  addCategory: (name: string, imageUri: string | null) => void;
  deleteCategory: (categoryId: string) => void;
  addProduct: (product: CatalogProductInput) => void;
  updateProduct: (productId: string, product: CatalogProductInput) => void;
  deleteProduct: (productId: string) => void;
  placeOrder: (order: NewCatalogOrder) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CatalogProvider({ children }: PropsWithChildren) {
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [orders, setOrders] = useState<CatalogOrder[]>([]);

  const addCategory = useCallback(
    (rawName: string, imageUri: string | null) => {
      const name = rawName.trim();

      if (!name) {
        throw new Error('Enter a category name.');
      }

      if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
        throw new Error('A category with this name already exists.');
      }

      setCategories((current) => [...current, { id: createId('category'), name, imageUri }]);
    },
    [categories],
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      const category = categories.find((item) => item.id === categoryId);

      if (!category) {
        throw new Error('This category is no longer available.');
      }

      if (products.some((product) => product.categoryId === categoryId)) {
        throw new Error(`Remove or reassign products in ${category.name} before deleting it.`);
      }

      setCategories((current) => current.filter((item) => item.id !== categoryId));
    },
    [categories, products],
  );

  const addProduct = useCallback(
    (product: CatalogProductInput) => {
      if (!categories.some((category) => category.id === product.categoryId)) {
        throw new Error('Choose an existing category for this product.');
      }

      if (!Number.isFinite(product.shippingFee) || product.shippingFee < 0) {
        throw new Error('Shipping fee must be a non-negative amount.');
      }

      setProducts((current) => [...current, { ...product, id: createId('product') }]);
    },
    [categories],
  );

  const updateProduct = useCallback(
    (productId: string, product: CatalogProductInput) => {
      if (!categories.some((category) => category.id === product.categoryId)) {
        throw new Error('Choose an existing category for this product.');
      }

      if (!Number.isFinite(product.shippingFee) || product.shippingFee < 0) {
        throw new Error('Shipping fee must be a non-negative amount.');
      }

      if (!products.some((item) => item.id === productId)) {
        throw new Error('This product is no longer available.');
      }

      setProducts((current) =>
        current.map((item) => (item.id === productId ? { ...product, id: productId } : item)),
      );
    },
    [categories, products],
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      if (!products.some((product) => product.id === productId)) {
        throw new Error('This product is no longer available.');
      }

      setProducts((current) => current.filter((product) => product.id !== productId));
    },
    [products],
  );

  const placeOrder = useCallback(
    (order: NewCatalogOrder) => {
      if (order.items.length === 0) {
        throw new Error('Add an item before placing an order.');
      }

      for (const item of order.items) {
        const product = products.find((current) => current.id === item.productId);

        if (!product || product.stock < item.quantity) {
          throw new Error(`${item.productName} is no longer available in that quantity.`);
        }
      }

      const placedOrder: CatalogOrder = {
        ...order,
        id: createId('order').toUpperCase(),
        status: 'Pending',
        createdAt: new Date().toISOString(),
      };

      setOrders((current) => [placedOrder, ...current]);
      setProducts((current) =>
        current.map((product) => {
          const orderedQuantity =
            order.items.find((item) => item.productId === product.id)?.quantity ?? 0;

          return orderedQuantity > 0
            ? { ...product, stock: product.stock - orderedQuantity }
            : product;
        }),
      );
    },
    [products],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      if (!orders.some((order) => order.id === orderId)) {
        throw new Error('This order is no longer available.');
      }

      setOrders((current) =>
        current.map((order) => (order.id === orderId ? { ...order, status } : order)),
      );
    },
    [orders],
  );

  const value = useMemo(
    () => ({
      categories,
      products,
      orders,
      addCategory,
      deleteCategory,
      addProduct,
      updateProduct,
      deleteProduct,
      placeOrder,
      updateOrderStatus,
    }),
    [
      addCategory,
      addProduct,
      categories,
      deleteCategory,
      deleteProduct,
      orders,
      placeOrder,
      products,
      updateOrderStatus,
      updateProduct,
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
