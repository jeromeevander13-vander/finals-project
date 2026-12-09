import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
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

import {
  CatalogProduct,
  CatalogProductInput,
  OrderStatus,
  useCatalog,
} from '@/hooks/use-catalog';
import type { AuthUser } from '@/hooks/use-auth';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'profile';
type OrderFilter = 'All' | OrderStatus;

type AdminDashboardProps = {
  user: AuthUser;
  isSigningOut: boolean;
  onSignOut: () => void;
  signOutError: string | null;
};

type ProductDraft = {
  name: string;
  categoryId: string;
  imageUri: string | null;
  price: string;
  originalPrice: string;
  shippingFee: string;
  tag: string;
  subtitle: string;
  stock: string;
};

const orderStatuses: OrderStatus[] = ['Pending', 'Preparing', 'Out for Delivery', 'Delivered'];

const nextOrderAction: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  Pending: { status: 'Preparing', label: 'Start preparing' },
  Preparing: { status: 'Out for Delivery', label: 'Mark on the way' },
  'Out for Delivery': { status: 'Delivered', label: 'Mark delivered' },
};

function formatPrice(amount: number): string {
  return `₱${amount.toLocaleString('en-PH')}`;
}

function emptyProductDraft(): ProductDraft {
  return {
    name: '',
    categoryId: '',
    imageUri: null,
    price: '',
    originalPrice: '',
    shippingFee: '0',
    tag: '',
    subtitle: '',
    stock: '',
  };
}

async function chooseImageFromLibrary(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.85,
  });

  return result.canceled ? null : result.assets[0]?.uri ?? null;
}

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad';
}) {
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A39990"
        style={styles.input}
        value={value}
      />
    </View>
  );
}

