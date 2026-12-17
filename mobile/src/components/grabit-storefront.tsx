import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import {
  AnimatedBottomSheet,
  SkeletonPulse,
  SpringPressable,
  ToastBanner,
  impactLight,
  notifySuccess,
} from '@/components/animated-ui';
import { ShopTab, ShopTabBar } from '@/components/shop-tab-bar';
import { useAuth } from '@/hooks/use-auth';
import type { CatalogCategory, CatalogOrder, CatalogProduct } from '@/hooks/use-catalog';
import { useCatalog } from '@/hooks/use-catalog';
import type { AppThemePalette } from '@/theme/app-theme';
import { formatCurrency, useAppTheme } from '@/theme/app-theme';

type GrabitStorefrontProps = {
  isSigningOut: boolean;
  onSignOut: () => void;
  signOutError: string | null;
  onCancelOrder?: (orderId: string) => Promise<void>;
};

function formatPrice(amount: number): string {
  return formatCurrency(amount);
}

function ProductCard({
  product,
  categoryName,
  index,
  width,
  quantity,
  isWishlisted,
  palette,
  styles,
  onAdd,
  onToggleWishlist,
  onViewDetails,
}: {
  product: CatalogProduct;
  categoryName: string;
  index: number;
  width: number;
  quantity: number;
  isWishlisted: boolean;
  palette: ReturnType<typeof useAppTheme>['palette'];
  styles: StorefrontStyles;
  onAdd: () => void;
  onToggleWishlist: () => void;
  onViewDetails: () => void;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 45).duration(360)}>
      <SpringPressable
        accessibilityLabel={`View ${product.name} details`}
        accessibilityRole="button"
        onPress={onViewDetails}
        style={[styles.productCard, { width }]}>
        <View style={styles.productArt}>
          {product.imageUri ? (
            <Image
              accessibilityLabel={`${product.name} product image`}
              contentFit="cover"
              source={{ uri: product.imageUri }}
              style={styles.productImage}
            />
          ) : (
            <>
              <View style={styles.artOrb} />
              <SymbolView
                accessibilityLabel={`${product.name} product placeholder`}
                name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
                size={44}
                tintColor={palette.orange}
              />
            </>
          )}
          {product.tag && (
            <View style={styles.productBadge}>
              <Text numberOfLines={1} style={styles.productBadgeText}>
                {product.tag}
              </Text>
            </View>
          )}
          <SpringPressable
            accessibilityRole="button"
            accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            onPress={(event) => {
              event.stopPropagation();
              onToggleWishlist();
            }}
            style={styles.wishlistButton}>
            <SymbolView
              name={{
                ios: isWishlisted ? 'heart.fill' : 'heart',
                android: isWishlisted ? 'favorite' : 'favorite_border',
                web: isWishlisted ? 'favorite' : 'favorite_border',
              }}
              size={17}
              tintColor={isWishlisted ? palette.orange : palette.muted}
            />
          </SpringPressable>
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productCategory}>{categoryName}</Text>
          <Text numberOfLines={1} style={styles.productName}>
            {product.name}
          </Text>
          <Text numberOfLines={1} style={styles.productDetail}>
            {product.subtitle}
          </Text>
          <Text style={product.stock > 0 ? styles.stockAvailable : styles.stockUnavailable}>
            {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
          </Text>
          <View style={styles.productBuyRow}>
            <View style={styles.priceGroup}>
              <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
              {product.originalPrice !== null && (
                <Text style={styles.originalPrice}>{formatPrice(product.originalPrice)}</Text>
              )}
            </View>
            <SpringPressable
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name} to cart`}
              disabled={product.stock === 0 || quantity >= product.stock}
              onPress={(event) => {
                event.stopPropagation();
                onAdd();
              }}
              style={[
                styles.addButton,
                (product.stock === 0 || quantity >= product.stock) && styles.disabledAddButton,
              ]}>
              <Text style={styles.addButtonPlus}>{product.stock === 0 ? '' : '+'}</Text>
              <Text style={styles.addButtonText}>
                {product.stock === 0 ? 'Sold out' : quantity > 0 ? `${quantity} · Add` : 'Add'}
              </Text>
            </SpringPressable>
          </View>
        </View>
      </SpringPressable>
    </Animated.View>
  );
}

function QuantityControl({
  styles,
  quantity,
  onDecrease,
  onIncrease,
}: {
  styles: StorefrontStyles;
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={styles.quantityControl}>
      <SpringPressable
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        onPress={() => {
          impactLight();
          onDecrease();
        }}
        style={styles.quantityButton}>
        <Text style={styles.quantitySign}>−</Text>
      </SpringPressable>
      <Text style={styles.quantityText}>{quantity}</Text>
      <SpringPressable
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        onPress={() => {
          impactLight();
          onIncrease();
        }}
        style={styles.quantityButton}>
        <Text style={styles.quantitySign}>+</Text>
      </SpringPressable>
    </View>
  );
}

type StorefrontStyles = ReturnType<typeof createStorefrontStyles>;

function CategoryFilters({
  activeCategoryId,
  categories,
  onSelect,
  palette,
  styles,
}: {
  activeCategoryId: string | null;
  categories: CatalogCategory[];
  onSelect: (categoryId: string | null) => void;
  palette: ReturnType<typeof useAppTheme>['palette'];
  styles: StorefrontStyles;
}) {
  const tabs = [{ id: null, name: 'All', imageUri: null }, ...categories];
  const positions = useRef(new Map<string, { left: number; width: number }>());
  const indicatorLeft = useSharedValue(0);
  const indicatorWidth = useSharedValue(0);
  const indicatorStyle = useAnimatedStyle(() => ({
    width: indicatorWidth.value,
    transform: [{ translateX: indicatorLeft.value }],
  }));
  const activeKey = activeCategoryId ?? 'all-categories';

  useEffect(() => {
    const position = positions.current.get(activeKey);
    if (position) {
      // Reanimated shared values drive the measured category indicator.
      // eslint-disable-next-line react-hooks/immutability
      indicatorLeft.value = withSpring(position.left, { damping: 18, stiffness: 190 });
      // eslint-disable-next-line react-hooks/immutability
      indicatorWidth.value = withSpring(position.width, { damping: 18, stiffness: 190 });
    }
  }, [activeKey, indicatorLeft, indicatorWidth]);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.categoryRow}>
        <Animated.View pointerEvents="none" style={[styles.categoryIndicator, indicatorStyle]} />
        {tabs.map((category) => {
          const key = category.id ?? 'all-categories';
          const isActive = activeCategoryId === category.id;

          return (
            <SpringPressable
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              key={key}
              onLayout={(event) => {
                const { x, width } = event.nativeEvent.layout;
                positions.current.set(key, { left: x, width });
                if (key === activeKey) {
                  // Reanimated shared values are updated from layout measurements.
                  indicatorLeft.value = x;
                  indicatorWidth.value = width;
                }
              }}
              onPress={() => {
                impactLight();
                onSelect(category.id);
              }}
              style={[styles.categoryPill, isActive && styles.activeCategoryPill]}>
              {category.imageUri && (
                <Image
                  accessibilityLabel={`${category.name} category image`}
                  contentFit="cover"
                  source={{ uri: category.imageUri }}
                  style={styles.categoryPillImage}
                />
              )}
              <Text style={[styles.categoryText, isActive && styles.activeCategoryText]}>
                {category.name}
              </Text>
            </SpringPressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

function ProductGridSkeleton({
  cardWidth,
  palette,
  styles,
}: {
  cardWidth: number;
  palette: ReturnType<typeof useAppTheme>['palette'];
  styles: StorefrontStyles;
}) {
  return (
    <View style={styles.productGrid}>
      {[0, 1, 2, 3].map((item) => (
        <View key={item} style={[styles.skeletonProductCard, { width: cardWidth }]}>
          <SkeletonPulse style={[styles.skeletonProductArt, { backgroundColor: palette.surfaceAlt }]} />
          <View style={styles.skeletonProductInfo}>
            <SkeletonPulse
              style={[styles.skeletonCategoryLine, { backgroundColor: palette.surfaceAlt }]}
            />
            <SkeletonPulse
              style={[styles.skeletonProductName, { backgroundColor: palette.surfaceAlt }]}
            />
            <SkeletonPulse
              style={[styles.skeletonProductDetail, { backgroundColor: palette.surfaceAlt }]}
            />
            <View style={styles.skeletonBuyRow}>
              <SkeletonPulse style={[styles.skeletonPrice, { backgroundColor: palette.surfaceAlt }]} />
              <SkeletonPulse style={[styles.skeletonAdd, { backgroundColor: palette.surfaceAlt }]} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function OrdersListSkeleton({
  palette,
  styles,
}: {
  palette: ReturnType<typeof useAppTheme>['palette'];
  styles: StorefrontStyles;
}) {
  return (
    <View style={styles.orderList}>
      {[0, 1, 2].map((item) => (
        <View key={item} style={styles.surfaceCard}>
          <View style={styles.skeletonOrderHeader}>
            <View style={styles.skeletonOrderCopy}>
              <SkeletonPulse
                style={[styles.skeletonOrderTitle, { backgroundColor: palette.surfaceAlt }]}
              />
              <SkeletonPulse
                style={[styles.skeletonOrderDate, { backgroundColor: palette.surfaceAlt }]}
              />
            </View>
            <SkeletonPulse
              style={[styles.skeletonOrderStatus, { backgroundColor: palette.surfaceAlt }]}
            />
          </View>
          <View style={styles.skeletonOrderLines}>
            <SkeletonPulse
              style={[styles.skeletonOrderLine, { backgroundColor: palette.surfaceAlt }]}
            />
            <SkeletonPulse
              style={[styles.skeletonOrderLine, { backgroundColor: palette.surfaceAlt }]}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

export function GrabitStorefront({
  isSigningOut,
  onSignOut,
  signOutError,
  onCancelOrder,
}: GrabitStorefrontProps) {
  const { user, updateProfile } = useAuth();
  const { mode, palette, toggleTheme, themeError } = useAppTheme();
  const styles = useMemo(() => createStorefrontStyles(palette), [palette]);
  const {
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
    placeOrder: submitOrder,
  } = useCatalog();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<ShopTab>('home');
  const [address, setAddress] = useState('Estaca, Compostela, Cebu');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(() => new Set());
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [orderToCancel, setOrderToCancel] = useState<CatalogOrder | null>(null);
  const [profileNameDraft, setProfileNameDraft] = useState<string | null>(null);
  const [profilePhoneDraft, setProfilePhoneDraft] = useState<string | null>(null);
  const [profileAddressDraft, setProfileAddressDraft] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const profileName = profileNameDraft ?? user?.name ?? '';
  const profilePhone = profilePhoneDraft ?? user?.phone ?? '';
  const profileAddress = profileAddressDraft ?? address;
  const [selectedProduct, setSelectedProduct] = useState<CatalogProduct | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<CatalogOrder | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    variant: 'success' | 'error';
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const toastSequence = useRef(0);

  const cartCount = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  const cartProductIds = Object.keys(cart).sort().join(',');
  const cartItems = useMemo(
    () =>
      products.flatMap((product) =>
        cart[product.id] ? [{ product, quantity: cart[product.id] }] : [],
      ),
    [cart, products],
  );
  const subtotal = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const deliveryFee = cartItems.length ? 49 : 0;
  const total = subtotal + deliveryFee;
  const productCardWidth = Math.floor((Math.min(windowWidth, 940) - 48 - 12) / 2);

  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));
  const visibleProducts = products.filter((product) => {
    const matchesCategory = activeCategoryId === null || product.categoryId === activeCategoryId;
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !normalizedQuery ||
      `${product.name} ${product.subtitle} ${categoryNameById.get(product.categoryId) ?? ''}`
        .toLowerCase()
        .includes(normalizedQuery);

    return matchesCategory && matchesSearch;
  });

  const showToast = useCallback(
    (
      message: string,
      variant: 'success' | 'error' = 'success',
      action?: { label: string; onPress: () => void },
    ) => {
      toastSequence.current += 1;
      setToast({
        id: toastSequence.current,
        message,
        variant,
        ...(action ? { actionLabel: action.label, onAction: action.onPress } : {}),
      });
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  function updateQuantity(productId: string, delta: number): boolean {
    const product = products.find((item) => item.id === productId);

    if (!product) {
      setCheckoutError('This product is no longer available.');
      return false;
    }

    if (delta > 0 && (cart[productId] ?? 0) >= product.stock) {
      setCheckoutError(`Only ${product.stock} ${product.name} available.`);
      return false;
    }

    setCartQuantity(productId, (cart[productId] ?? 0) + delta);
    setCheckoutError(null);
    return true;
  }

  function handleAddToCart(productId: string) {
    if (updateQuantity(productId, 1)) {
      impactLight();
      showToast('Added to cart.');
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshCatalog(searchQuery, activeCategoryId);
    }, searchQuery ? 250 : 0);
    return () => clearTimeout(timer);
  }, [activeCategoryId, refreshCatalog, searchQuery]);

  useEffect(() => {
    if (activeTab !== 'orders') {
      return;
    }

    void refreshOrders();
    const timer = setInterval(() => void refreshOrders(), 15000);
    return () => clearInterval(timer);
  }, [activeTab, refreshOrders]);

  useEffect(() => {
    if (activeTab !== 'cart' || !cartProductIds) {
      return;
    }

    let active = true;
    refreshCartProducts(cartProductIds.split(','))
      .then((notice) => {
        if (active && notice) {
          setCheckoutError(notice);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setCheckoutError(
            error instanceof Error ? error.message : 'Unable to verify cart availability.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [activeTab, cartProductIds, refreshCartProducts]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshCatalog(searchQuery, activeCategoryId),
        activeTab === 'orders' ? refreshOrders() : Promise.resolve(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [activeCategoryId, activeTab, refreshCatalog, refreshOrders, searchQuery]);

  function toggleWishlist(productId: string) {
    setWishlistedIds((current) => {
      const next = new Set(current);

      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }

      return next;
    });
  }

  async function saveProfile() {
    const trimmedName = profileName.trim();
    if (!trimmedName) {
      setProfileError('Enter your name so the admin and rider know who to deliver to.');
      return;
    }
    if (isSavingProfile) {
      return;
    }

    setIsSavingProfile(true);
    setProfileError(null);
    try {
      const trimmedPhone = profilePhone.trim();
      await updateProfile(trimmedName, trimmedPhone ? trimmedPhone : null);
      if (profileAddressDraft !== null) {
        setAddress(profileAddressDraft.trim());
        setProfileAddressDraft(null);
      }
      setProfileNameDraft(null);
      setProfilePhoneDraft(null);
      notifySuccess();
      showToast('Profile updated.');
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Unable to save your profile.');
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function executeCancelOrder(order: CatalogOrder) {
    if (cancellingOrderId) {
      return;
    }
    if (!onCancelOrder) {
      setOrderToCancel(null);
      showToast('Order cancellation is not connected yet.', 'error');
      return;
    }

    setCancellingOrderId(order.id);
    try {
      await onCancelOrder(order.id);
      setOrderToCancel(null);
      if (selectedOrder?.id === order.id) {
        setSelectedOrder({ ...order, status: 'Cancelled' });
      }
      notifySuccess();
      showToast(`Order ${order.id} cancelled.`);
    } catch (error) {
      setOrderToCancel(null);
      showToast(
        error instanceof Error ? error.message : 'Unable to cancel this order.',
        'error',
      );
    } finally {
      setCancellingOrderId(null);
    }
  }

  function handleCancelOrder(order: CatalogOrder) {
    if (order.status.toLowerCase() !== 'pending' || cancellingOrderId) {
      return;
    }
    impactLight();
    setOrderToCancel(order);
  }

  async function placeOrder() {
    if (cartItems.length === 0 || isSubmittingOrder) {
      return;
    }
    if (!address.trim()) {
      setCheckoutError('Enter a delivery address before checking out.');
      return;
    }

    setIsSubmittingOrder(true);
    try {
      await submitOrder({
        items: cartItems.map(({ product, quantity }) => ({
          product_id: Number(product.id),
          quantity,
        })),
        payment_method: 'cash_on_delivery',
        shipping_address: address.trim(),
      });
      cartItems.forEach(({ product }) => setCartQuantity(product.id, 0));
      setCheckoutError(null);
      setActiveTab('orders');
      notifySuccess();
      showToast('Order placed.');
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Unable to place this order.');
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  useEffect(() => {
    if (checkoutError) {
      showToast(checkoutError, 'error', {
        label: 'Dismiss',
        onPress: () => setCheckoutError(null),
      });
    } else if (catalogError) {
      showToast(catalogError, 'error', {
        label: 'Retry',
        onPress: () => void handleRefresh(),
      });
    } else if (signOutError) {
      showToast(signOutError, 'error');
    } else if (themeError) {
      showToast(themeError, 'error');
    }
  }, [
    catalogError,
    checkoutError,
    handleRefresh,
    showToast,
    signOutError,
    themeError,
  ]);

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.brandBlock}>
            <Image
              accessibilityLabel="GrabIt logo"
              contentFit="contain"
              source={require('../../assets/images/grabit-logo.png')}
              style={styles.brandImage}
            />
            <View>
              <Text style={styles.brandName}>GrabIt</Text>
              <Text style={styles.brandSubtitle}>Local picks, delivered</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <SpringPressable
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${mode === 'light' ? 'dark' : 'light'} theme`}
              onPress={() => {
                impactLight();
                toggleTheme();
              }}
              style={styles.headerIconButton}>
              <SymbolView
                name={{
                  ios: mode === 'light' ? 'moon.fill' : 'sun.max.fill',
                  android: mode === 'light' ? 'dark_mode' : 'light_mode',
                  web: mode === 'light' ? 'dark_mode' : 'light_mode',
                }}
                size={18}
                tintColor={palette.ink}
              />
            </SpringPressable>
            <SpringPressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              disabled={isSigningOut}
              onPress={onSignOut}
              style={styles.signOutButton}>
              {isSigningOut ? (
                <ActivityIndicator size="small" color={palette.orange} />
              ) : (
                <SymbolView
                  name={{
                    ios: 'rectangle.portrait.and.arrow.right',
                    android: 'logout',
                    web: 'logout',
                  }}
                  size={18}
                  tintColor={palette.ink}
                />
              )}
              <Text style={styles.signOutText}>Sign out</Text>
            </SpringPressable>
          </View>
        </View>
        <View style={styles.locationRow}>
          <View style={styles.pinBadge}>
            <SymbolView
              name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
              size={18}
              tintColor={palette.orange}
            />
          </View>
          <View style={styles.locationCopy}>
            <Text style={styles.eyebrow}>DELIVERING TO</Text>
            <TextInput
              accessibilityLabel="Delivery address"
              onChangeText={setAddress}
              placeholder="Add delivery address"
              placeholderTextColor={palette.mutedSecondary}
              returnKeyType="done"
              selectTextOnFocus
              style={styles.addressInput}
              value={address}
            />
          </View>
        </View>
      </View>

      {activeTab === 'home' && (
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={18}
              tintColor={palette.muted}
            />
            <TextInput
              accessibilityLabel="Search GrabIt products"
              onChangeText={setSearchQuery}
              placeholder="Search GrabIt products..."
              placeholderTextColor={palette.mutedSecondary}
              returnKeyType="search"
              style={styles.searchInput}
              value={searchQuery}
            />
            {searchQuery.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearchQuery('')}
                style={styles.clearSearchButton}>
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  size={15}
                  tintColor={palette.muted}
                />
              </Pressable>
            )}
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            onRefresh={() => void handleRefresh()}
            refreshing={isRefreshing || isCatalogLoading || (activeTab === 'orders' && isOrdersLoading)}
            tintColor={palette.orange}
          />
        }
        showsVerticalScrollIndicator={false}>
        {activeTab === 'home' && (
          <>
            <View style={styles.promoBanner}>
              <View style={styles.promoCopy}>
                <View style={styles.promoTag}>
                  <Text style={styles.promoTagText}>GRABIT DAILY</Text>
                </View>
                <Text style={styles.promoTitle}>Fast local delivery today</Text>
                <Text style={styles.promoSubtitle}>Good finds from shops right around you.</Text>
                <SpringPressable
                  accessibilityRole="button"
                  onPress={() => {
                    setActiveCategoryId(null);
                    setSearchQuery('');
                  }}
                  style={styles.promoButton}>
                  <Text style={styles.promoButtonText}>Shop Now</Text>
                  <SymbolView
                    name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_right' }}
                    size={14}
                    tintColor={palette.white}
                  />
                </SpringPressable>
              </View>
              <View style={styles.promoArt}>
                <View style={styles.promoSun} />
                <Text style={styles.promoEmoji}>🛍️</Text>
                <View style={styles.promoSpeedBadge}>
                  <SymbolView
                    name={{ ios: 'bolt.fill', android: 'bolt', web: 'bolt' }}
                    size={12}
                    tintColor={palette.white}
                  />
                  <Text style={styles.promoSpeedText}>TODAY</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Categories</Text>
                <Text style={styles.sectionCaption}>
                  {categories.length > 0
                    ? `${categories.length} ${categories.length === 1 ? 'category' : 'categories'} to explore`
                    : 'Browse collections from your neighborhood'}
                </Text>
              </View>
              {categories.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveCategoryId(null)}
                  style={styles.seeAllButton}>
                  <Text style={styles.seeAllText}>See all</Text>
                  <SymbolView
                    name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    size={12}
                    tintColor={palette.orange}
                  />
                </Pressable>
              )}
            </View>

            {categories.length > 0 ? (
              <CategoryFilters
                activeCategoryId={activeCategoryId}
                categories={categories}
                onSelect={setActiveCategoryId}
                palette={palette}
                styles={styles}
              />
            ) : (
              <View style={styles.categoryEmptyNotice}>
                <SymbolView
                  name={{ ios: 'square.grid.3x3', android: 'category', web: 'category' }}
                  size={16}
                  tintColor={palette.orange}
                />
                <Text style={styles.categoryEmptyText}>
                  Categories will appear once added by Admin
                </Text>
              </View>
            )}

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>
                  {activeCategoryId
                    ? (categoryNameById.get(activeCategoryId) ?? 'Products')
                    : 'Popular near you'}
                </Text>
                <Text style={styles.sectionCaption}>
                  {products.length} {products.length === 1 ? 'product' : 'products'} in the store
                </Text>
              </View>
              <View style={styles.localBadge}>
                <View style={styles.localDot} />
                <Text style={styles.localBadgeText}>LOCAL</Text>
              </View>
            </View>

            {isCatalogLoading && products.length === 0 ? (
              <ProductGridSkeleton cardWidth={productCardWidth} palette={palette} styles={styles} />
            ) : visibleProducts.length > 0 ? (
              <View style={styles.productGrid}>
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryNameById.get(product.categoryId) ?? 'Uncategorized'}
                    index={index}
                    width={productCardWidth}
                    quantity={cart[product.id] ?? 0}
                    isWishlisted={wishlistedIds.has(product.id)}
                    palette={palette}
                    styles={styles}
                    onAdd={() => handleAddToCart(product.id)}
                    onToggleWishlist={() => toggleWishlist(product.id)}
                    onViewDetails={() => setSelectedProduct(product)}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>{products.length === 0 ? '🛍️' : '🔎'}</Text>
                <Text style={styles.emptyTitle}>
                  {products.length === 0 ? 'No products listed yet' : 'No matching products'}
                </Text>
                <Text style={styles.emptyCaption}>
                  {products.length === 0
                    ? 'Check back soon for new products from GrabIt Admin.'
                    : 'Try a different search or choose another category.'}
                </Text>
                {(searchQuery || activeCategoryId) && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setSearchQuery('');
                      setActiveCategoryId(null);
                    }}
                    style={styles.resetButton}>
                    <Text style={styles.resetButtonText}>Show all products</Text>
                  </Pressable>
                )}
              </View>
            )}

            <View style={styles.deliveryNote}>
              <SymbolView
                name={{ ios: 'clock', android: 'schedule', web: 'schedule' }}
                size={17}
                tintColor={palette.orange}
              />
              <Text style={styles.deliveryNoteText}>
                Thoughtful local picks, delivered to your door.
              </Text>
            </View>
          </>
        )}

        {activeTab === 'cart' && (
          <View style={styles.tabContent}>
            <View style={styles.pageHeading}>
              <Text style={styles.pageTitle}>Your cart</Text>
              <Text style={styles.pageSubtitle}>
                {cartCount === 0
                  ? 'Your next great find starts here.'
                  : `${cartCount} ${cartCount === 1 ? 'item' : 'items'} in your bag`}
              </Text>
            </View>
            {cartItems.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>🛒</Text>
                <Text style={styles.emptyTitle}>Your cart is waiting</Text>
                <Text style={styles.emptyCaption}>Find something lovely from a shop near you.</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveTab('home')}
                  style={styles.resetButton}>
                  <Text style={styles.resetButtonText}>Explore products</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <View style={styles.surfaceCard}>
                  {cartItems.map(({ product, quantity }, index) => (
                    <View key={product.id}>
                      {index > 0 && <View style={styles.divider} />}
                      <View style={styles.cartItem}>
                        <View style={styles.cartItemArt}>
                          {product.imageUri ? (
                            <Image
                              accessibilityLabel={`${product.name} cart image`}
                              contentFit="cover"
                              source={{ uri: product.imageUri }}
                              style={styles.cartItemImage}
                            />
                          ) : (
                            <SymbolView
                              name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
                              size={23}
                              tintColor={palette.orange}
                            />
                          )}
                        </View>
                        <View style={styles.cartItemInfo}>
                          <Text style={styles.cartItemName}>{product.name}</Text>
                          <Text style={styles.cartItemDetail}>{formatPrice(product.price)} each</Text>
                          <Text style={styles.cartItemTotal}>
                            {formatPrice(product.price * quantity)}
                          </Text>
                        </View>
                        <QuantityControl
                          styles={styles}
                          quantity={quantity}
                          onDecrease={() => updateQuantity(product.id, -1)}
                          onIncrease={() => updateQuantity(product.id, 1)}
                        />
                      </View>
                    </View>
                  ))}
                </View>

                <View style={styles.surfaceCard}>
                  <Text style={styles.cardTitle}>Payment method</Text>
                  <View style={styles.paymentOptions}>
                    <View style={[styles.paymentOption, styles.selectedPaymentOption]}>
                      <View style={[styles.radio, styles.radioSelected]}>
                        <View style={styles.radioDot} />
                      </View>
                      <View style={styles.paymentCopy}>
                        <Text style={styles.paymentName}>Cash on Delivery</Text>
                        <Text style={styles.paymentHint}>Pay when it arrives</Text>
                      </View>
                      <Text style={styles.paymentMark}>₱</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.surfaceCard}>
                  <Text style={styles.cardTitle}>Order summary</Text>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Subtotal</Text>
                    <Text style={styles.summaryValue}>{formatPrice(subtotal)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Delivery fee</Text>
                    <Text style={styles.summaryValue}>{formatPrice(deliveryFee)}</Text>
                  </View>
                  <View style={[styles.divider, styles.summaryDivider]} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{formatPrice(total)}</Text>
                  </View>
                  <SpringPressable
                    accessibilityRole="button"
                    disabled={isSubmittingOrder}
                    onPress={() => void placeOrder()}
                    style={styles.checkoutButton}>
                    {isSubmittingOrder ? (
                      <ActivityIndicator color={palette.white} />
                    ) : (
                      <>
                        <Text style={styles.checkoutButtonText}>Place Order</Text>
                        <SymbolView
                          name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_right' }}
                          size={16}
                          tintColor={palette.white}
                        />
                      </>
                    )}
                  </SpringPressable>
                  <Text style={styles.checkoutNote}>
                    Delivery fee and order totals are confirmed securely by GrabIt.
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        {activeTab === 'orders' && (
          <View style={styles.tabContent}>
            <View style={styles.pageHeading}>
              <Text style={styles.pageTitle}>Your orders</Text>
              <Text style={styles.pageSubtitle}>All your local finds, in one place.</Text>
            </View>
            {orders.length === 0 && isOrdersLoading ? (
              <OrdersListSkeleton palette={palette} styles={styles} />
            ) : orders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyEmoji}>📦</Text>
                <Text style={styles.emptyTitle}>No orders yet</Text>
                <Text style={styles.emptyCaption}>Your placed orders will show up here.</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setActiveTab('home')}
                  style={styles.resetButton}>
                  <Text style={styles.resetButtonText}>Start exploring</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.orderList}>
                {orders.map((order, index) => {
                  const isPending = order.status.toLowerCase() === 'pending';
                  const isCancellingThisOrder = cancellingOrderId === order.id;

                  return (
                    <Animated.View
                      entering={FadeInDown.delay(index * 55).duration(360)}
                      key={order.id}>
                      <SpringPressable
                        accessibilityLabel={`View order ${order.id}`}
                        accessibilityRole="button"
                        onPress={() => setSelectedOrder(order)}
                        style={styles.surfaceCard}>
                        <View style={styles.orderHeader}>
                          <View style={styles.orderHeaderCopy}>
                            <Text
                              ellipsizeMode="middle"
                              numberOfLines={1}
                              style={styles.orderId}>
                              Order {order.id}
                            </Text>
                            <Text style={styles.orderDate}>
                              {new Date(order.createdAt).toLocaleString('en-PH', {
                                month: 'short',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                              })}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.orderStatus,
                              order.status === 'Delivered'
                                ? styles.deliveredOrderStatus
                                : order.status === 'Cancelled'
                                  ? styles.cancelledOrderStatus
                                  : styles.pendingOrderStatus,
                            ]}>
                            <View
                              style={[
                                styles.orderStatusDot,
                                order.status === 'Cancelled'
                                  ? styles.cancelledOrderStatusDot
                                  : order.status !== 'Delivered'
                                    ? styles.pendingOrderStatusDot
                                    : null,
                              ]}
                            />
                            <Text
                              style={[
                                styles.orderStatusText,
                                order.status === 'Delivered'
                                  ? styles.deliveredOrderStatusText
                                  : order.status === 'Cancelled'
                                    ? styles.cancelledOrderStatusText
                                    : styles.pendingOrderStatusText,
                              ]}>
                              {order.status}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.divider} />
                        {order.items.map((item) => (
                          <View key={`${order.id}-${item.productId}`} style={styles.orderItemRow}>
                            <View style={styles.orderItemCopy}>
                              <Text numberOfLines={1} style={styles.orderItemName}>
                                {item.quantity} × {item.productName}
                              </Text>
                              {item.unitShippingFee > 0 && (
                                <Text style={styles.orderItemShipping}>
                                  {formatPrice(item.unitShippingFee)} shipping per item
                                </Text>
                              )}
                            </View>
                            <Text style={styles.orderItemPrice}>
                              {formatPrice(item.unitPrice * item.quantity)}
                            </Text>
                          </View>
                        ))}
                        <View style={styles.summaryRow}>
                          <Text style={styles.summaryLabel}>Delivery fee</Text>
                          <Text style={styles.summaryValue}>{formatPrice(order.deliveryFee)}</Text>
                        </View>
                        <View style={[styles.divider, styles.summaryDivider]} />
                        <View style={styles.orderFooter}>
                          <Text style={styles.orderPayment}>{order.paymentMethod}</Text>
                          <Text style={styles.orderTotal}>{formatPrice(order.total)}</Text>
                        </View>
                        {!!order.discountAmount && (
                          <View style={styles.summaryRow}>
                            <Text style={styles.summaryLabel}>Discount</Text>
                            <Text style={styles.freeDelivery}>−{formatPrice(order.discountAmount)}</Text>
                          </View>
                        )}
                        <Text style={styles.orderLocalNote}>Status refreshes automatically.</Text>
                        {isPending && (
                          <SpringPressable
                            accessibilityLabel={`Cancel order ${order.id}`}
                            accessibilityRole="button"
                            disabled={isCancellingThisOrder}
                            onPress={(event) => {
                              event.stopPropagation();
                              handleCancelOrder(order);
                            }}
                            style={[
                              styles.cancelOrderButton,
                              isCancellingThisOrder && styles.disabledButton,
                            ]}>
                            {isCancellingThisOrder ? (
                              <ActivityIndicator size="small" color={palette.red} />
                            ) : (
                              <Text style={styles.cancelOrderButtonText}>Cancel order</Text>
                            )}
                          </SpringPressable>
                        )}
                      </SpringPressable>
                    </Animated.View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {activeTab === 'profile' && (
          <View style={styles.tabContent}>
            <View style={styles.pageHeading}>
              <Text style={styles.pageTitle}>Your profile</Text>
              <Text style={styles.pageSubtitle}>A few details to make every order yours.</Text>
            </View>
            <View style={styles.profileCard}>
              <View style={styles.profileAvatar}>
                <SymbolView
                  name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                  size={27}
                  tintColor={palette.orange}
                />
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileName}>{user?.name ?? 'GrabIt customer'}</Text>
                <Text style={styles.profileDescription}>
                  {user?.phone
                    ? `${user?.email ?? 'Customer account'} · ${user.phone}`
                    : (user?.email ?? 'Customer account')}
                </Text>
              </View>
              <SymbolView
                name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }}
                size={19}
                tintColor={palette.green}
              />
            </View>

            <View style={styles.surfaceCard}>
              <Text style={styles.cardTitle}>Customer details</Text>
              <Text style={styles.profileFieldLabel}>Full name</Text>
              <TextInput
                accessibilityLabel="Full name"
                autoCapitalize="words"
                onChangeText={(value) => {
                  setProfileNameDraft(value);
                  setProfileError(null);
                }}
                placeholder="Enter your full name"
                placeholderTextColor={palette.mutedSecondary}
                style={styles.profileInput}
                value={profileName}
              />
              <Text style={styles.profileFieldLabel}>Mobile number</Text>
              <TextInput
                accessibilityLabel="Mobile number"
                keyboardType="phone-pad"
                onChangeText={(value) => {
                  setProfilePhoneDraft(value);
                  setProfileError(null);
                }}
                placeholder="e.g. 0917 123 4567"
                placeholderTextColor={palette.mutedSecondary}
                style={styles.profileInput}
                value={profilePhone}
              />
              <Text style={styles.profileFieldLabel}>Delivery address</Text>
              <TextInput
                accessibilityLabel="Delivery address"
                onChangeText={(value) => {
                  setProfileAddressDraft(value);
                  setProfileError(null);
                }}
                placeholder="Enter your delivery address"
                placeholderTextColor={palette.mutedSecondary}
                style={styles.profileInput}
                value={profileAddress}
              />
              {profileError && <Text style={styles.profileErrorText}>{profileError}</Text>}
              <SpringPressable
                accessibilityRole="button"
                disabled={isSavingProfile}
                onPress={() => void saveProfile()}
                style={[styles.profileSaveButton, isSavingProfile && styles.disabledButton]}>
                {isSavingProfile ? (
                  <ActivityIndicator size="small" color={palette.white} />
                ) : (
                  <Text style={styles.profileSaveButtonText}>Save profile</Text>
                )}
              </SpringPressable>
              <Text style={styles.profileHint}>
                Shared with the admin and delivery rider for your orders.
              </Text>
            </View>

            <View style={styles.signOutCard}>
              <View style={styles.signOutCopy}>
                <Text style={styles.signOutTitle}>Signing out?</Text>
                <Text style={styles.signOutDescription}>
                  You can sign back in whenever you are ready.
                </Text>
              </View>
              <SpringPressable
                accessibilityRole="button"
                disabled={isSigningOut}
                onPress={onSignOut}
                style={[
                  styles.profileSignOutButton,
                  isSigningOut && styles.disabledButton,
                ]}>
                {isSigningOut ? (
                  <ActivityIndicator size="small" color={palette.orange} />
                ) : (
                  <SymbolView
                    name={{
                      ios: 'rectangle.portrait.and.arrow.right',
                      android: 'logout',
                      web: 'logout',
                    }}
                    size={16}
                    tintColor={palette.orange}
                  />
                )}
                <Text style={styles.profileSignOutText}>Sign out</Text>
              </SpringPressable>
            </View>
          </View>
        )}
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!cancellingOrderId) {
            setOrderToCancel(null);
          }
        }}
        transparent
        visible={orderToCancel !== null}>
        <View style={styles.confirmModalBackdrop}>
          <Pressable
            disabled={cancellingOrderId !== null}
            onPress={() => setOrderToCancel(null)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.confirmModalCard}>
            <View style={styles.confirmModalTopRow}>
              <View style={styles.confirmIconBadge}>
                <SymbolView
                  name={{
                    ios: 'exclamationmark.triangle.fill',
                    android: 'warning',
                    web: 'warning',
                  }}
                  size={20}
                  tintColor={palette.red}
                />
              </View>
              <SpringPressable
                accessibilityLabel="Close cancel order dialog"
                accessibilityRole="button"
                disabled={cancellingOrderId !== null}
                onPress={() => setOrderToCancel(null)}
                style={styles.confirmCloseButton}>
                <SymbolView
                  name={{ ios: 'xmark', android: 'close', web: 'close' }}
                  size={16}
                  tintColor={palette.muted}
                />
              </SpringPressable>
            </View>

            <Text style={styles.confirmModalTitle}>Cancel this order?</Text>
            <Text style={styles.confirmModalSubtitle}>
              This pending order will be cancelled and your reserved items will return to stock.
            </Text>

            {orderToCancel && (
              <View style={styles.confirmSummaryBox}>
                <View style={styles.confirmSummaryRow}>
                  <Text style={styles.confirmSummaryLabel}>Order</Text>
                  <Text
                    ellipsizeMode="middle"
                    numberOfLines={1}
                    style={styles.confirmSummaryOrderCode}>
                    {orderToCancel.id}
                  </Text>
                </View>
                <View style={styles.confirmSummaryRow}>
                  <Text style={styles.confirmSummaryLabel}>Items</Text>
                  <Text numberOfLines={1} style={styles.confirmSummaryValue}>
                    {orderToCancel.items.map((item) => `${item.quantity}× ${item.productName}`).join(', ')}
                  </Text>
                </View>
                <View style={styles.confirmSummaryRow}>
                  <Text style={styles.confirmSummaryLabel}>Total</Text>
                  <Text style={styles.confirmSummaryTotal}>{formatPrice(orderToCancel.total)}</Text>
                </View>
              </View>
            )}

            <View style={styles.confirmModalActions}>
              <SpringPressable
                accessibilityRole="button"
                disabled={cancellingOrderId !== null}
                onPress={() => setOrderToCancel(null)}
                style={styles.keepOrderButton}>
                <Text style={styles.keepOrderButtonText}>Keep order</Text>
              </SpringPressable>
              <SpringPressable
                accessibilityRole="button"
                disabled={cancellingOrderId !== null}
                onPress={() => {
                  if (orderToCancel) {
                    void executeCancelOrder(orderToCancel);
                  }
                }}
                style={[
                  styles.confirmCancelButton,
                  cancellingOrderId !== null && styles.disabledButton,
                ]}>
                {cancellingOrderId !== null ? (
                  <ActivityIndicator size="small" color={palette.white} />
                ) : (
                  <Text style={styles.confirmCancelButtonText}>Cancel order</Text>
                )}
              </SpringPressable>
            </View>
          </View>
        </View>
      </Modal>

      <AnimatedBottomSheet
        backdropColor={mode === 'dark' ? 'rgba(0,0,0,0.68)' : 'rgba(25,22,18,0.42)'}
        onClose={() => setSelectedProduct(null)}
        sheetWrapperStyle={styles.sheetWrapper}
        visible={selectedProduct !== null}>
        <ScrollView
          contentContainerStyle={styles.productDetailContent}
          style={[styles.productDetailSheet, { maxHeight: Math.round(windowHeight * 0.85) }]}>
          <SpringPressable
            accessibilityRole="button"
            accessibilityLabel="Close product details"
            onPress={() => setSelectedProduct(null)}
            style={styles.productDetailClose}>
            <SymbolView
              name={{ ios: 'xmark', android: 'close', web: 'close' }}
              size={18}
              tintColor={palette.ink}
            />
          </SpringPressable>
          {selectedProduct?.imageUri ? (
            <Image
              accessibilityLabel={`${selectedProduct.name} product image`}
              contentFit="cover"
              source={{ uri: selectedProduct.imageUri }}
              style={styles.productDetailImage}
            />
          ) : (
            <View style={styles.productDetailImageFallback}>
              <SymbolView
                name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
                size={44}
                tintColor={palette.orange}
              />
            </View>
          )}
          <Text style={styles.productDetailCategory}>
            {selectedProduct
              ? (categoryNameById.get(selectedProduct.categoryId) ?? 'Uncategorized')
              : ''}
          </Text>
          <Text style={styles.productDetailTitle}>{selectedProduct?.name}</Text>
          <Text style={styles.productDetailDescription}>
            {selectedProduct?.subtitle || 'A quality pick from your local GrabIt store.'}
          </Text>
          <View style={styles.productDetailBottom}>
            <View>
              <Text style={styles.productDetailPrice}>
                {selectedProduct ? formatPrice(selectedProduct.price) : ''}
              </Text>
              <Text
                style={selectedProduct?.stock ? styles.stockAvailable : styles.stockUnavailable}>
                {selectedProduct?.stock ? `${selectedProduct.stock} in stock` : 'Out of stock'}
              </Text>
            </View>
            <SpringPressable
              accessibilityRole="button"
              disabled={
                !selectedProduct ||
                selectedProduct.stock === 0 ||
                (cart[selectedProduct.id] ?? 0) >= selectedProduct.stock
              }
              onPress={() => {
                if (selectedProduct) {
                  handleAddToCart(selectedProduct.id);
                }
              }}
              style={[
                styles.productDetailAddButton,
                (!selectedProduct ||
                  selectedProduct.stock === 0 ||
                  (selectedProduct !== null &&
                    (cart[selectedProduct.id] ?? 0) >= selectedProduct.stock)) &&
                  styles.disabledButton,
              ]}>
              <Text style={styles.productDetailAddButtonText}>Add to cart</Text>
            </SpringPressable>
          </View>
        </ScrollView>
      </AnimatedBottomSheet>

      <AnimatedBottomSheet
        backdropColor={mode === 'dark' ? 'rgba(0,0,0,0.68)' : 'rgba(25,22,18,0.42)'}
        onClose={() => setSelectedOrder(null)}
        sheetWrapperStyle={styles.sheetWrapper}
        visible={selectedOrder !== null}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.orderDetailContent}
          showsVerticalScrollIndicator
          style={[styles.orderDetailSheet, { maxHeight: Math.round(windowHeight * 0.82) }]}>
          <View style={styles.sheetHeading}>
            <View style={styles.sheetHeadingCopy}>
              <Text style={styles.sheetEyebrow}>ORDER DETAILS</Text>
              <Text style={styles.sheetTitle}>{selectedOrder?.id}</Text>
            </View>
            <SpringPressable
              accessibilityRole="button"
              accessibilityLabel="Close order details"
              onPress={() => setSelectedOrder(null)}
              style={styles.sheetCloseButton}>
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={18}
                tintColor={palette.muted}
              />
            </SpringPressable>
          </View>
          <View style={styles.orderDetailStatus}>
            <Text style={styles.orderDetailStatusLabel}>Current status</Text>
            <Text style={styles.orderDetailStatusValue}>{selectedOrder?.status}</Text>
          </View>
          <Text style={styles.cardTitle}>Delivery address</Text>
          <Text style={styles.orderDetailAddress}>{selectedOrder?.shippingAddress}</Text>
          <Text style={styles.cardTitle}>Items</Text>
          {selectedOrder?.items.map((item) => (
            <View key={`${selectedOrder.id}-${item.productId}`} style={styles.orderItemRow}>
              <Text style={styles.orderItemName}>
                {item.quantity} × {item.productName}
              </Text>
              <Text style={styles.orderItemPrice}>
                {formatPrice(item.unitPrice * item.quantity)}
              </Text>
            </View>
          ))}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatPrice(selectedOrder?.subtotal ?? 0)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery fee</Text>
            <Text style={styles.summaryValue}>{formatPrice(selectedOrder?.deliveryFee ?? 0)}</Text>
          </View>
          {!!selectedOrder?.discountAmount && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Discount</Text>
              <Text style={styles.freeDelivery}>−{formatPrice(selectedOrder.discountAmount)}</Text>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatPrice(selectedOrder?.total ?? 0)}</Text>
          </View>
          <Text style={styles.orderDetailPayment}>
            {selectedOrder?.paymentMethod} ·{' '}
            {selectedOrder ? new Date(selectedOrder.createdAt).toLocaleDateString('en-PH') : ''}
          </Text>
          {selectedOrder && selectedOrder.status.toLowerCase() === 'pending' && (
            <SpringPressable
              accessibilityLabel={`Cancel order ${selectedOrder.id}`}
              accessibilityRole="button"
              disabled={cancellingOrderId === selectedOrder.id}
              onPress={() => handleCancelOrder(selectedOrder)}
              style={[
                styles.cancelOrderButton,
                cancellingOrderId === selectedOrder.id && styles.disabledButton,
              ]}>
              {cancellingOrderId === selectedOrder.id ? (
                <ActivityIndicator size="small" color={palette.red} />
              ) : (
                <Text style={styles.cancelOrderButtonText}>Cancel order</Text>
              )}
            </SpringPressable>
          )}
        </ScrollView>
      </AnimatedBottomSheet>

      <ShopTabBar activeTab={activeTab} cartCount={cartCount} onChangeTab={setActiveTab} />
      {toast && (
        <ToastBanner
          actionLabel={toast.actionLabel}
          key={toast.id}
          message={toast.message}
          onAction={() => {
            toast.onAction?.();
            dismissToast();
          }}
          onDismiss={dismissToast}
          palette={palette}
          style={styles.floatingToast}
          variant={toast.variant}
        />
      )}
    </View>
  );
}

