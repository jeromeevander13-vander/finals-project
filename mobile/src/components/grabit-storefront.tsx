import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import { ShopTab, ShopTabBar } from '@/components/shop-tab-bar';
import type { CatalogProduct } from '@/hooks/use-catalog';
import { useCatalog } from '@/hooks/use-catalog';
import { useAuth } from '@/hooks/use-auth';

type GrabitStorefrontProps = {
  isSigningOut: boolean;
  onSignOut: () => void;
  signOutError: string | null;
};

function formatPrice(amount: number): string {
  return `₱${amount.toLocaleString('en-PH')}`;
}

function ProductCard({
  product,
  categoryName,
  width,
  quantity,
  isWishlisted,
  onAdd,
  onToggleWishlist,
}: {
  product: CatalogProduct;
  categoryName: string;
  width: number;
  quantity: number;
  isWishlisted: boolean;
  onAdd: () => void;
  onToggleWishlist: () => void;
}) {
  return (
    <View style={[styles.productCard, { width }]}>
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
              tintColor="#D87536"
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          onPress={onToggleWishlist}
          style={({ pressed }) => [styles.wishlistButton, pressed && styles.pressed]}>
          <SymbolView
            name={{
              ios: isWishlisted ? 'heart.fill' : 'heart',
              android: isWishlisted ? 'favorite' : 'favorite_border',
              web: isWishlisted ? 'favorite' : 'favorite_border',
            }}
            size={17}
            tintColor={isWishlisted ? '#FF6B00' : '#685F58'}
          />
        </Pressable>
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productCategory}>{categoryName}</Text>
        <Text numberOfLines={1} style={styles.productName}>
          {product.name}
        </Text>
        <Text numberOfLines={1} style={styles.productDetail}>
          {product.subtitle}
        </Text>
        <Text style={styles.productShippingFee}>
          {product.shippingFee === 0
            ? 'Free shipping'
            : `${formatPrice(product.shippingFee)} shipping / item`}
        </Text>
        <View style={styles.productBuyRow}>
          <View style={styles.priceGroup}>
            <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
            {product.originalPrice !== null && (
              <Text style={styles.originalPrice}>{formatPrice(product.originalPrice)}</Text>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
            disabled={product.stock === 0 || quantity >= product.stock}
            onPress={onAdd}
            style={({ pressed }) => [
              styles.addButton,
              (product.stock === 0 || quantity >= product.stock) && styles.disabledAddButton,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.addButtonPlus}>{product.stock === 0 ? '' : '+'}</Text>
            <Text style={styles.addButtonText}>
              {product.stock === 0 ? 'Sold out' : quantity > 0 ? `${quantity} · Add` : 'Add'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function QuantityControl({
  quantity,
  onDecrease,
  onIncrease,
}: {
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={styles.quantityControl}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        onPress={onDecrease}
        style={styles.quantityButton}>
        <Text style={styles.quantitySign}>−</Text>
      </Pressable>
      <Text style={styles.quantityText}>{quantity}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        onPress={onIncrease}
        style={styles.quantityButton}>
        <Text style={styles.quantitySign}>+</Text>
      </Pressable>
    </View>
  );
}

export function GrabitStorefront({
  isSigningOut,
  onSignOut,
  signOutError,
}: GrabitStorefrontProps) {
  const { user } = useAuth();
  const { categories, products, orders, placeOrder: saveOrder } = useCatalog();
  const { width: windowWidth } = useWindowDimensions();
  const [activeTab, setActiveTab] = useState<ShopTab>('home');
  const [address, setAddress] = useState('Estaca, Compostela, Cebu');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(() => new Set());
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'GCash'>(
    'Cash on Delivery',
  );
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const cartCount = products.reduce((total, product) => total + (cart[product.id] ?? 0), 0);
  const cartItems = useMemo(
    () =>
      products.flatMap((product) =>
        cart[product.id] ? [{ product, quantity: cart[product.id] }] : [],
      ),
    [cart, products],
  );
  const subtotal = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const deliveryFee = cartItems.reduce(
    (totalFee, item) => totalFee + item.product.shippingFee * item.quantity,
    0,
  );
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

  function updateQuantity(productId: string, delta: number) {
    const product = products.find((item) => item.id === productId);

    if (!product) {
      setCheckoutError('This product is no longer available.');
      return;
    }

    if (delta > 0 && (cart[productId] ?? 0) >= product.stock) {
      setCheckoutError(`Only ${product.stock} ${product.name} available.`);
      return;
    }

    setCart((current) => {
      const nextQuantity = (current[productId] ?? 0) + delta;
      const nextCart = { ...current };

      if (nextQuantity > 0) {
        nextCart[productId] = nextQuantity;
      } else {
        delete nextCart[productId];
      }

      return nextCart;
    });
    setCheckoutError(null);
  }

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

  function placeOrder() {
    if (cartItems.length === 0) {
      return;
    }

    try {
      saveOrder({
        customerName: user?.name ?? 'GrabIt customer',
        customerEmail: user?.email ?? '',
        shippingAddress: address.trim(),
        items: cartItems.map(({ product, quantity }) => ({
          productId: product.id,
          productName: product.name,
          categoryName: categoryNameById.get(product.categoryId) ?? 'Uncategorized',
          quantity,
          unitPrice: product.price,
          unitShippingFee: product.shippingFee,
        })),
        subtotal,
        deliveryFee,
        total,
        paymentMethod,
      });
      setCart({});
      setCheckoutError(null);
      setActiveTab('orders');
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Unable to place this order.');
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.locationRow}>
          <View style={styles.pinBadge}>
            <SymbolView
              name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
              size={19}
              tintColor="#FF6B00"
            />
          </View>
          <View style={styles.locationCopy}>
            <Text style={styles.eyebrow}>DELIVERING TO</Text>
            <TextInput
              accessibilityLabel="Delivery address"
              onChangeText={setAddress}
              placeholder="Add delivery address"
              placeholderTextColor="#A39A92"
              returnKeyType="done"
              selectTextOnFocus
              style={styles.addressInput}
              value={address}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          disabled={isSigningOut}
          onPress={onSignOut}
          style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}>
          {isSigningOut ? (
            <ActivityIndicator size="small" color="#FF6B00" />
          ) : (
            <SymbolView
              name={{
                ios: 'rectangle.portrait.and.arrow.right',
                android: 'logout',
                web: 'logout',
              }}
              size={19}
              tintColor="#574D45"
            />
          )}
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>

      {activeTab === 'home' && (
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <SymbolView
              name={{ ios: 'magnifyingglass', android: 'search', web: 'search' }}
              size={18}
              tintColor="#938980"
            />
            <TextInput
              accessibilityLabel="Search GrabIt products"
              onChangeText={setSearchQuery}
              placeholder="Search GrabIt products..."
              placeholderTextColor="#A39A92"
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
                  tintColor="#756B63"
                />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {signOutError && (
        <View accessibilityRole="alert" style={styles.errorAlert}>
          <Text style={styles.errorText}>{signOutError}</Text>
          <Pressable accessibilityRole="button" onPress={onSignOut}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      )}
      {checkoutError && (
        <View accessibilityRole="alert" style={styles.errorAlert}>
          <Text style={styles.errorText}>{checkoutError}</Text>
          <Pressable accessibilityRole="button" onPress={() => setCheckoutError(null)}>
            <Text style={styles.retryText}>Dismiss</Text>
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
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
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setActiveCategoryId(null);
                    setSearchQuery('');
                  }}
                  style={({ pressed }) => [styles.promoButton, pressed && styles.pressed]}>
                  <Text style={styles.promoButtonText}>Shop Now</Text>
                  <SymbolView
                    name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_right' }}
                    size={14}
                    tintColor="#FFFFFF"
                  />
                </Pressable>
              </View>
              <View style={styles.promoArt}>
                <View style={styles.promoSun} />
                <Text style={styles.promoEmoji}>🛍️</Text>
                <View style={styles.promoSpeedBadge}>
                  <SymbolView
                    name={{ ios: 'bolt.fill', android: 'bolt', web: 'bolt' }}
                    size={12}
                    tintColor="#FFFFFF"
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
                    tintColor="#FF6B00"
                  />
                </Pressable>
              )}
            </View>

            {categories.length > 0 ? (
              <ScrollView
                contentContainerStyle={styles.categoryRow}
                horizontal
                showsHorizontalScrollIndicator={false}>
                {[{ id: null, name: 'All', imageUri: null }, ...categories].map((category) => {
                  const isActive = activeCategoryId === category.id;

                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      key={category.id ?? 'all-categories'}
                      onPress={() => setActiveCategoryId(category.id)}
                      style={({ pressed }) => [
                        styles.categoryPill,
                        isActive && styles.activeCategoryPill,
                        pressed && styles.pressed,
                      ]}>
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
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.categoryEmptyNotice}>
                <SymbolView
                  name={{ ios: 'square.grid.3x3', android: 'category', web: 'category' }}
                  size={16}
                  tintColor="#D87536"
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
                    ? categoryNameById.get(activeCategoryId) ?? 'Products'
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

            {visibleProducts.length > 0 ? (
              <View style={styles.productGrid}>
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    categoryName={categoryNameById.get(product.categoryId) ?? 'Uncategorized'}
                    width={productCardWidth}
                    quantity={cart[product.id] ?? 0}
                    isWishlisted={wishlistedIds.has(product.id)}
                    onAdd={() => updateQuantity(product.id, 1)}
                    onToggleWishlist={() => toggleWishlist(product.id)}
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
                tintColor="#A75C25"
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
                              tintColor="#D87536"
                            />
                          )}
                        </View>
                        <View style={styles.cartItemInfo}>
                          <Text style={styles.cartItemName}>{product.name}</Text>
                          <Text style={styles.cartItemDetail}>{formatPrice(product.price)} each</Text>
                          <Text style={styles.cartItemShipping}>
                            {product.shippingFee === 0
                              ? 'Free shipping'
                              : `${formatPrice(product.shippingFee)} shipping each`}
                          </Text>
                          <Text style={styles.cartItemTotal}>
                            {formatPrice(product.price * quantity)}
                          </Text>
                        </View>
                        <QuantityControl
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
                    {(['Cash on Delivery', 'GCash'] as const).map((method) => {
                      const isSelected = paymentMethod === method;

                      return (
                        <Pressable
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                          key={method}
                          onPress={() => setPaymentMethod(method)}
                          style={[styles.paymentOption, isSelected && styles.selectedPaymentOption]}>
                          <View style={[styles.radio, isSelected && styles.radioSelected]}>
                            {isSelected && <View style={styles.radioDot} />}
                          </View>
                          <View style={styles.paymentCopy}>
                            <Text style={styles.paymentName}>{method}</Text>
                            <Text style={styles.paymentHint}>
                              {method === 'GCash' ? 'Pay securely with GCash' : 'Pay when it arrives'}
                            </Text>
                          </View>
                          <Text style={styles.paymentMark}>
                            {method === 'GCash' ? 'G' : '₱'}
                          </Text>
                        </Pressable>
                      );
                    })}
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
                    <Text style={deliveryFee === 0 ? styles.freeDelivery : styles.summaryValue}>
                      {deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee)}
                    </Text>
                  </View>
                  <View style={[styles.divider, styles.summaryDivider]} />
                  <View style={styles.summaryRow}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalValue}>{formatPrice(total)}</Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={placeOrder}
                    style={({ pressed }) => [styles.checkoutButton, pressed && styles.pressed]}>
                    <Text style={styles.checkoutButtonText}>Place Order</Text>
                    <SymbolView
                      name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_right' }}
                      size={16}
                      tintColor="#FFFFFF"
                    />
                  </Pressable>
                  <Text style={styles.checkoutNote}>
                    Delivery fees are calculated from each item&apos;s shipping fee.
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
            {orders.length === 0 ? (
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
                {orders.map((order) => (
                  <View key={order.id} style={styles.surfaceCard}>
                    <View style={styles.orderHeader}>
                      <View>
                        <Text style={styles.orderId}>Order {order.id}</Text>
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
                            : styles.pendingOrderStatus,
                        ]}>
                        <View style={styles.orderStatusDot} />
                        <Text
                          style={[
                            styles.orderStatusText,
                            order.status === 'Delivered'
                              ? styles.deliveredOrderStatusText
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
                      <Text style={order.deliveryFee === 0 ? styles.freeDelivery : styles.summaryValue}>
                        {order.deliveryFee === 0 ? 'FREE' : formatPrice(order.deliveryFee)}
                      </Text>
                    </View>
                    <View style={[styles.divider, styles.summaryDivider]} />
                    <View style={styles.orderFooter}>
                      <Text style={styles.orderPayment}>{order.paymentMethod}</Text>
                      <Text style={styles.orderTotal}>{formatPrice(order.total)}</Text>
                    </View>
                    <Text style={styles.orderLocalNote}>
                      Order status updates appear here in real time.
                    </Text>
                  </View>
                ))}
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
                  tintColor="#FF6B00"
                />
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileName}>{user?.name ?? 'GrabIt customer'}</Text>
                <Text style={styles.profileDescription}>{user?.email ?? 'Customer account'}</Text>
              </View>
              <SymbolView
                name={{ ios: 'checkmark.seal.fill', android: 'verified', web: 'verified' }}
                size={19}
                tintColor="#43A66B"
              />
            </View>

            <View style={styles.surfaceCard}>
              <Text style={styles.cardTitle}>Delivery address</Text>
              <View style={styles.profileAddress}>
                <View style={styles.profileAddressIcon}>
                  <SymbolView
                    name={{ ios: 'mappin.and.ellipse', android: 'location_on', web: 'location_on' }}
                    size={17}
                    tintColor="#FF6B00"
                  />
                </View>
                <Text style={styles.profileAddressText}>
                  {address.trim() || 'Add an address on the Home tab'}
                </Text>
              </View>
              <Text style={styles.profileHint}>Edit this anytime from the Home screen.</Text>
            </View>

            <View style={styles.signOutCard}>
              <View style={styles.signOutCopy}>
                <Text style={styles.signOutTitle}>Signing out?</Text>
                <Text style={styles.signOutDescription}>
                  You can sign back in whenever you are ready.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                disabled={isSigningOut}
                onPress={onSignOut}
                style={({ pressed }) => [
                  styles.profileSignOutButton,
                  pressed && styles.pressed,
                  isSigningOut && styles.disabledButton,
                ]}>
                {isSigningOut ? (
                  <ActivityIndicator size="small" color="#FF6B00" />
                ) : (
                  <SymbolView
                    name={{
                      ios: 'rectangle.portrait.and.arrow.right',
                      android: 'logout',
                      web: 'logout',
                    }}
                    size={16}
                    tintColor="#FF6B00"
                  />
                )}
                <Text style={styles.profileSignOutText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      <ShopTabBar activeTab={activeTab} cartCount={cartCount} onChangeTab={setActiveTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAF6F2',
  },
  topBar: {
    width: '100%',
    maxWidth: 940,
    alignSelf: 'center',
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#FAF6F2',
  },
  locationRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    flexDirection: 'row',
    gap: 8,
    paddingRight: 20,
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
    minHeight: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F0EBE5',
  },
  activeCategoryPill: {
    backgroundColor: '#FF6B00',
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
  },
  originalPrice: {
    color: '#A8A099',
    fontSize: 9,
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
  },
  freeDelivery: {
    color: '#3F985A',
    fontSize: 10,
    fontWeight: '900',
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
  orderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
  deliveredOrderStatusText: {
    color: '#4C8557',
  },
  pendingOrderStatusText: {
    color: '#B65C20',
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
  },
  orderItemPrice: {
    color: '#51463D',
    fontSize: 10,
    fontWeight: '700',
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
  },
  orderLocalNote: {
    marginTop: 9,
    color: '#A0958B',
    fontSize: 9,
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
  profileAddress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  profileAddressIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FFF0E6',
  },
  profileAddressText: {
    flex: 1,
    color: '#55483E',
    fontSize: 11,
    fontWeight: '600',
  },
  profileHint: {
    marginTop: 9,
    color: '#9A8E84',
    fontSize: 9,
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
});