function AdminProductCard({
  product,
  categoryName,
  width,
  onEdit,
  onDelete,
}: {
  product: CatalogProduct;
  categoryName: string;
  width: number;
  onEdit: () => void;
  onDelete: () => void;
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
            <View style={styles.productArtOrb} />
            <SymbolView
              name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
              size={38}
              tintColor="#D87536"
            />
          </>
        )}
        {product.tag && (
          <View style={styles.productTag}>
            <Text numberOfLines={1} style={styles.productTagText}>
              {product.tag}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.productCardBody}>
        <Text style={styles.productCategory}>{categoryName}</Text>
        <Text numberOfLines={1} style={styles.productName}>
          {product.name}
        </Text>
        <Text numberOfLines={1} style={styles.productSubtitle}>
          {product.subtitle || 'No subtitle'}
        </Text>
        <View style={styles.priceStockRow}>
          <View style={styles.priceGroup}>
            <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
            {product.originalPrice !== null && (
              <Text style={styles.originalPrice}>{formatPrice(product.originalPrice)}</Text>
            )}
          </View>
          <Text style={product.stock > 0 ? styles.stockValue : styles.outOfStock}>
            {product.stock} in stock
          </Text>
        </View>
        <Text style={styles.productShippingFee}>
          {product.shippingFee === 0
            ? 'Free shipping'
            : `${formatPrice(product.shippingFee)} shipping / item`}
        </Text>
        <View style={styles.productActions}>
          <Pressable
            accessibilityRole="button"
            onPress={onEdit}
            style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
            <Text style={styles.editButtonText}>Edit</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Delete ${product.name}`}
            onPress={onDelete}
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
            <Text style={styles.deleteButtonText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function AdminTabBar({
  activeTab,
  onChangeTab,
}: {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
}) {
  const tabs = [
    { id: 'overview', label: 'Overview', iosIcon: 'square.grid.2x2.fill', androidIcon: 'dashboard' },
    { id: 'products', label: 'Products', iosIcon: 'bag.fill', androidIcon: 'shopping_bag' },
    { id: 'categories', label: 'Categories', iosIcon: 'square.grid.3x3.fill', androidIcon: 'category' },
    { id: 'orders', label: 'Orders', iosIcon: 'shippingbox.fill', androidIcon: 'inventory_2' },
    { id: 'profile', label: 'Profile', iosIcon: 'person.crop.circle.fill', androidIcon: 'person' },
  ] as const;

  return (
    <View accessibilityRole="tablist" style={styles.tabBar}>
      {tabs.map((tab) => {
        const selected = activeTab === tab.id;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={tab.id}
            onPress={() => onChangeTab(tab.id)}
            style={({ pressed }) => [styles.tabButton, pressed && styles.pressed]}>
            <SymbolView
              name={{ ios: tab.iosIcon, android: tab.androidIcon, web: tab.androidIcon }}
              size={19}
              tintColor={selected ? '#FF6B00' : '#9A9189'}
            />
            <Text style={[styles.tabLabel, selected && styles.activeTabLabel]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function GrabitAdminDashboard({
  user,
  isSigningOut,
  onSignOut,
  signOutError,
}: AdminDashboardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const {
    categories,
    products,
    orders,
    addCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
  } = useCatalog();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [categoryName, setCategoryName] = useState('');
  const [categoryImageUri, setCategoryImageUri] = useState<string | null>(null);
  const [productDraft, setProductDraft] = useState<ProductDraft>(emptyProductDraft);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('All');
  const [feedback, setFeedback] = useState<string | null>(null);

  const incomingOrderCount = orders.filter((order) => order.status !== 'Delivered').length;
  const productCardWidth = Math.floor((Math.min(windowWidth, 940) - 48 - 12) / 2);
  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => orderFilter === 'All' || order.status === orderFilter),
    [orderFilter, orders],
  );

  function handleAddCategory() {
    try {
      addCategory(categoryName, categoryImageUri);
      setCategoryName('');
      setCategoryImageUri(null);
      setFeedback('Category added to your store.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to add this category.');
    }
  }

  async function handlePickCategoryImage() {
    try {
      const imageUri = await chooseImageFromLibrary();

      if (imageUri) {
        setCategoryImageUri(imageUri);
        setFeedback(null);
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to select this category image.');
    }
  }

  async function handlePickProductImage() {
    try {
      const imageUri = await chooseImageFromLibrary();

      if (imageUri) {
        setProductDraft((current) => ({ ...current, imageUri }));
        setFeedback(null);
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to select this product image.');
    }
  }

  function handleDeleteCategory(categoryId: string) {
    try {
      deleteCategory(categoryId);
      setFeedback('Category removed.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to remove this category.');
    }
  }

  function editProduct(product: CatalogProduct) {
    setEditingProductId(product.id);
    setProductDraft({
      name: product.name,
      categoryId: product.categoryId,
      imageUri: product.imageUri,
      price: String(product.price),
      originalPrice: product.originalPrice === null ? '' : String(product.originalPrice),
      shippingFee: String(product.shippingFee),
      tag: product.tag ?? '',
      subtitle: product.subtitle,
      stock: String(product.stock),
    });
    setFeedback(null);
    setActiveTab('products');
  }

  function clearProductForm() {
    setProductDraft(emptyProductDraft());
    setEditingProductId(null);
    setFeedback(null);
  }

  function handleSaveProduct() {
    const price = Number(productDraft.price);
    const originalPrice = productDraft.originalPrice.trim()
      ? Number(productDraft.originalPrice)
      : null;
    const shippingFee = productDraft.shippingFee.trim()
      ? Number(productDraft.shippingFee)
      : 0;
    const stock = Number(productDraft.stock);

    if (!productDraft.name.trim()) {
      setFeedback('Enter a product name.');
      return;
    }

    if (!productDraft.categoryId) {
      setFeedback('Choose a category for this product.');
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setFeedback('Enter a price greater than zero.');
      return;
    }

    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice <= price)) {
      setFeedback('Original price must be greater than the current price.');
      return;
    }

    if (!Number.isFinite(shippingFee) || shippingFee < 0) {
      setFeedback('Shipping fee must be zero or more.');
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setFeedback('Enter a whole number for stock.');
      return;
    }

    const product: CatalogProductInput = {
      name: productDraft.name.trim(),
      categoryId: productDraft.categoryId,
      imageUri: productDraft.imageUri,
      subtitle: productDraft.subtitle.trim(),
      price,
      originalPrice,
      shippingFee,
      tag: productDraft.tag.trim() || null,
      stock,
    };

    try {
      if (editingProductId) {
        updateProduct(editingProductId, product);
        setFeedback('Product changes saved.');
      } else {
        addProduct(product);
        setFeedback('Product added to your store.');
      }

      setProductDraft(emptyProductDraft());
      setEditingProductId(null);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to save this product.');
    }
  }

  function handleDeleteProduct(product: CatalogProduct) {
    try {
      deleteProduct(product.id);
      if (editingProductId === product.id) {
        setProductDraft(emptyProductDraft());
        setEditingProductId(null);
      }
      setFeedback(`${product.name} removed from your store.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to delete this product.');
    }
  }

  function handleUpdateOrder(orderId: string, status: OrderStatus) {
    try {
      updateOrderStatus(orderId, status);
      setFeedback(`Order status updated to ${status}.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to update this order.');
    }
  }

  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.brandCopy}>
          <View style={styles.sellerBadge}>
            <View style={styles.sellerBadgeDot} />
            <Text style={styles.sellerBadgeText}>GRABIT SELLER CENTER</Text>
          </View>
          <Text style={styles.storeTitle}>Store Management</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          disabled={isSigningOut}
          onPress={onSignOut}
          style={({ pressed }) => [styles.headerSignOut, pressed && styles.pressed]}>
          {isSigningOut ? (
            <ActivityIndicator size="small" color="#FF6B00" />
          ) : (
            <SymbolView
              name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
              size={17}
              tintColor="#574D45"
            />
          )}
          <Text style={styles.headerSignOutText}>Sign out</Text>
        </Pressable>
      </View>

      {signOutError && (
        <View accessibilityRole="alert" style={styles.errorBanner}>
          <Text style={styles.errorText}>{signOutError}</Text>
          <Pressable accessibilityRole="button" onPress={onSignOut}>
            <Text style={styles.errorAction}>Try again</Text>
          </Pressable>
        </View>
      )}
      {feedback && (
        <View accessibilityRole="alert" style={styles.feedbackBanner}>
          <Text style={styles.feedbackText}>{feedback}</Text>
          <Pressable accessibilityRole="button" onPress={() => setFeedback(null)}>
            <SymbolView name={{ ios: 'xmark', android: 'close', web: 'close' }} size={13} tintColor="#8A6246" />
          </Pressable>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {activeTab === 'overview' && (
          <View style={styles.pageContent}>
            <View style={styles.welcomeRow}>
              <View>
                <Text style={styles.pageTitle}>Good to see you</Text>
                <Text style={styles.pageSubtitle}>Here&apos;s what&apos;s happening in your store.</Text>
              </View>
              <View style={styles.adminAvatar}>
                <SymbolView
                  name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                  size={20}
                  tintColor="#FF6B00"
                />
              </View>
            </View>

            <View style={styles.statsBanner}>
              <View style={styles.statsBannerHeading}>
                <View>
                  <Text style={styles.statsEyebrow}>YOUR STORE AT A GLANCE</Text>
                  <Text style={styles.statsTitle}>Growing starts here.</Text>
                </View>
                <View style={styles.statsIcon}>
                  <SymbolView
                    name={{ ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }}
                    size={21}
                    tintColor="#D96A23"
                  />
                </View>
              </View>
              <View style={styles.statsRow}>
                <StatCard label="Total Products" value={products.length} icon="bag.fill" />
                <View style={styles.statDivider} />
                <StatCard label="Categories" value={categories.length} icon="square.grid.3x3.fill" />
                <View style={styles.statDivider} />
                <StatCard label="Incoming Orders" value={incomingOrderCount} icon="shippingbox.fill" />
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Quick actions</Text>
                <Text style={styles.sectionCaption}>Keep your marketplace up to date.</Text>
              </View>
            </View>
            <View style={styles.quickActions}>
              <QuickAction
                title="Add a product"
                description="List a new item in your store"
                icon="plus"
                onPress={() => {
                  clearProductForm();
                  setActiveTab('products');
                }}
              />
              <QuickAction
                title="Manage categories"
                description="Organize your storefront"
                icon="square.grid.3x3.fill"
                onPress={() => setActiveTab('categories')}
              />
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Recent orders</Text>
                <Text style={styles.sectionCaption}>Your latest customer activity.</Text>
              </View>
              <Pressable onPress={() => setActiveTab('orders')} style={styles.textAction}>
                <Text style={styles.textActionLabel}>View all</Text>
                <SymbolView
                  name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                  size={12}
                  tintColor="#FF6B00"
                />
              </Pressable>
            </View>
            {orders.length > 0 ? (
              <View style={styles.surfaceCard}>
                {orders.slice(0, 3).map((order, index) => (
                  <View key={order.id}>
                    {index > 0 && <View style={styles.divider} />}
                    <View style={styles.recentOrderRow}>
                      <View style={styles.recentOrderIcon}>
                        <SymbolView
                          name={{ ios: 'shippingbox.fill', android: 'inventory_2', web: 'inventory_2' }}
                          size={17}
                          tintColor="#D96A23"
                        />
                      </View>
                      <View style={styles.recentOrderCopy}>
                        <Text style={styles.recentOrderName}>{order.customerName}</Text>
                        <Text style={styles.recentOrderDetail}>
                          {order.items.length} {order.items.length === 1 ? 'item' : 'items'} ·{' '}
                          {formatPrice(order.total)}
                        </Text>
                      </View>
                      <StatusPill status={order.status} />
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <EmptyPanel
                icon="shippingbox"
                title="No orders yet"
                description="Customer orders will appear here when they check out."
              />
            )}
          </View>
        )}

        {activeTab === 'categories' && (
          <View style={styles.pageContent}>
            <PageHeading
              title="Categories"
              subtitle="Create the collections customers will browse."
            />
            <View style={styles.surfaceCard}>
              <Text style={styles.cardTitle}>Add a category</Text>
              <View style={styles.categoryFormRow}>
                <TextInput
                  accessibilityLabel="Category name"
                  onChangeText={(value) => {
                    setCategoryName(value);
                    setFeedback(null);
                  }}
                  onSubmitEditing={handleAddCategory}
                  placeholder="e.g. Home & Living"
                  placeholderTextColor="#A39990"
                  returnKeyType="done"
                  style={styles.categoryInput}
                  value={categoryName}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={handleAddCategory}
                  style={({ pressed }) => [styles.orangeButton, pressed && styles.pressed]}>
                  <Text style={styles.orangeButtonPlus}>+</Text>
                  <Text style={styles.orangeButtonText}>Add Category</Text>
                </Pressable>
              </View>
              <View style={styles.imagePickerRow}>
                <View style={styles.photoPreview}>
                  {categoryImageUri ? (
                    <Image
                      accessibilityLabel="Category image preview"
                      contentFit="cover"
                      source={{ uri: categoryImageUri }}
                      style={styles.photoPreviewImage}
                    />
                  ) : (
                    <SymbolView
                      name={{ ios: 'square.grid.3x3.fill', android: 'category', web: 'category' }}
                      size={18}
                      tintColor="#D87536"
                    />
                  )}
                </View>
                <View style={styles.imagePickerCopy}>
                  <Text style={styles.imagePickerTitle}>Category image</Text>
                  <Text style={styles.imagePickerHint}>Optional storefront thumbnail</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handlePickCategoryImage()}
                  style={({ pressed }) => [styles.imagePickButton, pressed && styles.pressed]}>
                  <Text style={styles.imagePickText}>
                    {categoryImageUri ? 'Change' : 'Choose'}
                  </Text>
                </Pressable>
                {categoryImageUri && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove category image"
                    onPress={() => setCategoryImageUri(null)}
                    style={styles.removeImageButton}>
                    <SymbolView
                      name={{ ios: 'xmark', android: 'close', web: 'close' }}
                      size={13}
                      tintColor="#8A6D57"
                    />
                  </Pressable>
                )}
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Your categories</Text>
                <Text style={styles.sectionCaption}>
                  {categories.length} {categories.length === 1 ? 'category' : 'categories'} in your store
                </Text>
              </View>
            </View>
            {categories.length > 0 ? (
              <View style={styles.categoryGrid}>
                {categories.map((category) => {
                  const productCount = products.filter(
                    (product) => product.categoryId === category.id,
                  ).length;

                  return (
                    <View key={category.id} style={styles.categoryCard}>
                      <View style={styles.categoryChipIcon}>
                        {category.imageUri ? (
                          <Image
                            accessibilityLabel={`${category.name} category image`}
                            contentFit="cover"
                            source={{ uri: category.imageUri }}
                            style={styles.categoryCardImage}
                          />
                        ) : (
                          <SymbolView
                            name={{ ios: 'square.grid.3x3.fill', android: 'category', web: 'category' }}
                            size={16}
                            tintColor="#FF6B00"
                          />
                        )}
                      </View>
                      <View style={styles.categoryCardCopy}>
                        <Text numberOfLines={1} style={styles.categoryCardName}>
                          {category.name}
                        </Text>
                        <Text style={styles.categoryCardCount}>
                          {productCount} {productCount === 1 ? 'product' : 'products'}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Delete ${category.name} category`}
                        onPress={() => handleDeleteCategory(category.id)}
                        style={styles.iconButton}>
                        <SymbolView
                          name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                          size={16}
                          tintColor="#B74938"
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyPanel
                icon="square.grid.3x3"
                title="No categories yet"
                description="Add your first category to start organizing products."
              />
            )}
          </View>
        )}

        {activeTab === 'products' && (
          <View style={styles.pageContent}>
            <PageHeading
              title="Products"
              subtitle="Manage the items available in your storefront."
            />
            <View style={styles.surfaceCard}>
              <View style={styles.formHeadingRow}>
                <View>
                  <Text style={styles.cardTitle}>
                    {editingProductId ? 'Edit product' : 'Add New Product'}
                  </Text>
                  <Text style={styles.formSubtitle}>A few details make a great listing.</Text>
                </View>
                {editingProductId && (
                  <Pressable onPress={clearProductForm} style={styles.cancelEditButton}>
                    <Text style={styles.cancelEditText}>Cancel</Text>
                  </Pressable>
                )}
              </View>

              <FormField
                label="Product Name"
                onChangeText={(value) => setProductDraft((current) => ({ ...current, name: value }))}
                placeholder="Give your product a name"
                value={productDraft.name}
              />
              <View style={styles.formRow}>
                <View style={styles.formColumn}>
                  <FormField
                    label="Price (₱)"
                    keyboardType="decimal-pad"
                    onChangeText={(value) =>
                      setProductDraft((current) => ({ ...current, price: value }))
                    }
                    placeholder="0.00"
                    value={productDraft.price}
                  />
                </View>
                <View style={styles.formColumn}>
                  <FormField
                    label="Original Price (optional)"
                    keyboardType="decimal-pad"
                    onChangeText={(value) =>
                      setProductDraft((current) => ({ ...current, originalPrice: value }))
                    }
                    placeholder="0.00"
                    value={productDraft.originalPrice}
                  />
                </View>
              </View>
              <FormField
                label="Shipping fee per item (₱)"
                keyboardType="decimal-pad"
                onChangeText={(value) =>
                  setProductDraft((current) => ({ ...current, shippingFee: value }))
                }
                placeholder="0.00"
                value={productDraft.shippingFee}
              />
              <FormField
                label="Short Subtitle"
                onChangeText={(value) => setProductDraft((current) => ({ ...current, subtitle: value }))}
                placeholder="A short, helpful description"
                value={productDraft.subtitle}
              />
              <View style={styles.formRow}>
                <View style={styles.formColumn}>
                  <FormField
                    label="Tag (optional)"
                    onChangeText={(value) => setProductDraft((current) => ({ ...current, tag: value }))}
                    placeholder="e.g. Local pick"
                    value={productDraft.tag}
                  />
                </View>
                <View style={styles.formColumn}>
                  <FormField
                    label="Stock count"
                    keyboardType="numeric"
                    onChangeText={(value) =>
                      setProductDraft((current) => ({ ...current, stock: value }))
                    }
                    placeholder="0"
                    value={productDraft.stock}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Category</Text>
              {categories.length > 0 ? (
                <ScrollView
                  contentContainerStyle={styles.categorySelector}
                  horizontal
                  showsHorizontalScrollIndicator={false}>
                  {categories.map((category) => {
                    const selected = productDraft.categoryId === category.id;

                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={category.id}
                        onPress={() =>
                          setProductDraft((current) => ({ ...current, categoryId: category.id }))
                        }
                        style={[styles.categorySelectorPill, selected && styles.selectedPill]}>
                        <Text style={[styles.categorySelectorText, selected && styles.selectedPillText]}>
                          {category.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : (
                <Pressable
                  onPress={() => setActiveTab('categories')}
                  style={styles.categoryNeeded}>
                  <Text style={styles.categoryNeededText}>
                    Add a category before listing products.
                  </Text>
                  <Text style={styles.categoryNeededAction}>Manage categories</Text>
                </Pressable>
              )}

              <View style={styles.imagePickerRow}>
                <View style={styles.photoPreview}>
                  {productDraft.imageUri ? (
                    <Image
                      accessibilityLabel="Product image preview"
                      contentFit="cover"
                      source={{ uri: productDraft.imageUri }}
                      style={styles.photoPreviewImage}
                    />
                  ) : (
                    <SymbolView
                      name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
                      size={18}
                      tintColor="#D87536"
                    />
                  )}
                </View>
                <View style={styles.imagePickerCopy}>
                  <Text style={styles.imagePickerTitle}>Product image</Text>
                  <Text style={styles.imagePickerHint}>Optional square photo</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handlePickProductImage()}
                  style={({ pressed }) => [styles.imagePickButton, pressed && styles.pressed]}>
                  <Text style={styles.imagePickText}>
                    {productDraft.imageUri ? 'Change' : 'Choose'}
                  </Text>
                </Pressable>
                {productDraft.imageUri && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove product image"
                    onPress={() =>
                      setProductDraft((current) => ({ ...current, imageUri: null }))
                    }
                    style={styles.removeImageButton}>
                    <SymbolView
                      name={{ ios: 'xmark', android: 'close', web: 'close' }}
                      size={13}
                      tintColor="#8A6D57"
                    />
                  </Pressable>
                )}
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={categories.length === 0}
                onPress={handleSaveProduct}
                style={({ pressed }) => [
                  styles.saveProductButton,
                  pressed && styles.pressed,
                  categories.length === 0 && styles.disabledButton,
                ]}>
                <Text style={styles.saveProductButtonText}>
                  {editingProductId ? 'Save Changes' : 'Add Product'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.sectionHeading}>
              <View>
                <Text style={styles.sectionTitle}>Your listings</Text>
                <Text style={styles.sectionCaption}>
                  {products.length} {products.length === 1 ? 'product' : 'products'} in your store
                </Text>
              </View>
            </View>
            {products.length > 0 ? (
              <View style={styles.productGrid}>
                {products.map((product) => (
                  <AdminProductCard
                    key={product.id}
                    product={product}
                    width={productCardWidth}
                    categoryName={categoryNameById.get(product.categoryId) ?? 'Uncategorized'}
                    onEdit={() => editProduct(product)}
                    onDelete={() => handleDeleteProduct(product)}
                  />
                ))}
              </View>
            ) : (
              <EmptyPanel
                icon="bag"
                title="Your catalog is ready"
                description="Add your first product and it will appear in the client storefront."
              />
            )}
          </View>
        )}

        {activeTab === 'orders' && (
          <View style={styles.pageContent}>
            <PageHeading
              title="Incoming orders"
              subtitle="Review purchases and keep customers up to date."
            />
            <ScrollView
              contentContainerStyle={styles.statusFilters}
              horizontal
              showsHorizontalScrollIndicator={false}>
              {(['All', ...orderStatuses] as OrderFilter[]).map((status) => {
                const selected = orderFilter === status;

                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={status}
                    onPress={() => setOrderFilter(status)}
                    style={[styles.filterPill, selected && styles.selectedPill]}>
                    <Text style={[styles.filterPillText, selected && styles.selectedPillText]}>
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            {filteredOrders.length > 0 ? (
              <View style={styles.orderList}>
                {filteredOrders.map((order) => {
                  const nextAction = nextOrderAction[order.status];

                  return (
                    <View key={order.id} style={styles.surfaceCard}>
                      <View style={styles.orderTopRow}>
                        <View style={styles.orderHeading}>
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
                        <StatusPill status={order.status} />
                      </View>
                      <View style={styles.divider} />
                      <Text style={styles.customerName}>{order.customerName}</Text>
                      <Text style={styles.customerEmail}>{order.customerEmail}</Text>
                      <Text style={styles.shippingAddress}>{order.shippingAddress}</Text>
                      <View style={styles.orderLines}>
                        {order.items.map((item) => (
                          <View key={`${order.id}-${item.productId}`} style={styles.orderLine}>
                            <Text numberOfLines={1} style={styles.orderLineName}>
                              {item.quantity} × {item.productName}
                            </Text>
                            <Text style={styles.orderLineTotal}>
                              {formatPrice(item.unitPrice * item.quantity)}
                            </Text>
                          </View>
                        ))}
                      </View>
                      <View style={styles.orderDeliveryRow}>
                        <Text style={styles.orderDeliveryLabel}>Delivery fee</Text>
                        <Text style={styles.orderDeliveryValue}>
                          {order.deliveryFee === 0 ? 'FREE' : formatPrice(order.deliveryFee)}
                        </Text>
                      </View>
                      <View style={[styles.divider, styles.orderDivider]} />
                      <View style={styles.orderTotals}>
                        <Text style={styles.paymentMethod}>{order.paymentMethod}</Text>
                        <Text style={styles.orderTotal}>{formatPrice(order.total)}</Text>
                      </View>
                      {nextAction ? (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => handleUpdateOrder(order.id, nextAction.status)}
                          style={({ pressed }) => [
                            styles.orderActionButton,
                            pressed && styles.pressed,
                          ]}>
                          <Text style={styles.orderActionText}>{nextAction.label}</Text>
                          <SymbolView
                            name={{ ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' }}
                            size={14}
                            tintColor="#FFFFFF"
                          />
                        </Pressable>
                      ) : (
                        <View style={styles.deliveredNote}>
                          <SymbolView
                            name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
                            size={16}
                            tintColor="#438E5A"
                          />
                          <Text style={styles.deliveredNoteText}>Order delivered</Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : (
              <EmptyPanel
                icon="shippingbox"
                title={orders.length === 0 ? 'No orders to manage' : 'No orders in this status'}
                description={
                  orders.length === 0
                    ? 'Customer checkouts will appear here as soon as they are placed.'
                    : 'Choose another status filter to see more orders.'
                }
              />
            )}
          </View>
        )}

        {activeTab === 'profile' && (
          <View style={styles.pageContent}>
            <PageHeading title="Your profile" subtitle="Manage your seller account." />
            <View style={styles.profileCard}>
              <View style={styles.profileAvatar}>
                <SymbolView
                  name={{ ios: 'person.fill', android: 'person', web: 'person' }}
                  size={27}
                  tintColor="#FF6B00"
                />
              </View>
              <View style={styles.profileCopy}>
                <Text style={styles.profileName}>{user.name}</Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
              <View style={styles.adminRolePill}>
                <Text style={styles.adminRoleText}>ADMIN</Text>
              </View>
            </View>
            <View style={styles.surfaceCard}>
              <Text style={styles.cardTitle}>Store overview</Text>
              <ProfileMetric label="Products listed" value={products.length} />
              <View style={styles.divider} />
              <ProfileMetric label="Store categories" value={categories.length} />
              <View style={styles.divider} />
              <ProfileMetric label="Orders to fulfill" value={incomingOrderCount} />
            </View>
            <View style={styles.signOutCard}>
              <View style={styles.signOutCopy}>
                <Text style={styles.signOutTitle}>Sign out of Seller Center</Text>
                <Text style={styles.signOutDescription}>
                  You can sign back in to manage your store anytime.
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
                    name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
                    size={15}
                    tintColor="#FF6B00"
                  />
                )}
                <Text style={styles.profileSignOutText}>Sign out</Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      <AdminTabBar activeTab={activeTab} onChangeTab={setActiveTab} />
    </View>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: 'bag.fill' | 'square.grid.3x3.fill' | 'shippingbox.fill';
}) {
  const androidIcon = icon === 'bag.fill' ? 'shopping_bag' : icon === 'shippingbox.fill' ? 'inventory_2' : 'category';

  return (
    <View style={styles.statCard}>
      <SymbolView name={{ ios: icon, android: androidIcon, web: androidIcon }} size={16} tintColor="#A95D32" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({
  title,
  description,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  icon: 'plus' | 'square.grid.3x3.fill';
  onPress: () => void;
}) {
  const androidIcon = icon === 'plus' ? 'add' : 'category';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.quickActionCard, pressed && styles.pressed]}>
      <View style={styles.quickActionIcon}>
        <SymbolView name={{ ios: icon, android: androidIcon, web: androidIcon }} size={19} tintColor="#FF6B00" />
      </View>
      <View style={styles.quickActionCopy}>
        <Text style={styles.quickActionTitle}>{title}</Text>
        <Text style={styles.quickActionDescription}>{description}</Text>
      </View>
      <SymbolView
        name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        size={13}
        tintColor="#A3968B"
      />
    </Pressable>
  );
}

function PageHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={styles.pageHeading}>
      <Text style={styles.pageTitle}>{title}</Text>
      <Text style={styles.pageSubtitle}>{subtitle}</Text>
    </View>
  );
}

function EmptyPanel({
  icon,
  title,
  description,
}: {
  icon: 'shippingbox' | 'square.grid.3x3' | 'bag';
  title: string;
  description: string;
}) {
  const androidIcon = icon === 'bag' ? 'shopping_bag' : icon === 'shippingbox' ? 'inventory_2' : 'category';

  return (
    <View style={styles.emptyPanel}>
      <View style={styles.emptyIcon}>
        <SymbolView name={{ ios: icon, android: androidIcon, web: androidIcon }} size={26} tintColor="#D87536" />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </View>
  );
}

function StatusPill({ status }: { status: OrderStatus }) {
  const statusStyles: Record<OrderStatus, { background: string; color: string }> = {
    Pending: { background: '#FFF1E6', color: '#B65C20' },
    Preparing: { background: '#FDF2D5', color: '#96711C' },
    'Out for Delivery': { background: '#E8F0FB', color: '#456FAD' },
    Delivered: { background: '#EAF3E9', color: '#4C8557' },
  };

  return (
    <View style={[styles.statusPill, { backgroundColor: statusStyles[status].background }]}>
      <Text style={[styles.statusPillText, { color: statusStyles[status].color }]}>{status}</Text>
    </View>
  );
}

function ProfileMetric({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.profileMetric}>
      <Text style={styles.profileMetricLabel}>{label}</Text>
      <Text style={styles.profileMetricValue}>{value}</Text>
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
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  brandCopy: {
    flex: 1,
    gap: 4,
  },
  sellerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sellerBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#FF6B00',
  },
  sellerBadgeText: {
    color: '#A16C4C',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  storeTitle: {
    color: '#302820',
    fontSize: 17,
    fontWeight: '900',
  },
  headerSignOut: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: '#E9E0D8',
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
  },
  headerSignOutText: {
    color: '#574D45',
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.76,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginHorizontal: 20,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FFF0ED',
  },
  errorText: {
    flex: 1,
    color: '#9D3829',
    fontSize: 11,
  },
  errorAction: {
    color: '#B8462E',
    fontSize: 11,
    fontWeight: '800',
  },
  feedbackBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginHorizontal: 20,
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: '#FFF1E6',
  },
  feedbackText: {
    flex: 1,
    color: '#8A6246',
    fontSize: 11,
    lineHeight: 16,
  },
  scrollContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 940,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 5,
    paddingBottom: 10,
  },
  pageContent: {
    gap: 17,
    paddingBottom: 15,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 1,
  },
  pageTitle: {
    color: '#302820',
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    marginTop: 4,
    color: '#93877D',
    fontSize: 11,
    lineHeight: 16,
  },
  adminAvatar: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#FFF0E6',
  },
  statsBanner: {
    gap: 14,
    padding: 17,
    borderRadius: 20,
    backgroundColor: '#F6EAE0',
  },
  statsBannerHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsEyebrow: {
    color: '#9A694B',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  statsTitle: {
    marginTop: 4,
    color: '#39291F',
    fontSize: 18,
    fontWeight: '900',
  },
  statsIcon: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  statCard: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 4,
    paddingHorizontal: 5,
  },
  statValue: {
    color: '#342820',
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    color: '#876E5C',
    fontSize: 8,
    lineHeight: 12,
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    marginHorizontal: 5,
    backgroundColor: '#E4CCB9',
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    color: '#302820',
    fontSize: 15,
    fontWeight: '900',
  },
  sectionCaption: {
    marginTop: 3,
    color: '#93877D',
    fontSize: 10,
  },
  quickActions: {
    gap: 9,
  },
  quickActionCard: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  quickActionIcon: {
    width: 37,
    height: 37,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FFF0E6',
  },
  quickActionCopy: {
    flex: 1,
    gap: 3,
  },
  quickActionTitle: {
    color: '#372D25',
    fontSize: 11,
    fontWeight: '800',
  },
  quickActionDescription: {
    color: '#998D83',
    fontSize: 9,
  },
  textAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 5,
  },
  textActionLabel: {
    color: '#FF6B00',
    fontSize: 10,
    fontWeight: '800',
  },
  surfaceCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  recentOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 3,
  },
  recentOrderIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: '#FFF0E6',
  },
  recentOrderCopy: {
    flex: 1,
    gap: 3,
  },
  recentOrderName: {
    color: '#44372D',
    fontSize: 10,
    fontWeight: '800',
  },
  recentOrderDetail: {
    color: '#93877D',
    fontSize: 9,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 10,
    backgroundColor: '#EEE8E2',
  },
  emptyPanel: {
    minHeight: 155,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  emptyIcon: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 9,
    borderRadius: 15,
    backgroundColor: '#FFF0E6',
  },
  emptyTitle: {
    color: '#382E26',
    fontSize: 13,
    fontWeight: '900',
  },
  emptyDescription: {
    maxWidth: 280,
    marginTop: 4,
    color: '#95897F',
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
  pageHeading: {
    gap: 3,
  },
  cardTitle: {
    color: '#382E26',
    fontSize: 13,
    fontWeight: '900',
  },
  categoryFormRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 11,
  },
  imagePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  photoPreview: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: '#FFF0E6',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
  },
  imagePickerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  imagePickerTitle: {
    color: '#594B40',
    fontSize: 9,
    fontWeight: '800',
  },
  imagePickerHint: {
    color: '#978B80',
    fontSize: 8,
  },
  imagePickButton: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: '#FFF0E6',
  },
  imagePickText: {
    color: '#E76000',
    fontSize: 9,
    fontWeight: '800',
  },
  removeImageButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#F6F1EC',
  },
  categoryInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 43,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ECE4DC',
    borderRadius: 12,
    backgroundColor: '#FFFEFD',
    color: '#382E26',
    fontSize: 11,
  },
  orangeButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 11,
    borderRadius: 13,
    backgroundColor: '#FF6B00',
  },
  orangeButtonPlus: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  orangeButtonText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 9,
  },
  categoryCard: {
    width: '48%',
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  categoryChipIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: '#FFF0E6',
    overflow: 'hidden',
  },
  categoryCardImage: {
    width: '100%',
    height: '100%',
  },
  categoryCardCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  categoryCardName: {
    color: '#44372D',
    fontSize: 10,
    fontWeight: '800',
  },
  categoryCardCount: {
    color: '#9A8E84',
    fontSize: 8,
  },
  iconButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#FFF1ED',
  },
  formHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  formSubtitle: {
    marginTop: 3,
    color: '#978B80',
    fontSize: 9,
  },
  cancelEditButton: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F6F1EC',
  },
  cancelEditText: {
    color: '#776A5F',
    fontSize: 9,
    fontWeight: '700',
  },
  formField: {
    gap: 5,
    marginBottom: 10,
  },
  fieldLabel: {
    color: '#594B40',
    fontSize: 9,
    fontWeight: '800',
  },
  input: {
    minHeight: 41,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: '#ECE4DC',
    borderRadius: 11,
    backgroundColor: '#FFFEFD',
    color: '#382E26',
    fontSize: 11,
  },
  formRow: {
    flexDirection: 'row',
    gap: 9,
  },
  formColumn: {
    flex: 1,
    minWidth: 0,
  },
  categorySelector: {
    flexDirection: 'row',
    gap: 7,
    paddingVertical: 9,
  },
  categorySelectorPill: {
    minHeight: 31,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: '#F3EFEA',
  },
  selectedPill: {
    backgroundColor: '#FF6B00',
  },
  categorySelectorText: {
    color: '#685E55',
    fontSize: 9,
    fontWeight: '700',
  },
  selectedPillText: {
    color: '#FFFFFF',
  },
  categoryNeeded: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
    padding: 10,
    borderRadius: 11,
    backgroundColor: '#FFF6EF',
  },
  categoryNeededText: {
    flex: 1,
    color: '#8A6D57',
    fontSize: 9,
  },
  categoryNeededAction: {
    color: '#E76000',
    fontSize: 9,
    fontWeight: '800',
  },
  saveProductButton: {
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
    borderRadius: 13,
    backgroundColor: '#FF6B00',
  },
  saveProductButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  disabledButton: {
    opacity: 0.5,
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 11,
  },
  productCard: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  productArt: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#F8ECE1',
  },
  productArtOrb: {
    position: 'absolute',
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productTag: {
    position: 'absolute',
    left: 7,
    bottom: 7,
    maxWidth: '80%',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  productTagText: {
    color: '#845B3F',
    fontSize: 7,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  productCardBody: {
    gap: 3,
    padding: 9,
  },
  productCategory: {
    color: '#A97857',
    fontSize: 8,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  productName: {
    color: '#372D25',
    fontSize: 10,
    fontWeight: '900',
  },
  productSubtitle: {
    color: '#95897F',
    fontSize: 8,
  },
  productShippingFee: {
    marginTop: 2,
    color: '#8A5A3D',
    fontSize: 8,
    fontWeight: '700',
  },
  priceStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    marginTop: 4,
  },
  priceGroup: {
    flex: 1,
    gap: 1,
  },
  productPrice: {
    color: '#332A23',
    fontSize: 11,
    fontWeight: '900',
  },
  originalPrice: {
    color: '#A8A099',
    fontSize: 8,
    textDecorationLine: 'line-through',
  },
  stockValue: {
    color: '#4C8557',
    fontSize: 7,
    fontWeight: '700',
  },
  outOfStock: {
    color: '#B74938',
    fontSize: 7,
    fontWeight: '700',
  },
  productActions: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 7,
  },
  editButton: {
    flex: 1,
    minHeight: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#FFF0E6',
  },
  editButtonText: {
    color: '#D85A0A',
    fontSize: 9,
    fontWeight: '800',
  },
  deleteButton: {
    flex: 1,
    minHeight: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#FFF1ED',
  },
  deleteButtonText: {
    color: '#B74938',
    fontSize: 9,
    fontWeight: '800',
  },
  statusFilters: {
    flexDirection: 'row',
    gap: 7,
    paddingRight: 20,
  },
  filterPill: {
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 11,
    borderRadius: 18,
    backgroundColor: '#F3EFEA',
  },
  filterPillText: {
    color: '#685E55',
    fontSize: 9,
    fontWeight: '700',
  },
  orderList: {
    gap: 10,
  },
  orderTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderHeading: {
    flex: 1,
    gap: 3,
  },
  orderId: {
    color: '#342A22',
    fontSize: 11,
    fontWeight: '900',
  },
  orderDate: {
    color: '#9A8E84',
    fontSize: 8,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 8,
    fontWeight: '900',
  },
  customerName: {
    color: '#42362D',
    fontSize: 11,
    fontWeight: '800',
  },
  customerEmail: {
    marginTop: 2,
    color: '#93877D',
    fontSize: 9,
  },
  shippingAddress: {
    marginTop: 7,
    color: '#71645A',
    fontSize: 9,
    lineHeight: 13,
  },
  orderLines: {
    gap: 6,
    marginTop: 11,
  },
  orderLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 9,
  },
  orderLineName: {
    flex: 1,
    color: '#776B61',
    fontSize: 9,
  },
  orderLineTotal: {
    color: '#51463D',
    fontSize: 9,
    fontWeight: '700',
  },
  orderDeliveryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 9,
  },
  orderDeliveryLabel: {
    color: '#887C72',
    fontSize: 9,
  },
  orderDeliveryValue: {
    color: '#51463D',
    fontSize: 9,
    fontWeight: '700',
  },
  orderDivider: {
    marginVertical: 9,
  },
  orderTotals: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paymentMethod: {
    color: '#887C72',
    fontSize: 9,
  },
  orderTotal: {
    color: '#302820',
    fontSize: 13,
    fontWeight: '900',
  },
  orderActionButton: {
    minHeight: 37,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: '#FF6B00',
  },
  orderActionText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  deliveredNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 7,
  },
  deliveredNoteText: {
    color: '#4C8557',
    fontSize: 9,
    fontWeight: '800',
  },
  profileCard: {
    minHeight: 83,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#F6EAE0',
  },
  profileAvatar: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
  },
  profileCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  profileName: {
    color: '#382E26',
    fontSize: 12,
    fontWeight: '900',
  },
  profileEmail: {
    color: '#89786A',
    fontSize: 9,
  },
  adminRolePill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#FFE0CC',
  },
  adminRoleText: {
    color: '#B65317',
    fontSize: 7,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  profileMetric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  profileMetricLabel: {
    color: '#81756B',
    fontSize: 10,
  },
  profileMetricValue: {
    color: '#3E342B',
    fontSize: 10,
    fontWeight: '800',
  },
  signOutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0E9E2',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  signOutCopy: {
    flex: 1,
    gap: 4,
  },
  signOutTitle: {
    color: '#382E26',
    fontSize: 11,
    fontWeight: '800',
  },
  signOutDescription: {
    color: '#978B80',
    fontSize: 8,
    lineHeight: 12,
  },
  profileSignOutButton: {
    minHeight: 35,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: '#F0D4C1',
    borderRadius: 11,
    backgroundColor: '#FFF8F3',
  },
  profileSignOutText: {
    color: '#D85A0A',
    fontSize: 9,
    fontWeight: '800',
  },
  tabBar: {
    width: '96%',
    maxWidth: 700,
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    alignSelf: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 4,
    borderWidth: 1,
    borderColor: '#ECE6E0',
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    shadowColor: '#302820',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  tabButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 49,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 14,
  },
  tabLabel: {
    color: '#918980',
    fontSize: 8,
    fontWeight: '700',
  },
  activeTabLabel: {
    color: '#FF6B00',
  },
});