function createStorefrontStyles(palette: AppThemePalette) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: '#FAF6F2',
    },
    topBar: {
      width: '100%',
      maxWidth: 940,
      alignSelf: 'center',
      gap: 7,
      paddingTop: 6,
      paddingBottom: 8,
      backgroundColor: '#FAF6F2',
    },
    brandRow: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingHorizontal: 20,
    },
    brandBlock: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 9,
    },
    brandImage: {
      width: 38,
      height: 38,
    },
    brandName: {
      color: '#302820',
      fontSize: 17,
      fontWeight: '900',
    },
    brandSubtitle: {
      marginLeft: 2,
      color: '#91867D',
      fontSize: 10,
    },
    headerActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerIconButton: {
      width: 42,
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderRadius: 14,
      backgroundColor: '#FFFFFF',
    },
    locationRow: {
      width: '100%',
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 20,
    },
    pinBadge: {
      width: 39,
      height: 39,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: '#FFF0E6',
    },
    locationCopy: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    eyebrow: {
      color: '#91867D',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1,
    },
    addressInput: {
      minHeight: 24,
      padding: 0,
      color: '#2D261F',
      fontSize: 13,
      fontWeight: '700',
    },
    signOutButton: {
      minHeight: 38,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderRadius: 13,
      backgroundColor: '#FFFFFF',
    },
    signOutText: {
      color: '#574D45',
      fontSize: 11,
      fontWeight: '700',
    },
    searchWrap: {
      width: '100%',
      maxWidth: 940,
      alignSelf: 'center',
      marginBottom: 12,
      paddingHorizontal: 20,
    },
    searchBar: {
      minHeight: 48,
      width: '100%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: '#ECE4DC',
      borderRadius: 16,
      backgroundColor: '#FFFFFF',
    },
    searchInput: {
      flex: 1,
      minHeight: 46,
      padding: 0,
      color: '#332A23',
      fontSize: 13,
    },
    clearSearchButton: {
      width: 28,
      height: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    errorAlert: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginHorizontal: 20,
      marginBottom: 8,
      padding: 12,
      borderRadius: 12,
      backgroundColor: '#FFF0ED',
    },
    errorText: {
      flex: 1,
      color: '#9D3829',
      fontSize: 12,
      lineHeight: 17,
    },
    retryText: {
      color: '#B8462E',
      fontSize: 12,
      fontWeight: '800',
    },
    scrollContent: {
      width: '100%',
      maxWidth: 940,
      alignSelf: 'center',
      gap: 19,
      paddingHorizontal: 20,
      paddingTop: 4,
      paddingBottom: 24,
    },
    promoBanner: {
      minHeight: 200,
      flexDirection: 'row',
      alignItems: 'center',
      overflow: 'hidden',
      paddingLeft: 21,
      paddingRight: 10,
      borderRadius: 24,
      backgroundColor: '#F6EAE0',
    },
    promoCopy: {
      flex: 1,
      alignItems: 'flex-start',
      paddingVertical: 19,
    },
    promoTag: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 20,
      backgroundColor: '#F0D8C6',
    },
    promoTagText: {
      color: '#9A572E',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.8,
    },
    promoTitle: {
      maxWidth: 230,
      marginTop: 10,
      color: '#30251E',
      fontSize: 22,
      fontWeight: '800',
      lineHeight: 27,
    },
    promoSubtitle: {
      maxWidth: 225,
      marginTop: 5,
      color: '#77665A',
      fontSize: 11,
      lineHeight: 16,
    },
    promoButton: {
      minHeight: 35,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 13,
      paddingHorizontal: 14,
      borderRadius: 22,
      backgroundColor: '#FF6B00',
    },
    promoButtonText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '800',
    },
    promoArt: {
      width: 108,
      height: 158,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 3,
    },
    promoSun: {
      position: 'absolute',
      width: 112,
      height: 112,
      borderRadius: 56,
      backgroundColor: '#F1D9C6',
    },
    promoEmoji: {
      fontSize: 57,
      textAlign: 'center',
    },
    promoSpeedBadge: {
      position: 'absolute',
      right: -3,
      bottom: 11,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: '#FF6B00',
    },
    promoSpeedText: {
      color: '#FFFFFF',
      fontSize: 8,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    sectionHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginTop: 1,
    },
    sectionTitle: {
      color: '#302820',
      fontSize: 17,
      fontWeight: '800',
    },
    sectionCaption: {
      marginTop: 3,
      color: '#93877D',
      fontSize: 11,
    },
    seeAllButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      paddingVertical: 5,
    },
    seeAllText: {
      color: '#FF6B00',
      fontSize: 11,
      fontWeight: '700',
    },
    categoryRow: {
      position: 'relative',
      flexDirection: 'row',
      gap: 8,
      paddingRight: 20,
    },
    categoryIndicator: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      borderRadius: 20,
      backgroundColor: '#FF6B00',
    },
    categoryEmptyNotice: {
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 12,
      borderRadius: 13,
      backgroundColor: '#FFF0E6',
    },
    categoryEmptyText: {
      color: '#8A5A3D',
      fontSize: 11,
    },
    categoryPill: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: 20,
      backgroundColor: 'transparent',
    },
    activeCategoryPill: {
      backgroundColor: 'transparent',
    },
    categoryPillImage: {
      width: 20,
      height: 20,
      borderRadius: 10,
    },
    categoryText: {
      color: '#62584F',
      fontSize: 11,
      fontWeight: '700',
    },
    activeCategoryText: {
      color: '#FFFFFF',
    },
    localBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 12,
      backgroundColor: '#EAF3E9',
    },
    localDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#55A167',
    },
    localBadgeText: {
      color: '#4C8557',
      fontSize: 8,
      fontWeight: '900',
      letterSpacing: 0.5,
    },
    productGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 13,
    },
    skeletonProductCard: {
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: '#F0E9E2',
      borderRadius: 18,
      backgroundColor: '#FFFFFF',
    },
    skeletonProductArt: {
      height: 145,
      borderRadius: 0,
    },
    skeletonProductInfo: {
      gap: 8,
      padding: 11,
    },
    skeletonCategoryLine: {
      width: 52,
      height: 8,
    },
    skeletonProductName: {
      width: '78%',
      height: 12,
    },
    skeletonProductDetail: {
      width: '52%',
      height: 9,
    },
    skeletonBuyRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    skeletonPrice: {
      width: 55,
      height: 13,
    },
    skeletonAdd: {
      width: 32,
      height: 32,
      borderRadius: 12,
    },
    productCard: {
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: '#F0E9E2',
      borderRadius: 17,
      backgroundColor: '#FFFFFF',
    },
    productArt: {
      height: 130,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: '#F6EAE0',
    },
    productImage: {
      width: '100%',
      height: '100%',
    },
    artOrb: {
      position: 'absolute',
      width: 88,
      height: 88,
      borderRadius: 44,
      backgroundColor: 'rgba(255,255,255,0.42)',
    },
    productBadge: {
      position: 'absolute',
      left: 8,
      bottom: 8,
      paddingHorizontal: 7,
      paddingVertical: 4,
      borderRadius: 9,
      backgroundColor: 'rgba(255,255,255,0.9)',
    },
    productBadgeText: {
      color: '#76533D',
      fontSize: 7,
      fontWeight: '900',
      letterSpacing: 0.35,
    },
    wishlistButton: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 30,
      height: 30,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 15,
      backgroundColor: 'rgba(255,255,255,0.9)',
    },
    productInfo: {
      gap: 3,
      padding: 10,
    },
    productCategory: {
      color: '#AA7958',
      fontSize: 8,
      fontWeight: '800',
      letterSpacing: 0.45,
      textTransform: 'uppercase',
    },
    productName: {
      marginTop: 1,
      color: '#302820',
      fontSize: 12,
      fontWeight: '800',
    },
    productDetail: {
      color: '#92877D',
      fontSize: 9,
    },
    stockAvailable: {
      color: '#3E8A52',
      fontSize: 9,
      fontWeight: '700',
    },
    stockUnavailable: {
      color: '#B8462E',
      fontSize: 9,
      fontWeight: '700',
    },
    productShippingFee: {
      color: '#8A5A3D',
      fontSize: 8,
      fontWeight: '700',
    },
    productBuyRow: {
      minHeight: 33,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 4,
      marginTop: 6,
    },
    priceGroup: {
      flexShrink: 1,
      gap: 1,
    },
    productPrice: {
      color: '#2D261F',
      fontSize: 12,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    originalPrice: {
      color: '#A8A099',
      fontSize: 9,
      fontVariant: ['tabular-nums'],
      textDecorationLine: 'line-through',
    },
    addButton: {
      minHeight: 29,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      paddingHorizontal: 8,
      borderRadius: 10,
      backgroundColor: '#FF6B00',
    },
    disabledAddButton: {
      backgroundColor: '#C9BEB4',
    },
    addButtonText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
    },
    addButtonPlus: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
      lineHeight: 14,
    },
    pressed: {
      opacity: 0.76,
    },
    emptyCard: {
      minHeight: 220,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 22,
      borderWidth: 1,
      borderColor: '#F0E9E2',
      borderRadius: 20,
      backgroundColor: '#FFFFFF',
    },
    emptyEmoji: {
      marginBottom: 9,
      fontSize: 40,
    },
    emptyTitle: {
      color: '#302820',
      fontSize: 16,
      fontWeight: '800',
    },
    emptyCaption: {
      maxWidth: 250,
      marginTop: 5,
      color: '#92877D',
      fontSize: 11,
      lineHeight: 16,
      textAlign: 'center',
    },
    resetButton: {
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 14,
      paddingHorizontal: 15,
      borderRadius: 20,
      backgroundColor: '#FFF0E6',
    },
    resetButtonText: {
      color: '#E85F00',
      fontSize: 11,
      fontWeight: '800',
    },
    deliveryNote: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 6,
    },
    deliveryNoteText: {
      color: '#8E7A68',
      fontSize: 10,
    },
    tabContent: {
      gap: 14,
      paddingTop: 8,
    },
    pageHeading: {
      gap: 4,
      paddingBottom: 2,
    },
    pageTitle: {
      color: '#302820',
      fontSize: 25,
      fontWeight: '900',
      letterSpacing: -0.5,
    },
    pageSubtitle: {
      color: '#93877D',
      fontSize: 12,
    },
    surfaceCard: {
      padding: 15,
      borderWidth: 1,
      borderColor: '#F0E9E2',
      borderRadius: 18,
      backgroundColor: '#FFFFFF',
    },
    cartItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 4,
    },
    cartItemArt: {
      width: 54,
      height: 54,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: '#F6EAE0',
    },
    cartItemImage: {
      width: '100%',
      height: '100%',
    },
    cartItemInfo: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    cartItemName: {
      color: '#332A23',
      fontSize: 12,
      fontWeight: '800',
    },
    cartItemDetail: {
      color: '#978B80',
      fontSize: 10,
      fontVariant: ['tabular-nums'],
    },
    cartItemShipping: {
      color: '#8A5A3D',
      fontSize: 9,
    },
    cartItemTotal: {
      marginTop: 2,
      color: '#332A23',
      fontSize: 11,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    quantityControl: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      padding: 4,
      borderRadius: 12,
      backgroundColor: '#FFF5EE',
    },
    quantityButton: {
      width: 25,
      height: 25,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
      backgroundColor: '#FFFFFF',
    },
    quantityText: {
      minWidth: 13,
      color: '#49392D',
      fontSize: 11,
      fontWeight: '800',
      textAlign: 'center',
    },
    quantitySign: {
      color: '#FF6B00',
      fontSize: 14,
      fontWeight: '700',
      lineHeight: 15,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      marginVertical: 11,
      backgroundColor: '#EEE8E2',
    },
    cardTitle: {
      marginBottom: 12,
      color: '#342A22',
      fontSize: 14,
      fontWeight: '800',
    },
    paymentOptions: {
      gap: 9,
    },
    paymentOption: {
      minHeight: 58,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: '#EEE8E2',
      borderRadius: 13,
    },
    selectedPaymentOption: {
      borderColor: '#FF8A3D',
      backgroundColor: '#FFF9F5',
    },
    radio: {
      width: 17,
      height: 17,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      borderColor: '#C9BFB5',
      borderRadius: 9,
    },
    radioSelected: {
      borderColor: '#FF6B00',
    },
    radioDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: '#FF6B00',
    },
    paymentCopy: {
      flex: 1,
      gap: 3,
    },
    paymentName: {
      color: '#41362D',
      fontSize: 11,
      fontWeight: '800',
    },
    paymentHint: {
      color: '#978B80',
      fontSize: 9,
    },
    paymentMark: {
      color: '#FF6B00',
      fontSize: 15,
      fontWeight: '900',
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 5,
    },
    summaryLabel: {
      color: '#887C72',
      fontSize: 11,
    },
    summaryValue: {
      color: '#443A32',
      fontSize: 11,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    freeDelivery: {
      color: '#3F985A',
      fontSize: 10,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    summaryDivider: {
      marginVertical: 8,
    },
    totalLabel: {
      color: '#302820',
      fontSize: 13,
      fontWeight: '800',
    },
    totalValue: {
      color: '#302820',
      fontSize: 17,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    checkoutButton: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      marginTop: 15,
      borderRadius: 15,
      backgroundColor: '#FF6B00',
    },
    checkoutButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '800',
    },
    checkoutNote: {
      marginTop: 8,
      color: '#A0958B',
      fontSize: 9,
      textAlign: 'center',
    },
    orderList: {
      gap: 12,
    },
    skeletonOrderHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    skeletonOrderCopy: {
      gap: 7,
    },
    skeletonOrderTitle: {
      width: 108,
      height: 11,
    },
    skeletonOrderDate: {
      width: 76,
      height: 8,
    },
    skeletonOrderStatus: {
      width: 82,
      height: 26,
      borderRadius: 14,
    },
    skeletonOrderLines: {
      gap: 8,
      marginTop: 15,
    },
    skeletonOrderLine: {
      width: '86%',
      height: 9,
    },
    orderHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    orderHeaderCopy: {
      flex: 1,
      minWidth: 0,
    },
    orderId: {
      color: '#332A23',
      fontSize: 12,
      fontWeight: '900',
    },
    orderDate: {
      marginTop: 3,
      color: '#978B80',
      fontSize: 9,
    },
    orderStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 13,
      backgroundColor: '#EAF3E9',
    },
    deliveredOrderStatus: {
      backgroundColor: '#EAF3E9',
    },
    pendingOrderStatus: {
      backgroundColor: '#FFF1E6',
    },
    orderStatusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#4E9B5E',
    },
    pendingOrderStatusDot: {
      backgroundColor: '#D87536',
    },
    cancelledOrderStatusDot: {
      backgroundColor: '#B84235',
    },
    cancelledOrderStatus: {
      backgroundColor: '#FCEBE8',
    },
    cancelledOrderStatusText: {
      color: '#B84235',
    },
    deliveredOrderStatusText: {
      color: '#4C8557',
    },
    pendingOrderStatusText: {
      color: '#B65C20',
    },
    ordersLoading: {
      minHeight: 180,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
    },
    orderStatusText: {
      color: '#4C8557',
      fontSize: 9,
      fontWeight: '800',
    },
    orderItemRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 10,
      paddingVertical: 4,
    },
    orderItemCopy: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    orderItemName: {
      flex: 1,
      color: '#6B6057',
      fontSize: 10,
    },
    orderItemShipping: {
      color: '#8A5A3D',
      fontSize: 8,
      fontVariant: ['tabular-nums'],
    },
    orderItemPrice: {
      color: '#51463D',
      fontSize: 10,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    orderFooter: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    orderPayment: {
      color: '#877A70',
      fontSize: 10,
    },
    orderTotal: {
      color: '#302820',
      fontSize: 13,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    orderLocalNote: {
      marginTop: 9,
      color: '#A0958B',
      fontSize: 9,
    },
    cancelOrderButton: {
      minHeight: 36,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 10,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: '#F2C5BE',
      borderRadius: 12,
      backgroundColor: '#FCEBE8',
    },
    cancelOrderButtonText: {
      color: '#B84235',
      fontSize: 11,
      fontWeight: '800',
    },
    confirmModalBackdrop: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
      backgroundColor: 'rgba(0,0,0,0.68)',
    },
    confirmModalCard: {
      width: '100%',
      maxWidth: 420,
      gap: 12,
      padding: 20,
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderRadius: 22,
      backgroundColor: '#FFFFFF',
    },
    confirmModalTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    confirmIconBadge: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 13,
      backgroundColor: '#FCEBE8',
    },
    confirmCloseButton: {
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 11,
      backgroundColor: '#F0EBE5',
    },
    confirmModalTitle: {
      color: '#302820',
      fontSize: 18,
      fontWeight: '900',
    },
    confirmModalSubtitle: {
      color: '#887C72',
      fontSize: 12,
      lineHeight: 18,
    },
    confirmSummaryBox: {
      gap: 8,
      padding: 12,
      borderWidth: 1,
      borderColor: '#ECE4DC',
      borderRadius: 14,
      backgroundColor: '#FAF6F2',
    },
    confirmSummaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    confirmSummaryLabel: {
      color: '#91867D',
      fontSize: 11,
    },
    confirmSummaryOrderCode: {
      flex: 1,
      color: '#332A23',
      fontSize: 11,
      fontWeight: '800',
      textAlign: 'right',
    },
    confirmSummaryValue: {
      flex: 1,
      color: '#51463D',
      fontSize: 11,
      fontWeight: '700',
      textAlign: 'right',
    },
    confirmSummaryTotal: {
      color: '#302820',
      fontSize: 13,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    confirmModalActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 4,
    },
    keepOrderButton: {
      flex: 1,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderRadius: 13,
      backgroundColor: '#F0EBE5',
    },
    keepOrderButtonText: {
      color: '#302820',
      fontSize: 12,
      fontWeight: '800',
    },
    confirmCancelButton: {
      flex: 1,
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: 13,
      backgroundColor: '#B84235',
    },
    confirmCancelButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },
    profileCard: {
      minHeight: 91,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 15,
      borderRadius: 18,
      backgroundColor: '#F6EAE0',
    },
    profileAvatar: {
      width: 49,
      height: 49,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 17,
      backgroundColor: '#FFFFFF',
    },
    profileCopy: {
      flex: 1,
      gap: 4,
    },
    profileName: {
      color: '#342A22',
      fontSize: 14,
      fontWeight: '900',
    },
    profileDescription: {
      color: '#837367',
      fontSize: 10,
    },
    profileHint: {
      marginTop: 9,
      color: '#9A8E84',
      fontSize: 9,
    },
    profileFieldLabel: {
      marginTop: 10,
      marginBottom: 5,
      color: '#776B61',
      fontSize: 10,
      fontWeight: '700',
    },
    profileInput: {
      minHeight: 42,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: '#ECE4DC',
      borderRadius: 12,
      color: '#332A23',
      fontSize: 12,
      backgroundColor: '#FAF6F2',
    },
    profileErrorText: {
      marginTop: 8,
      color: '#B8462E',
      fontSize: 10,
      fontWeight: '600',
    },
    profileSaveButton: {
      minHeight: 42,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
      borderRadius: 12,
      backgroundColor: '#FF6B00',
    },
    profileSaveButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },
    signOutCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: 15,
      borderWidth: 1,
      borderColor: '#F0E9E2',
      borderRadius: 18,
      backgroundColor: '#FFFFFF',
    },
    signOutCopy: {
      flex: 1,
      gap: 4,
    },
    signOutTitle: {
      color: '#342A22',
      fontSize: 12,
      fontWeight: '800',
    },
    signOutDescription: {
      color: '#978B80',
      fontSize: 9,
    },
    profileSignOutButton: {
      minHeight: 37,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: '#F0D4C1',
      borderRadius: 12,
      backgroundColor: '#FFF8F3',
    },
    profileSignOutText: {
      color: '#D85A0A',
      fontSize: 10,
      fontWeight: '800',
    },
    disabledButton: {
      opacity: 0.6,
    },
    floatingToast: {
      position: 'absolute',
      top: 72,
      left: 18,
      right: 18,
      zIndex: 20,
      elevation: 10,
    },
    sheetWrapper: {
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
    },
    productDetailSheet: {
      maxHeight: '85%',
      paddingHorizontal: 20,
      paddingTop: 20,
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: '#FFFFFF',
    },
    productDetailContent: {
      paddingBottom: 24,
    },
    productDetailClose: {
      position: 'absolute',
      zIndex: 1,
      top: 28,
      right: 28,
      width: 34,
      height: 34,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 17,
      backgroundColor: 'rgba(255,255,255,0.92)',
    },
    productDetailImage: {
      width: '100%',
      height: 230,
      borderRadius: 17,
      backgroundColor: '#F6EAE0',
    },
    productDetailImageFallback: {
      width: '100%',
      height: 180,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 17,
      backgroundColor: '#F6EAE0',
    },
    productDetailCategory: {
      marginTop: 18,
      color: '#AA7958',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.45,
      textTransform: 'uppercase',
    },
    productDetailTitle: {
      marginTop: 5,
      color: '#302820',
      fontSize: 21,
      fontWeight: '900',
    },
    productDetailDescription: {
      marginTop: 8,
      color: '#776B61',
      fontSize: 13,
      lineHeight: 19,
    },
    productDetailBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginTop: 20,
    },
    productDetailPrice: {
      color: '#302820',
      fontSize: 19,
      fontWeight: '900',
      fontVariant: ['tabular-nums'],
    },
    productDetailAddButton: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
      borderRadius: 13,
      backgroundColor: '#FF6B00',
    },
    productDetailAddButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '800',
    },
    orderDetailSheet: {
      paddingHorizontal: 20,
      paddingTop: 20,
      borderWidth: 1,
      borderColor: '#E9E0D8',
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      backgroundColor: '#FFFFFF',
    },
    orderDetailContent: {
      gap: 12,
      paddingBottom: 36,
    },
    sheetHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      marginBottom: 3,
    },
    sheetHeadingCopy: {
      flex: 1,
      minWidth: 0,
    },
    sheetEyebrow: {
      color: '#91867D',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 1,
    },
    sheetTitle: {
      marginTop: 4,
      color: '#302820',
      fontSize: 18,
      lineHeight: 23,
      fontWeight: '900',
    },
    sheetCloseButton: {
      width: 44,
      height: 44,
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      backgroundColor: '#F0EBE5',
    },
    orderDetailStatus: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      borderRadius: 14,
      backgroundColor: '#FFF0E6',
    },
    orderDetailStatusLabel: {
      color: '#91867D',
      fontSize: 11,
    },
    orderDetailStatusValue: {
      color: '#E85F00',
      fontSize: 12,
      fontWeight: '800',
    },
    orderDetailAddress: {
      color: '#62584F',
      fontSize: 12,
      lineHeight: 18,
    },
    orderDetailPayment: {
      marginTop: 3,
      color: '#91867D',
      fontSize: 10,
      textAlign: 'right',
    },
  });

  // Map the storefront's legacy light-only colors onto the shared semantic palette.
  const themedStyleValue = (value: unknown, property = ''): unknown => {
    if (Array.isArray(value)) {
      return value.map((item) => themedStyleValue(item, property));
    }

    if (value !== null && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, themedStyleValue(item, key)]),
      );
    }

    if (typeof value !== 'string' || !property.toLowerCase().includes('color')) {
      return value;
    }

    const color = value.toLowerCase();
    if (color.startsWith('rgba(') || color.startsWith('transparent')) {
      return value;
    }
    const isBorder = property.toLowerCase().includes('border');
    const isBackground = property.toLowerCase().includes('background');
    if (property.toLowerCase().includes('shadow')) {
      return palette.shadow;
    }
    if (isBackground && color === '#faf6f2') {
      return palette.background;
    }
    if (color === '#ffffff' || color === '#fff' || color === 'white') {
      return isBackground ? palette.surface : isBorder ? palette.border : palette.white;
    }

    const rgb = color.match(/^#([0-9a-f]{6})$/);
    if (!rgb) {
      return value;
    }

    const red = parseInt(rgb[1].slice(0, 2), 16) / 255;
    const green = parseInt(rgb[1].slice(2, 4), 16) / 255;
    const blue = parseInt(rgb[1].slice(4, 6), 16) / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const luminance = (max + min) / 2;
    const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * luminance - 1));
    const delta = max - min;
    let hue = 0;
    if (delta !== 0) {
      if (max === red) {
        hue = ((green - blue) / delta) % 6;
      } else if (max === green) {
        hue = (blue - red) / delta + 2;
      } else {
        hue = (red - green) / delta + 4;
      }
      hue = (hue * 60 + 360) % 360;
    }

    if (isBorder) {
      return hue >= 15 && hue <= 50 && saturation > 0.12
        ? palette.accentBorder
        : palette.border;
    }

    const hasColorTint = delta > 0.14 || (isBackground && luminance > 0.7 && saturation > 0.12);
    if (hasColorTint) {
      if (hue >= 15 && hue <= 50) {
        return isBackground && luminance > 0.7 ? palette.softOrange : palette.orange;
      }
      if (hue >= 75 && hue <= 165) {
        return isBackground && luminance > 0.7 ? palette.successBg : palette.green;
      }
      if (hue >= 175 && hue <= 260) {
        return isBackground && luminance > 0.7 ? palette.infoBg : palette.blue;
      }
      if (hue >= 345 || hue <= 15) {
        return isBackground && luminance > 0.7 ? palette.dangerBg : palette.red;
      }
    }

    if (isBackground) {
      return luminance > 0.9 ? palette.surface : palette.surfaceAlt;
    }
    return luminance > 0.3 ? palette.muted : palette.ink;
  };

  return Object.fromEntries(
    Object.entries(styles).map(([key, value]) => [key, themedStyleValue(value)]),
  ) as typeof styles;
}