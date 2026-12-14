import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SymbolView } from 'expo-symbols';

import { markRiderDeliveryDelivered, fetchRiderDeliveries } from '@/api/rider';
import type { RiderDelivery } from '@/api/rider';
import { GrabItLogo } from '@/components/grabit-logo';
import { useAuth } from '@/hooks/use-auth';

function formatPrice(value: string | number): string {
  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatStatus(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Pending',
    confirmed: 'Confirmed',
    processing: 'Packing',
    ready_for_pickup: 'Ready for pickup',
    out_for_delivery: 'Out for delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    failed: 'Failed',
  };
  return labels[status] ?? status.replace(/_/g, ' ');
}

function DeliveryCard({
  order,
  isUpdating,
  onMarkDelivered,
}: {
  order: RiderDelivery;
  isUpdating: boolean;
  onMarkDelivered: () => void;
}) {
  const isCod = order.payment_method === 'cash_on_delivery';
  const isDelivered = order.order_status === 'delivered';
  const isOutForDelivery = order.order_status === 'out_for_delivery';
  const shouldCollectCod = isCod && order.payment_status !== 'paid';
  const statusStyle = isDelivered
    ? styles.deliveredPill
    : isOutForDelivery
      ? styles.inTransitPill
      : styles.waitingPill;

  return (
    <View style={styles.deliveryCard}>
      <View style={styles.deliveryTopRow}>
        <View>
          <Text style={styles.orderNumber}>{order.order_number}</Text>
          <Text style={styles.orderDate}>
            {new Date(order.created_at).toLocaleDateString('en-PH', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </Text>
        </View>
        <View style={[styles.statusPill, statusStyle]}>
          <Text style={styles.statusText}>{formatStatus(order.order_status)}</Text>
        </View>
      </View>

      <View style={styles.separator} />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>CUSTOMER</Text>
        <Text style={styles.customerName}>{order.customer?.name ?? 'Customer'}</Text>
        <Text style={styles.detailText}>{order.customer?.phone || 'No phone number provided'}</Text>
        <Text style={styles.detailText}>{order.customer?.email ?? ''}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>DELIVERY ADDRESS</Text>
        <View style={styles.addressRow}>
          <SymbolView
            name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
            size={18}
            tintColor="#D87536"
          />
          <Text style={styles.addressText}>{order.shipping_address}</Text>
        </View>
      </View>

      {order.items.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ORDER ITEMS</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Text numberOfLines={1} style={styles.itemName}>
                {item.quantity} × {item.product_name}
              </Text>
              <Text style={styles.itemTotal}>{formatPrice(item.line_total)}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.paymentCard}>
        <View>
          <Text style={styles.sectionLabel}>
            {isDelivered && isCod
              ? 'COD COLLECTED'
              : shouldCollectCod
                ? 'CASH TO COLLECT'
                : 'PAYMENT'}
          </Text>
          <Text style={styles.paymentMethod}>
            {isCod ? 'Cash on delivery' : order.payment_method.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.paymentAmount}>
          {shouldCollectCod || (isDelivered && isCod)
            ? formatPrice(order.total_amount)
            : order.payment_status.toUpperCase()}
        </Text>
      </View>

      {isOutForDelivery ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mark order ${order.order_number} as delivered`}
          disabled={isUpdating}
          onPress={onMarkDelivered}
          style={({ pressed }) => [
            styles.deliveredButton,
            pressed && !isUpdating && styles.pressed,
            isUpdating && styles.disabledButton,
          ]}>
          {isUpdating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <SymbolView
                name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
                size={19}
                tintColor="#FFFFFF"
              />
              <Text style={styles.deliveredButtonText}>Mark as Delivered</Text>
            </>
          )}
        </Pressable>
      ) : (
        <Text style={styles.deliveryHint}>
          {isDelivered
            ? 'Delivery completed'
            : order.order_status === 'cancelled' || order.order_status === 'failed'
              ? 'This order is no longer active'
              : 'Waiting for dispatch'}
        </Text>
      )}
    </View>
  );
}

export function RiderDeliveriesScreen() {
  const { signOut, user } = useAuth();
  const [orders, setOrders] = useState<RiderDelivery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [updatingIds, setUpdatingIds] = useState<Set<number>>(() => new Set());
  const [error, setError] = useState<string | null>(null);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const loadOrders = useCallback(async (showInitialLoader = false) => {
    if (showInitialLoader) {
      setIsLoading(true);
    }
    setError(null);
    try {
      setOrders(await fetchRiderDeliveries());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load your assigned deliveries.',
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadOrders(true));
    const timer = setInterval(() => void loadOrders(), 15000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  async function markDelivered(orderId: number) {
    setError(null);
    setUpdatingIds((current) => new Set(current).add(orderId));
    try {
      const updatedOrder = await markRiderDeliveryDelivered(orderId);
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? updatedOrder : order)),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : 'Unable to update this delivery.',
      );
    } finally {
      setUpdatingIds((current) => {
        const next = new Set(current);
        next.delete(orderId);
        return next;
      });
    }
  }

  async function handleSignOut() {
    setSignOutError(null);
    setIsSigningOut(true);
    try {
      await signOut();
    } catch (requestError) {
      setSignOutError(
        requestError instanceof Error ? requestError.message : 'Unable to sign out. Please try again.',
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  const activeCount = orders.filter((order) => order.order_status === 'out_for_delivery').length;
  const codToCollect = orders.reduce(
    (total, order) =>
      order.order_status === 'out_for_delivery' &&
      order.payment_method === 'cash_on_delivery' &&
      order.payment_status !== 'paid'
        ? total + Number(order.total_amount)
        : total,
    0,
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.brand}>
          <GrabItLogo size={46} />
          <View>
            <Text style={styles.brandName}>GrabIt</Text>
            <Text style={styles.brandSubtitle}>Rider deliveries</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          disabled={isSigningOut}
          onPress={() => void handleSignOut()}
          style={styles.signOutButton}>
          {isSigningOut ? (
            <ActivityIndicator size="small" color="#D87536" />
          ) : (
            <Text style={styles.signOutText}>Sign out</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing || isLoading}
            onRefresh={() => {
              setIsRefreshing(true);
              void loadOrders();
            }}
            tintColor="#D87536"
          />
        }>
        <View style={styles.greeting}>
          <Text style={styles.greetingTitle}>Hello, {user?.name?.split(' ')[0] ?? 'Rider'}</Text>
          <Text style={styles.greetingSubtitle}>Here are your assigned deliveries.</Text>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>ACTIVE DELIVERIES</Text>
            <Text style={styles.summaryValue}>{activeCount}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>COD TO COLLECT</Text>
            <Text style={styles.summaryValue}>{formatPrice(codToCollect)}</Text>
          </View>
        </View>

        {error && (
          <View accessibilityRole="alert" style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void loadOrders(true)} style={styles.retryButton}>
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        )}
        {signOutError && (
          <View accessibilityRole="alert" style={styles.errorCard}>
            <Text style={styles.errorText}>{signOutError}</Text>
          </View>
        )}

        {isLoading && orders.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator color="#D87536" size="large" />
            <Text style={styles.emptyText}>Loading assigned deliveries…</Text>
          </View>
        ) : orders.length > 0 ? (
          <View style={styles.orderList}>
            {orders.map((order) => (
              <DeliveryCard
                key={order.id}
                order={order}
                isUpdating={updatingIds.has(order.id)}
                onMarkDelivered={() => void markDelivered(order.id)}
              />
            ))}
          </View>
        ) : error ? null : (
          <View style={styles.emptyCard}>
            <SymbolView
              name={{ ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' }}
              size={32}
              tintColor="#D87536"
            />
            <Text style={styles.emptyTitle}>No deliveries assigned</Text>
            <Text style={styles.emptyText}>New assignments will appear here automatically.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAF6F2',
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE6E0',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    color: '#302820',
    fontSize: 19,
    fontWeight: '800',
  },
  brandSubtitle: {
    marginTop: 1,
    color: '#8C8279',
    fontSize: 11,
    fontWeight: '600',
  },
  signOutButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFF2E9',
  },
  signOutText: {
    color: '#B65C20',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 36,
  },
  greeting: {
    paddingTop: 24,
    paddingBottom: 18,
  },
  greetingTitle: {
    color: '#302820',
    fontSize: 25,
    fontWeight: '800',
  },
  greetingSubtitle: {
    marginTop: 5,
    color: '#81776E',
    fontSize: 13,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  summaryCard: {
    flex: 1,
    minHeight: 82,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#EFE8E1',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  summaryLabel: {
    color: '#8C8279',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  summaryValue: {
    marginTop: 7,
    color: '#302820',
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  orderList: {
    gap: 14,
  },
  deliveryCard: {
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE8E1',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  deliveryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  orderNumber: {
    color: '#302820',
    fontSize: 14,
    fontWeight: '800',
  },
  orderDate: {
    marginTop: 4,
    color: '#92877E',
    fontSize: 11,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 13,
  },
  deliveredPill: {
    backgroundColor: '#E8F4EA',
  },
  inTransitPill: {
    backgroundColor: '#FFF0E4',
  },
  waitingPill: {
    backgroundColor: '#F1EFED',
  },
  statusText: {
    color: '#665B52',
    fontSize: 10,
    fontWeight: '800',
  },
  separator: {
    height: 1,
    marginVertical: 14,
    backgroundColor: '#F0EBE6',
  },
  section: {
    marginBottom: 13,
  },
  sectionLabel: {
    marginBottom: 5,
    color: '#9A8F86',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.45,
  },
  customerName: {
    color: '#393129',
    fontSize: 14,
    fontWeight: '700',
  },
  detailText: {
    marginTop: 3,
    color: '#756B63',
    fontSize: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  addressText: {
    flex: 1,
    color: '#393129',
    fontSize: 13,
    lineHeight: 19,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 3,
  },
  itemName: {
    flex: 1,
    color: '#62584F',
    fontSize: 12,
  },
  itemTotal: {
    color: '#62584F',
    fontSize: 12,
    fontWeight: '600',
  },
  paymentCard: {
    marginTop: 2,
    marginBottom: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 13,
    backgroundColor: '#FAF6F2',
  },
  paymentMethod: {
    color: '#756B63',
    fontSize: 11,
  },
  paymentAmount: {
    color: '#302820',
    fontSize: 16,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  deliveredButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    backgroundColor: '#E96B24',
  },
  deliveredButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  deliveryHint: {
    paddingVertical: 10,
    color: '#84796F',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  loading: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyCard: {
    minHeight: 200,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    padding: 24,
    borderWidth: 1,
    borderColor: '#EFE8E1',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  emptyTitle: {
    color: '#393129',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyText: {
    color: '#84796F',
    fontSize: 12,
    textAlign: 'center',
  },
  errorCard: {
    marginBottom: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#F4C9C0',
    borderRadius: 13,
    backgroundColor: '#FFF1EE',
  },
  errorText: {
    color: '#A63E31',
    fontSize: 12,
    lineHeight: 18,
  },
  retryButton: {
    alignSelf: 'flex-start',
    marginTop: 7,
  },
  retryText: {
    color: '#A63E31',
    fontSize: 12,
    fontWeight: '800',
  },
});
