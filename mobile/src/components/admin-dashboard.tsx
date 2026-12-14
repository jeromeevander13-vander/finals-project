import { SymbolView } from 'expo-symbols';
import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';

import {
  adjustAdminProductStock,
  createAdminCategory,
  createAdminProduct,
  fetchAdminDashboard,
  fetchAdminCategories,
  fetchAdminOrders,
  fetchAdminProducts,
  fetchAdminRiders,
  uploadAdminImage,
  updateAdminOrder,
  updateAdminProduct,
} from '@/api/admin';
import type {
  AdminCategory,
  AdminDashboardData,
  AdminImageFile,
  AdminOrder,
  AdminOrderFilter,
  AdminOrderStatus,
  AdminProduct,
  AdminProductInput,
  AdminRider,
} from '@/api/admin';
import type { AuthUser } from '@/hooks/use-auth';

type AdminSection = 'overview' | 'orders' | 'products';
type AdminThemeMode = 'light' | 'dark';
type AdminDashboardProps = {
  user: AuthUser;
  isSigningOut: boolean;
  onSignOut: () => void;
  signOutError: string | null;
};

type AdminPalette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  mutedSecondary: string;
  border: string;
  orange: string;
  green: string;
  blue: string;
  red: string;
  white: string;
  softOrange: string;
  successBg: string;
  successText: string;
  dangerBg: string;
  dangerText: string;
  infoBg: string;
  infoText: string;
  warningBg: string;
  warningText: string;
  shadow: string;
  errorBorder: string;
  errorBg: string;
  errorText: string;
  metricOrangeBg: string;
  metricGreenBg: string;
  metricBlueBg: string;
  metricRedBg: string;
  pendingBg: string;
  pendingBorder: string;
  pendingIconBg: string;
  accentBorder: string;
  accentSoft: string;
  subtle: string;
  handle: string;
  selectedChipBg: string;
  selectedChipText: string;
};

const lightPalette: AdminPalette = {
  background: '#F6F5F1',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEAE4',
  ink: '#29251F',
  muted: '#8B837A',
  mutedSecondary: '#A09A92',
  border: '#EAE6DF',
  orange: '#E96B2C',
  green: '#2A8A57',
  blue: '#4C75B9',
  red: '#C34C3D',
  white: '#FFFFFF',
  softOrange: '#FFF0E6',
  successBg: '#E8F5EC',
  successText: '#267342',
  dangerBg: '#FCEBE8',
  dangerText: '#B84235',
  infoBg: '#EAF2FF',
  infoText: '#3562A8',
  warningBg: '#FFF2E5',
  warningText: '#B55A22',
  shadow: '#3A332C',
  errorBorder: '#F1C9C2',
  errorBg: '#FFF2EF',
  errorText: '#A53D30',
  metricOrangeBg: '#FFF0E6',
  metricGreenBg: '#E9F5ED',
  metricBlueBg: '#EDF2FC',
  metricRedBg: '#FCEDEB',
  pendingBg: '#FFF8F0',
  pendingBorder: '#F2E0CD',
  pendingIconBg: '#FFEBDC',
  accentBorder: '#F3D4C1',
  accentSoft: '#FFF9F5',
  subtle: '#B6AEA4',
  handle: '#D8D2CA',
  selectedChipBg: '#29251F',
  selectedChipText: '#FFFFFF',
};

const darkPalette: AdminPalette = {
  background: '#111512',
  surface: '#1B211D',
  surfaceAlt: '#252C27',
  ink: '#F1F4EF',
  muted: '#A5AEA7',
  mutedSecondary: '#818B83',
  border: '#343D36',
  orange: '#F18349',
  green: '#62C184',
  blue: '#81A9F2',
  red: '#F08073',
  white: '#FFFFFF',
  softOrange: '#38271D',
  successBg: '#1E3526',
  successText: '#8AD49F',
  dangerBg: '#3A2523',
  dangerText: '#F09084',
  infoBg: '#202F43',
  infoText: '#9ABCF7',
  warningBg: '#3B2A1D',
  warningText: '#F5B079',
  shadow: '#000000',
  errorBorder: '#62413B',
  errorBg: '#342321',
  errorText: '#F3A69B',
  metricOrangeBg: '#38271D',
  metricGreenBg: '#1E3526',
  metricBlueBg: '#202F43',
  metricRedBg: '#3A2523',
  pendingBg: '#2A241F',
  pendingBorder: '#51402F',
  pendingIconBg: '#3B2A20',
  accentBorder: '#60412F',
  accentSoft: '#30251F',
  subtle: '#667067',
  handle: '#485149',
  selectedChipBg: '#E96B2C',
  selectedChipText: '#FFFFFF',
};

const themeStorageKey = '@grabit/admin-theme';

type AdminThemeContextValue = {
  mode: AdminThemeMode;
  palette: AdminPalette;
  styles: ReturnType<typeof createStyles>;
  toggleTheme: () => void;
  themeError: string | null;
};

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

function useAdminTheme(): AdminThemeContextValue {
  const context = useContext(AdminThemeContext);
  if (!context) {
    throw new Error('Admin theme context is unavailable.');
  }
  return context;
}

const orderFilters: { label: string; value: AdminOrderFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Packing', value: 'packing' },
  { label: 'Out for delivery', value: 'out_for_delivery' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
];

const editableStatuses: { label: string; value: AdminOrderStatus }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Packing', value: 'processing' },
  { label: 'Out for delivery', value: 'out_for_delivery' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
  { label: 'Failed', value: 'failed' },
];

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

type SelectedAdminImage = AdminImageFile & { size?: number };

function imageMimeType(name: string, mimeType?: string | null): string {
  const normalizedType = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  const typeByExtension: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const result = normalizedType?.startsWith('image/')
    ? normalizedType
    : typeByExtension[extension];
  if (!result || !['image/jpeg', 'image/png', 'image/webp'].includes(result)) {
    throw new Error('Choose a JPG, PNG, or WebP image.');
  }
  return result;
}

function selectedAdminImage(
  asset: {
    uri: string;
    name: string;
    mimeType?: string | null;
    size?: number;
    file?: File;
  },
): SelectedAdminImage {
  if (asset.size !== undefined && asset.size > 5 * 1024 * 1024) {
    throw new Error('Choose an image smaller than 5 MB.');
  }
  const type = imageMimeType(asset.name, asset.mimeType);
  const extension = type === 'image/jpeg' ? 'jpg' : type.split('/')[1];
  const nameWithoutExtension = asset.name.replace(/\.[^.]+$/, '');
  const name = `${nameWithoutExtension.replace(/[^\w.-]/g, '_') || 'grabit-image'}.${extension}`;
  return {
    uri: asset.uri,
    name,
    type,
    ...(asset.file ? { file: asset.file } : {}),
    ...(asset.size !== undefined ? { size: asset.size } : {}),
  };
}

async function pickAdminImage(source: 'photos' | 'files'): Promise<SelectedAdminImage | null> {
  if (source === 'photos') {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      legacy: true,
    });
    const asset = result.assets?.[0];
    if (result.canceled || !asset) {
      return null;
    }

    return selectedAdminImage({
      uri: asset.uri,
      name: asset.fileName ?? `grabit-image-${Date.now()}.jpg`,
      mimeType: asset.mimeType ?? 'image/jpeg',
      size: asset.fileSize,
      file: asset.file,
    });
  }

  const result = await DocumentPicker.getDocumentAsync({
    type: 'image/*',
    copyToCacheDirectory: true,
    multiple: false,
    base64: false,
  });
  const asset = result.assets?.[0];
  if (result.canceled || !asset) {
    return null;
  }

  return selectedAdminImage({
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType,
    size: asset.size,
    file: asset.file,
  });
}

function formatCurrency(value: number | string | null): string {
  if (value === null || !Number.isFinite(Number(value))) {
    return '—';
  }

  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusLabel(status: AdminOrderStatus): string {
  switch (status) {
    case 'confirmed':
    case 'processing':
    case 'ready_for_pickup':
      return 'Packing';
    case 'out_for_delivery':
      return 'Out for delivery';
    default:
      return status.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}

function statusColors(
  status: AdminOrderStatus,
  palette: AdminPalette,
): { background: string; color: string } {
  if (status === 'delivered') {
    return { background: palette.successBg, color: palette.successText };
  }
  if (status === 'cancelled' || status === 'failed') {
    return { background: palette.dangerBg, color: palette.dangerText };
  }
  if (status === 'out_for_delivery') {
    return { background: palette.infoBg, color: palette.infoText };
  }
  return { background: palette.warningBg, color: palette.warningText };
}

function Icon({
  ios,
  android,
  color,
  size = 18,
}: {
  ios: SFSymbol;
  android: AndroidSymbol;
  color?: string;
  size?: number;
}) {
  const { palette } = useAdminTheme();
  return (
    <SymbolView
      name={{ ios, android, web: android }}
      size={size}
      tintColor={color ?? palette.ink}
    />
  );
}

function ImagePickerField({
  label,
  imageUri,
  imageName,
  palette,
  disabled,
  onChoosePhotos,
  onChooseFiles,
  onClear,
}: {
  label: string;
  imageUri: string | null;
  imageName: string | null;
  palette: AdminPalette;
  disabled: boolean;
  onChoosePhotos: () => void;
  onChooseFiles: () => void;
  onClear: () => void;
}) {
  const pickerButton = (title: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={{
        paddingHorizontal: 10,
        paddingVertical: 7,
        borderRadius: 9,
        backgroundColor: palette.softOrange,
        opacity: disabled ? 0.6 : 1,
      }}>
      <Text style={{ color: palette.orange, fontSize: 11, fontWeight: '700' }}>{title}</Text>
    </Pressable>
  );

  return (
    <View style={{ gap: 7, marginTop: 14 }}>
      <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '700' }}>{label}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 10,
          borderWidth: 1,
          borderColor: palette.border,
          borderRadius: 14,
          backgroundColor: palette.surface,
        }}>
        {imageUri ? (
          <Image
            accessibilityLabel={`${label} preview`}
            resizeMode="cover"
            source={{ uri: imageUri }}
            style={{ width: 68, height: 68, borderRadius: 10, backgroundColor: palette.surfaceAlt }}
          />
        ) : (
          <View
            style={{
              width: 68,
              height: 68,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 10,
              backgroundColor: palette.surfaceAlt,
            }}>
            <Icon ios="photo" android="image" color={palette.muted} size={22} />
          </View>
        )}
        <View style={{ flex: 1, gap: 6 }}>
          <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 11, fontWeight: '600' }}>
            {imageName ?? (imageUri ? 'Current image' : 'No image selected')}
          </Text>
          <Text style={{ color: palette.muted, fontSize: 10 }}>JPG, PNG or WebP · Max 5 MB</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
            {pickerButton('Photos', onChoosePhotos)}
            {pickerButton('Browse files', onChooseFiles)}
            {imageUri && (
              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                onPress={onClear}
                style={{ paddingHorizontal: 8, paddingVertical: 7 }}>
                <Text style={{ color: palette.red, fontSize: 11, fontWeight: '700' }}>Remove</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

function SectionTabs({
  selected,
  onChange,
}: {
  selected: AdminSection;
  onChange: (section: AdminSection) => void;
}) {
  const { styles } = useAdminTheme();
  const sections: { label: string; value: AdminSection }[] = [
    { label: 'Overview', value: 'overview' },
    { label: 'Orders', value: 'orders' },
    { label: 'Products', value: 'products' },
  ];

  return (
    <View accessibilityRole="tablist" style={styles.sectionTabs}>
      {sections.map((section) => (
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: selected === section.value }}
          key={section.value}
          onPress={() => onChange(section.value)}
          style={[styles.sectionTab, selected === section.value && styles.sectionTabSelected]}>
          <Text
            style={[
              styles.sectionTabText,
              selected === section.value && styles.sectionTabTextSelected,
            ]}>
            {section.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = 'orange',
  wide,
}: {
  label: string;
  value: string;
  detail: string;
  icon: { ios: SFSymbol; android: AndroidSymbol };
  tone?: 'orange' | 'green' | 'blue' | 'red';
  wide: number;
}) {
  const { palette, styles } = useAdminTheme();
  return (
    <View style={[styles.metricCard, { width: wide }]}>
      <View style={[styles.metricIcon, styles[`metricIcon_${tone}`]]}>
        <Icon ios={icon.ios} android={icon.android} color={palette[tone]} size={17} />
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text adjustsFontSizeToFit minimumFontScale={0.76} numberOfLines={1} style={styles.metricValue}>
        {value}
      </Text>
      <Text numberOfLines={1} style={styles.metricDetail}>{detail}</Text>
    </View>
  );
}

function OrderStatusBadge({ status }: { status: AdminOrderStatus }) {
  const { palette, styles } = useAdminTheme();
  const colors = statusColors(status, palette);

  return (
    <View style={[styles.statusBadge, { backgroundColor: colors.background }]}>
      <View style={[styles.statusDot, { backgroundColor: colors.color }]} />
      <Text style={[styles.statusBadgeText, { color: colors.color }]}>{statusLabel(status)}</Text>
    </View>
  );
}

export function AdminDashboard({
  user,
  isSigningOut,
  onSignOut,
  signOutError,
}: AdminDashboardProps) {
  const [mode, setMode] = useState<AdminThemeMode>('light');
  const [themeReady, setThemeReady] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const palette = mode === 'dark' ? darkPalette : lightPalette;
  const styles = useMemo(() => createStyles(palette), [palette]);
  const toggleTheme = useCallback(() => {
    setMode((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    let active = true;

    AsyncStorage.getItem(themeStorageKey)
      .then((savedMode) => {
        if (active && (savedMode === 'light' || savedMode === 'dark')) {
          setMode(savedMode);
        }
      })
      .catch((storageError: unknown) => {
        if (active) {
          setThemeError(`Could not load the saved theme: ${messageFrom(storageError)}`);
        }
      })
      .finally(() => {
        if (active) {
          setThemeReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!themeReady) {
      return;
    }

    let active = true;
    AsyncStorage.setItem(themeStorageKey, mode)
      .then(() => {
        if (active) {
          setThemeError(null);
        }
      })
      .catch((storageError: unknown) => {
        if (active) {
          setThemeError(`Could not save the theme preference: ${messageFrom(storageError)}`);
        }
      });

    return () => {
      active = false;
    };
  }, [mode, themeReady]);

  const themeContext = useMemo(
    () => ({ mode, palette, styles, toggleTheme, themeError }),
    [mode, palette, styles, toggleTheme, themeError],
  );

  return (
    <AdminThemeContext.Provider value={themeContext}>
      <AdminDashboardContent
        isSigningOut={isSigningOut}
        onSignOut={onSignOut}
        signOutError={signOutError}
        user={user}
      />
    </AdminThemeContext.Provider>
  );
}

function AdminDashboardContent({
  user,
  isSigningOut,
  onSignOut,
  signOutError,
}: AdminDashboardProps) {
  const { mode, palette, styles, toggleTheme, themeError } = useAdminTheme();
  const { width: viewportWidth } = useWindowDimensions();
  const [section, setSection] = useState<AdminSection>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [riders, setRiders] = useState<AdminRider[]>([]);
  const [orderFilter, setOrderFilter] = useState<AdminOrderFilter>('all');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryId, setProductCategoryId] = useState<number | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [activeOrder, setActiveOrder] = useState<AdminOrder | null>(null);
  const [orderStatusDraft, setOrderStatusDraft] = useState<AdminOrderStatus>('pending');
  const [riderDraft, setRiderDraft] = useState<number | null>(null);
  const [stockProduct, setStockProduct] = useState<AdminProduct | null>(null);
  const [stockDirection, setStockDirection] = useState<1 | -1>(1);
  const [stockQuantity, setStockQuantity] = useState('1');
  const [stockReason, setStockReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categoryImageUrl, setCategoryImageUrl] = useState('');
  const [categoryImageFile, setCategoryImageFile] = useState<SelectedAdminImage | null>(null);
  const [isCreatingCategory, setIsCreatingCategory] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isProductModalVisible, setIsProductModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);
  const [formCategoryId, setFormCategoryId] = useState<number | null>(null);
  const [formProductName, setFormProductName] = useState('');
  const [formProductDescription, setFormProductDescription] = useState('');
  const [formBasePrice, setFormBasePrice] = useState('');
  const [formCostPrice, setFormCostPrice] = useState('');
  const [formStockQty, setFormStockQty] = useState('0');
  const [formLowStockThreshold, setFormLowStockThreshold] = useState('5');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formImageFile, setFormImageFile] = useState<SelectedAdminImage | null>(null);
  const [formIsActive, setFormIsActive] = useState(true);

  const maxContentWidth = Math.min(viewportWidth, 900);
  const sidePadding = viewportWidth < 480 ? 18 : 24;
  const cardWidth = Math.max(130, (maxContentWidth - sidePadding * 2 - 12) / 2);

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await fetchAdminDashboard());
      setLastUpdated(new Date());
    } catch (loadError) {
      setError(messageFrom(loadError));
    }
  }, []);

  const loadOrders = useCallback(async (filter: AdminOrderFilter) => {
    setOrdersLoading(true);
    try {
      const response = await fetchAdminOrders(filter);
      setOrders(response.data);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async (search: string, categoryId: number | null) => {
    setProductsLoading(true);
    try {
      const response = await fetchAdminProducts(search, categoryId);
      setProducts(response.data);
    } catch (loadError) {
      setError(messageFrom(loadError));
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await fetchAdminCategories());
    } catch (loadError) {
      setError(messageFrom(loadError));
    }
  }, []);

  const loadRiders = useCallback(async () => {
    try {
      setRiders(await fetchAdminRiders());
    } catch (loadError) {
      setError(messageFrom(loadError));
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      const results = await Promise.allSettled([
        fetchAdminDashboard(),
        fetchAdminOrders('all'),
        fetchAdminProducts(),
        fetchAdminCategories(),
        fetchAdminRiders(),
      ]);

      if (!active) {
        return;
      }

      const [dashboardResult, ordersResult, productsResult, categoriesResult, ridersResult] = results;
      const failures: string[] = [];

      if (dashboardResult.status === 'fulfilled') {
        setDashboard(dashboardResult.value);
        setLastUpdated(new Date());
      } else {
        failures.push(messageFrom(dashboardResult.reason));
      }
      if (ordersResult.status === 'fulfilled') {
        setOrders(ordersResult.value.data);
      } else {
        failures.push(messageFrom(ordersResult.reason));
      }
      if (productsResult.status === 'fulfilled') {
        setProducts(productsResult.value.data);
      } else {
        failures.push(messageFrom(productsResult.reason));
      }
      if (categoriesResult.status === 'fulfilled') {
        setCategories(categoriesResult.value);
      } else {
        failures.push(messageFrom(categoriesResult.reason));
      }
      if (ridersResult.status === 'fulfilled') {
        setRiders(ridersResult.value);
      } else {
        failures.push(messageFrom(ridersResult.reason));
      }

      setError(failures[0] ?? null);
      setIsInitialLoading(false);
    }

    void loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const didSkipOrderEffect = useRef(false);
  useEffect(() => {
    if (!didSkipOrderEffect.current) {
      didSkipOrderEffect.current = true;
      return;
    }

    void loadOrders(orderFilter);
  }, [loadOrders, orderFilter]);

  const didSkipProductEffect = useRef(false);
  useEffect(() => {
    if (!didSkipProductEffect.current) {
      didSkipProductEffect.current = true;
      return;
    }

    const timer = setTimeout(
      () => void loadProducts(productSearch, productCategoryId),
      250,
    );
    return () => clearTimeout(timer);
  }, [loadProducts, productSearch, productCategoryId]);

  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      await Promise.all([
        loadDashboard(),
        loadOrders(orderFilter),
        loadProducts(productSearch, productCategoryId),
        loadCategories(),
        loadRiders(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [
    loadCategories,
    loadDashboard,
    loadOrders,
    loadProducts,
    loadRiders,
    orderFilter,
    productCategoryId,
    productSearch,
  ]);

  function openOrder(order: AdminOrder) {
    setError(null);
    setActiveOrder(order);
    setOrderStatusDraft(order.order_status);
    setRiderDraft(order.rider?.id ?? null);
  }

  async function saveOrderChanges() {
    if (!activeOrder) {
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await updateAdminOrder(activeOrder.id, {
        order_status: orderStatusDraft,
        rider_id: riderDraft,
      });
      setActiveOrder(null);
      await Promise.all([loadOrders(orderFilter), loadDashboard()]);
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  function openStockAdjustment(product: AdminProduct) {
    setError(null);
    setStockProduct(product);
    setStockDirection(1);
    setStockQuantity('1');
    setStockReason('');
  }

  async function chooseCategoryImage(source: 'photos' | 'files') {
    setError(null);
    try {
      const image = await pickAdminImage(source);
      if (image) {
        setCategoryImageFile(image);
        setCategoryImageUrl('');
      }
    } catch (pickError) {
      setError(messageFrom(pickError));
    }
  }

  async function chooseProductImage(source: 'photos' | 'files') {
    setError(null);
    try {
      const image = await pickAdminImage(source);
      if (image) {
        setFormImageFile(image);
        setFormImageUrl('');
      }
    } catch (pickError) {
      setError(messageFrom(pickError));
    }
  }

  async function saveStockAdjustment() {
    if (!stockProduct) {
      return;
    }

    const quantity = Number(stockQuantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Enter a whole number greater than zero.');
      return;
    }
    if (!stockReason.trim()) {
      setError('Add a reason for this stock adjustment.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await adjustAdminProductStock(
        stockProduct.id,
        quantity * stockDirection,
        stockReason.trim(),
      );
      setStockProduct(null);
      await Promise.all([
        loadProducts(productSearch, productCategoryId),
        loadDashboard(),
      ]);
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }

  }

  async function saveCategory() {
    const trimmedName = categoryName.trim();
    if (!trimmedName) {
      setError('Enter a category name.');
      return;
    }

    setIsCreatingCategory(true);
    setError(null);
    setSuccessMessage(null);
    try {
      let imageUrl = categoryImageUrl || undefined;
      if (categoryImageFile) {
        imageUrl = await uploadAdminImage(categoryImageFile);
        setCategoryImageUrl(imageUrl);
        setCategoryImageFile(null);
      }
      const createdCategory = await createAdminCategory({
        name: trimmedName,
        ...(imageUrl ? { image_url: imageUrl } : {}),
      });
      setCategories(await fetchAdminCategories());
      setProductCategoryId(createdCategory.id);
      setCategoryName('');
      setCategoryImageUrl('');
      setCategoryImageFile(null);
      setIsCategoryModalVisible(false);
      setSuccessMessage(`${createdCategory.name} category added.`);
    } catch (createError) {
      setError(messageFrom(createError));
    } finally {
      setIsCreatingCategory(false);
    }
  }

  function openProductEditor(product?: AdminProduct) {
    setError(null);
    setSuccessMessage(null);
    setEditingProduct(product ?? null);
    setFormCategoryId(product?.category_id ?? categories[0]?.id ?? null);
    setFormProductName(product?.name ?? '');
    setFormProductDescription(product?.description ?? '');
    setFormBasePrice(product ? String(product.price) : '');
    setFormCostPrice(
      product?.cost_price === null || product?.cost_price === undefined
        ? ''
        : String(product.cost_price),
    );
    setFormStockQty(String(product?.stock_qty ?? 0));
    setFormLowStockThreshold(String(product?.low_stock_threshold ?? 5));
    setFormImageUrl(product?.image_url ?? '');
    setFormImageFile(null);
    setFormIsActive(product?.is_active ?? true);
    setIsCategoryPickerOpen(false);
    setIsProductModalVisible(true);
  }

  async function saveProduct() {
    const name = formProductName.trim();
    const basePrice = Number(formBasePrice);
    const costPrice = formCostPrice.trim() ? Number(formCostPrice) : null;
    const stockQty = Number(formStockQty);
    const lowStockThreshold = Number(formLowStockThreshold);

    if (!name) {
      setError('Enter a product name.');
      return;
    }
    if (formCategoryId === null) {
      setError('Select a category for this product.');
      return;
    }
    if (!formBasePrice.trim() || !Number.isFinite(basePrice) || basePrice < 0.01) {
      setError('Enter a base price greater than zero.');
      return;
    }
    if (costPrice !== null && (!Number.isFinite(costPrice) || costPrice < 0)) {
      setError('Enter a valid cost price or leave it blank.');
      return;
    }
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      setError('Stock quantity must be a whole number of zero or more.');
      return;
    }
    if (!Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      setError('Low-stock threshold must be a whole number of zero or more.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      let imageUrl = formImageUrl.trim() || null;
      if (formImageFile) {
        imageUrl = await uploadAdminImage(formImageFile);
        setFormImageUrl(imageUrl);
        setFormImageFile(null);
      }

      const input: AdminProductInput = {
        category_id: formCategoryId,
        name,
        description: formProductDescription.trim() || null,
        base_price: basePrice,
        cost_price: costPrice,
        stock_qty: stockQty,
        low_stock_threshold: lowStockThreshold,
        image_url: imageUrl,
        is_active: formIsActive,
      };

      const savedProduct = editingProduct
        ? await updateAdminProduct(editingProduct.id, input)
        : await createAdminProduct(input);
      setIsProductModalVisible(false);
      setEditingProduct(null);
      setIsCategoryPickerOpen(false);
      setProductCategoryId(savedProduct.category_id);
      setSuccessMessage(editingProduct ? 'Product updated.' : 'Product added.');
      await Promise.all([
        loadProducts(productSearch, savedProduct.category_id),
        loadDashboard(),
      ]);
    } catch (saveError) {
      setError(messageFrom(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  const connectionLabel = error ? 'SYNC ISSUE' : dashboard ? 'LIVE' : 'CONNECTING';
  const contentWidth = Math.min(maxContentWidth - sidePadding * 2, 852);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { maxWidth: maxContentWidth }]}>
        <View style={styles.headerMainRow}>
          <View style={styles.brandBlock}>
            <Image
              accessibilityLabel="GrabIt logo"
              resizeMode="contain"
              source={require('../../assets/images/grabit-logo.png')}
              style={styles.brandImage}
            />
            <View>
              <Text style={styles.brandName}>GrabIt</Text>
              <Text style={styles.brandSubtitle}>Admin workspace</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${mode === 'light' ? 'dark' : 'light'} theme`}
              onPress={toggleTheme}
              style={({ pressed }) => [styles.headerIconButton, pressed && styles.pressed]}>
              <Icon
                ios={mode === 'light' ? 'moon.fill' : 'sun.max.fill'}
                android={mode === 'light' ? 'dark_mode' : 'light_mode'}
                color={palette.ink}
                size={18}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh dashboard"
              disabled={isRefreshing}
              onPress={() => void refreshAll()}
              style={({ pressed }) => [styles.headerIconButton, pressed && styles.pressed]}>
              {isRefreshing ? (
                <ActivityIndicator color={palette.orange} size="small" />
              ) : (
                <Icon ios="arrow.clockwise" android="refresh" color={palette.ink} size={18} />
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              disabled={isSigningOut}
              onPress={onSignOut}
              style={({ pressed }) => [styles.headerIconButton, pressed && styles.pressed]}>
              {isSigningOut ? (
                <ActivityIndicator color={palette.orange} size="small" />
              ) : (
                <Icon
                  ios="rectangle.portrait.and.arrow.right"
                  android="logout"
                  color={palette.ink}
                  size={18}
                />
              )}
            </Pressable>
          </View>
        </View>
        <View style={styles.headerMetaRow}>
          <View style={styles.identity}>
            <Text numberOfLines={1} style={styles.adminName}>{user.name}</Text>
            <Text numberOfLines={1} style={styles.adminEmail}>{user.email}</Text>
          </View>
          <View style={styles.badgeGroup}>
            <View style={styles.adminBadge}>
              <Text style={styles.adminBadgeText}>ADMIN</Text>
            </View>
            <View style={[styles.connectionBadge, error && styles.connectionBadgeError]}>
              <View style={[styles.connectionDot, error && styles.connectionDotError]} />
              <Text style={[styles.connectionText, error && styles.connectionTextError]}>
                {connectionLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={[styles.contentFrame, { maxWidth: maxContentWidth }]}>
        <SectionTabs selected={section} onChange={setSection} />
        {signOutError && (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{signOutError}</Text>
          </View>
        )}
        {themeError && (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{themeError}</Text>
          </View>
        )}
        {error && !isProductModalVisible && (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => void refreshAll()}>
              <Text style={styles.errorAction}>Retry</Text>
            </Pressable>
          </View>
        )}
        {successMessage && (
          <View accessibilityRole="alert" style={styles.successBanner}>
            <Text style={styles.successText}>{successMessage}</Text>
          </View>
        )}

        <ScrollView
          contentContainerStyle={[styles.scrollContent, { width: contentWidth }]}
          keyboardShouldPersistTaps="handled"
          style={styles.mainScroll}
          refreshControl={
            <RefreshControl
              colors={[palette.orange]}
              onRefresh={() => void refreshAll()}
              refreshing={isRefreshing}
              tintColor={palette.orange}
            />
          }
          showsVerticalScrollIndicator={false}>
          {isInitialLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator color={palette.orange} size="large" />
              <Text style={styles.loadingText}>Loading your store…</Text>
            </View>
          ) : section === 'overview' ? (
            <OverviewSection
              cardWidth={cardWidth}
              dashboard={dashboard}
              isLoading={!dashboard}
              onOpenOrders={() => {
                setOrderFilter('pending');
                setSection('orders');
              }}
              onOpenProducts={() => setSection('products')}
              orders={orders.slice(0, 3)}
            />
          ) : section === 'orders' ? (
            <OrdersSection
              filter={orderFilter}
              loading={ordersLoading}
              onFilterChange={setOrderFilter}
              onManage={openOrder}
              orders={orders}
            />
          ) : (
            <ProductsSection
              categories={categories}
              onAddCategory={() => {
                setError(null);
                setSuccessMessage(null);
                setCategoryName('');
                setCategoryImageUrl('');
                setCategoryImageFile(null);
                setIsCategoryModalVisible(true);
              }}
              onAddProduct={() => openProductEditor()}
              loading={productsLoading}
              onAdjust={openStockAdjustment}
              onCategoryChange={setProductCategoryId}
              onEdit={openProductEditor}
              onSearch={setProductSearch}
              products={products}
              selectedCategoryId={productCategoryId}
              search={productSearch}
            />
          )}
          {lastUpdated && !isInitialLoading && (
            <Text style={styles.updatedText}>
              Updated {lastUpdated.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
            </Text>
          )}
        </ScrollView>
      </View>

      <Modal
        animationType="slide"
        onRequestClose={() => setActiveOrder(null)}
        transparent
        visible={activeOrder !== null}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close order editor"
            onPress={() => setActiveOrder(null)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>ORDER MANAGEMENT</Text>
                <Text style={styles.sheetTitle}>{activeOrder?.order_number}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => setActiveOrder(null)}>
                <Icon ios="xmark" android="close" color={palette.muted} size={21} />
              </Pressable>
            </View>
            <Text style={styles.formLabel}>Order status</Text>
            <View style={styles.choiceGrid}>
              {editableStatuses.map((status) => (
                <ChoicePill
                  key={status.value}
                  label={status.label}
                  onPress={() => setOrderStatusDraft(status.value)}
                  selected={
                    status.value === 'processing'
                      ? ['confirmed', 'processing', 'ready_for_pickup'].includes(orderStatusDraft)
                      : orderStatusDraft === status.value
                  }
                />
              ))}
            </View>
            <Text style={styles.formLabel}>Assign rider</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.riderChoices}>
                <ChoicePill
                  label="Unassigned"
                  onPress={() => setRiderDraft(null)}
                  selected={riderDraft === null}
                />
                {riders.map((rider) => (
                  <ChoicePill
                    key={rider.id}
                    label={rider.name}
                    onPress={() => setRiderDraft(rider.id)}
                    selected={riderDraft === rider.id}
                  />
                ))}
              </View>
            </ScrollView>
            {riders.length === 0 && (
              <Text style={styles.helperText}>No rider accounts are available to assign.</Text>
            )}
            <ActionButton
              disabled={isSaving}
              label={isSaving ? 'Saving…' : 'Save order changes'}
              loading={isSaving}
              onPress={() => void saveOrderChanges()}
            />
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => {
          setIsProductModalVisible(false);
          setIsCategoryPickerOpen(false);
        }}
        transparent
        visible={isProductModalVisible}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close product form"
            onPress={() => {
              setIsProductModalVisible(false);
              setIsCategoryPickerOpen(false);
            }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <ScrollView
              contentContainerStyle={styles.productFormContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetEyebrow}>PRODUCT CATALOG</Text>
                  <Text style={styles.sheetTitle}>
                    {editingProduct ? 'Edit product' : 'Add product'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close product form"
                  onPress={() => {
                    setIsProductModalVisible(false);
                    setIsCategoryPickerOpen(false);
                  }}>
                  <Icon ios="xmark" android="close" color={palette.muted} size={21} />
                </Pressable>
              </View>

              <Text style={styles.formLabel}>Category</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isCategoryPickerOpen }}
                onPress={() => setIsCategoryPickerOpen((open) => !open)}
                style={[
                  styles.categorySelect,
                  isCategoryPickerOpen && styles.categorySelectOpen,
                ]}>
                <Text style={styles.categorySelectText}>
                  {categories.find((category) => category.id === formCategoryId)?.name ??
                    'Select a category'}
                </Text>
                <Icon
                  ios={isCategoryPickerOpen ? 'chevron.up' : 'chevron.down'}
                  android={isCategoryPickerOpen ? 'arrow_drop_up' : 'arrow_drop_down'}
                  color={palette.muted}
                  size={18}
                />
              </Pressable>
              {isCategoryPickerOpen && (
                <View style={styles.categoryDropdown}>
                  {categories.length ? (
                    <ScrollView
                      nestedScrollEnabled
                      style={styles.categoryOptionsScroll}
                      showsVerticalScrollIndicator={false}>
                      {categories.map((category) => {
                        const selected = category.id === formCategoryId;
                        return (
                          <Pressable
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            key={category.id}
                            onPress={() => {
                              setFormCategoryId(category.id);
                              setIsCategoryPickerOpen(false);
                            }}
                            style={[
                              styles.categoryOption,
                              selected && styles.categoryOptionSelected,
                            ]}>
                            <Text
                              style={[
                                styles.categoryOptionText,
                                selected && styles.categoryOptionTextSelected,
                              ]}>
                              {category.name}
                            </Text>
                            {selected && (
                              <Icon
                                ios="checkmark"
                                android="check"
                                color={palette.orange}
                                size={16}
                              />
                            )}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : (
                    <Text style={styles.helperText}>
                      Add a category before creating a product.
                    </Text>
                  )}
                </View>
              )}

              <Text style={styles.formLabel}>Product name</Text>
              <TextInput
                accessibilityLabel="Product name"
                autoCapitalize="words"
                onChangeText={setFormProductName}
                placeholder="e.g. Fresh mangoes"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={formProductName}
              />
              <Text style={styles.formLabel}>Description</Text>
              <TextInput
                accessibilityLabel="Product description"
                multiline
                onChangeText={setFormProductDescription}
                placeholder="Add product details"
                placeholderTextColor={palette.muted}
                style={[styles.textInput, styles.descriptionInput]}
                value={formProductDescription}
              />
              <Text style={styles.formLabel}>Base price (₱)</Text>
              <TextInput
                accessibilityLabel="Base price"
                keyboardType="decimal-pad"
                onChangeText={setFormBasePrice}
                placeholder="0.00"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={formBasePrice}
              />
              <Text style={styles.formLabel}>Cost price (₱, optional)</Text>
              <TextInput
                accessibilityLabel="Cost price"
                keyboardType="decimal-pad"
                onChangeText={setFormCostPrice}
                placeholder="0.00"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={formCostPrice}
              />
              <Text style={styles.formLabel}>Stock quantity</Text>
              <TextInput
                accessibilityLabel="Stock quantity"
                keyboardType="number-pad"
                onChangeText={setFormStockQty}
                placeholder="0"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={formStockQty}
              />
              <Text style={styles.formLabel}>Low-stock threshold</Text>
              <TextInput
                accessibilityLabel="Low-stock threshold"
                keyboardType="number-pad"
                onChangeText={setFormLowStockThreshold}
                placeholder="5"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={formLowStockThreshold}
              />
              <ImagePickerField
                label="Product image (optional)"
                imageUri={formImageFile?.uri ?? (formImageUrl || null)}
                imageName={formImageFile?.name ?? (formImageUrl ? 'Current image' : null)}
                palette={palette}
                disabled={isSaving}
                onChoosePhotos={() => void chooseProductImage('photos')}
                onChooseFiles={() => void chooseProductImage('files')}
                onClear={() => {
                  setFormImageFile(null);
                  setFormImageUrl('');
                }}
              />
              <View style={styles.activeSettingRow}>
                <View style={styles.activeSettingCopy}>
                  <Text style={styles.activeSettingTitle}>Active product</Text>
                  <Text style={styles.activeSettingDescription}>
                    {formIsActive ? 'Visible in the customer catalog' : 'Hidden from the catalog'}
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Product active"
                  ios_backgroundColor={palette.border}
                  onValueChange={setFormIsActive}
                  thumbColor={palette.surface}
                  trackColor={{ false: palette.border, true: palette.orange }}
                  value={formIsActive}
                />
              </View>
              {error && (
                <View accessibilityRole="alert" style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
              <ActionButton
                disabled={isSaving || categories.length === 0}
                label={
                  categories.length === 0
                    ? 'Add a category first'
                    : isSaving
                      ? 'Saving product…'
                      : editingProduct
                        ? 'Save product changes'
                        : 'Add product'
                }
                loading={isSaving}
                onPress={() => void saveProduct()}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => setStockProduct(null)}
        transparent
        visible={stockProduct !== null}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close stock adjustment"
            onPress={() => setStockProduct(null)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>INVENTORY ADJUSTMENT</Text>
                <Text numberOfLines={1} style={styles.sheetTitle}>{stockProduct?.name}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => setStockProduct(null)}>
                <Icon ios="xmark" android="close" color={palette.muted} size={21} />
              </Pressable>
            </View>
            <View style={styles.stockCurrent}>
              <Text style={styles.stockCurrentLabel}>Current stock</Text>
              <Text style={styles.stockCurrentValue}>{stockProduct?.stock_qty ?? 0} units</Text>
            </View>
            <Text style={styles.formLabel}>Adjustment</Text>
            <View style={styles.adjustmentRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Decrease stock"
                onPress={() => setStockDirection(-1)}
                style={[styles.adjustmentSign, stockDirection === -1 && styles.adjustmentSignActive]}>
                <Text style={[styles.adjustmentSignText, stockDirection === -1 && styles.adjustmentSignTextActive]}>
                  −
                </Text>
              </Pressable>
              <TextInput
                accessibilityLabel="Adjustment quantity"
                keyboardType="number-pad"
                onChangeText={setStockQuantity}
                selectTextOnFocus
                style={styles.quantityInput}
                value={stockQuantity}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Increase stock"
                onPress={() => setStockDirection(1)}
                style={[styles.adjustmentSign, stockDirection === 1 && styles.adjustmentSignActive]}>
                <Text style={[styles.adjustmentSignText, stockDirection === 1 && styles.adjustmentSignTextActive]}>
                  +
                </Text>
              </Pressable>
            </View>
            <Text style={styles.formLabel}>Reason</Text>
            <TextInput
              accessibilityLabel="Stock adjustment reason"
              onChangeText={setStockReason}
              placeholder="e.g. Received new shipment"
              placeholderTextColor={palette.muted}
              style={[styles.textInput, styles.reasonInput]}
              value={stockReason}
            />
            <ActionButton
              disabled={isSaving}
              label={isSaving ? 'Saving…' : 'Save stock adjustment'}
              loading={isSaving}
              onPress={() => void saveStockAdjustment()}
            />
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => setIsCategoryModalVisible(false)}
        transparent
        visible={isCategoryModalVisible}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close category form"
            onPress={() => setIsCategoryModalVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <ScrollView
              contentContainerStyle={styles.categoryFormContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={styles.sheetEyebrow}>PRODUCT CATALOG</Text>
                  <Text style={styles.sheetTitle}>Add category</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setIsCategoryModalVisible(false)}>
                  <Icon ios="xmark" android="close" color={palette.muted} size={21} />
                </Pressable>
              </View>
              <Text style={styles.formLabel}>Category name</Text>
              <TextInput
                accessibilityLabel="Category name"
                autoCapitalize="words"
                onChangeText={setCategoryName}
                placeholder="e.g. Fresh Produce"
                placeholderTextColor={palette.muted}
                style={styles.textInput}
                value={categoryName}
              />
              <ImagePickerField
                label="Category image (optional)"
                imageUri={categoryImageFile?.uri ?? (categoryImageUrl || null)}
                imageName={categoryImageFile?.name ?? (categoryImageUrl ? 'Uploaded image' : null)}
                palette={palette}
                disabled={isCreatingCategory}
                onChoosePhotos={() => void chooseCategoryImage('photos')}
                onChooseFiles={() => void chooseCategoryImage('files')}
                onClear={() => {
                  setCategoryImageFile(null);
                  setCategoryImageUrl('');
                }}
              />
              {error && (
                <View accessibilityRole="alert" style={styles.errorBanner}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}
              <ActionButton
                disabled={isCreatingCategory}
                label={isCreatingCategory ? 'Adding category…' : 'Add category'}
                loading={isCreatingCategory}
                onPress={() => void saveCategory()}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function OverviewSection({
  cardWidth,
  dashboard,
  isLoading,
  onOpenOrders,
  onOpenProducts,
  orders,
}: {
  cardWidth: number;
  dashboard: AdminDashboardData | null;
  isLoading: boolean;
  onOpenOrders: () => void;
  onOpenProducts: () => void;
  orders: AdminOrder[];
}) {
  const { palette, styles } = useAdminTheme();
  const metrics = dashboard?.metrics;

  return (
    <View style={styles.sectionContent}>
      <View style={styles.sectionHeading}>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>Store overview</Text>
          <Text style={styles.headingSubtitle}>A clear view of today’s operations.</Text>
        </View>
      </View>
      <View style={styles.metricsGrid}>
        <MetricCard
          detail="Delivered orders, less discounts"
          icon={{ ios: 'banknote.fill', android: 'payments' }}
          label="Net revenue"
          tone="orange"
          value={isLoading ? '—' : formatCurrency(metrics?.net_revenue ?? 0)}
          wide={cardWidth}
        />
        <MetricCard
          detail="All-time order count"
          icon={{ ios: 'shippingbox.fill', android: 'inventory_2' }}
          label="Total orders"
          tone="blue"
          value={isLoading ? '—' : String(metrics?.total_orders ?? 0)}
          wide={cardWidth}
        />
        <MetricCard
          detail={
            metrics?.net_profit === null && (metrics.cost_tracking_missing ?? 0) > 0
              ? 'Add product cost prices'
              : 'Revenue less tracked product costs'
          }
          icon={{ ios: 'chart.line.uptrend.xyaxis', android: 'trending_up' }}
          label="Net profit"
          tone="green"
          value={
            isLoading
              ? '—'
              : metrics?.net_profit === null
                ? 'Add costs'
                : formatCurrency(metrics?.net_profit ?? 0)
          }
          wide={cardWidth}
        />
        <MetricCard
          detail="At or below stock threshold"
          icon={{ ios: 'exclamationmark.triangle.fill', android: 'warning' }}
          label="Low-stock alerts"
          tone="red"
          value={isLoading ? '—' : String(metrics?.low_stock_alerts ?? 0)}
          wide={cardWidth}
        />
      </View>

      <View style={styles.pendingCard}>
        <View style={styles.pendingIcon}>
          <Icon ios="bell.badge.fill" android="notifications_active" color={palette.orange} size={19} />
        </View>
        <View style={styles.pendingCopy}>
          <Text style={styles.pendingTitle}>Pending orders</Text>
          <Text style={styles.pendingDescription}>
            {metrics?.pending_orders
              ? `${metrics.pending_orders} order${metrics.pending_orders === 1 ? '' : 's'} need attention`
              : 'You’re all caught up'}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpenOrders} style={styles.pendingAction}>
          <Text style={styles.pendingActionText}>Review</Text>
          <Icon ios="chevron.right" android="chevron_right" color={palette.orange} size={14} />
        </Pressable>
      </View>

      <View style={styles.sectionHeading}>
        <View style={styles.headingCopy}>
          <Text style={styles.blockTitle}>Urgent low stock</Text>
          <Text style={styles.headingSubtitle}>Replenish these items before they sell out.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpenProducts}>
          <Text style={styles.textLink}>View products</Text>
        </Pressable>
      </View>
      {dashboard?.low_stock_products.length ? (
        <View style={styles.card}>
          {dashboard.low_stock_products.map((product, index) => (
            <View key={product.id}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.lowStockRow}>
                <View style={styles.lowStockIcon}>
                  <Icon ios="shippingbox" android="inventory_2" color={palette.orange} size={17} />
                </View>
                <View style={styles.lowStockCopy}>
                  <Text numberOfLines={1} style={styles.lowStockName}>{product.name}</Text>
                  <Text style={styles.lowStockMeta}>
                    {product.category_name || 'Uncategorized'} · Reorder at {product.low_stock_threshold}
                  </Text>
                </View>
                <View style={styles.stockCountWarning}>
                  <Text style={styles.stockCountWarningText}>{product.stock_qty} left</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          description="Products at or below their reorder point will show up here."
          icon="checkmark.circle"
          title="Stock levels look good"
        />
      )}

      <View style={styles.sectionHeading}>
        <View style={styles.headingCopy}>
          <Text style={styles.blockTitle}>Recent orders</Text>
          <Text style={styles.headingSubtitle}>Latest activity from your customers.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onOpenOrders}>
          <Text style={styles.textLink}>See all</Text>
        </Pressable>
      </View>
      {orders.length ? (
        <View style={styles.card}>
          {orders.map((order, index) => (
            <View key={order.id}>
              {index > 0 && <View style={styles.divider} />}
              <View style={styles.recentOrderRow}>
                <View style={styles.recentOrderCopy}>
                  <Text style={styles.orderNumber}>{order.order_number}</Text>
                  <Text style={styles.orderSecondary}>
                    {order.customer?.name ?? 'Customer'} · {formatDate(order.created_at)}
                  </Text>
                </View>
                <View style={styles.recentOrderAside}>
                  <Text style={styles.recentOrderTotal}>{formatCurrency(order.total_amount)}</Text>
                  <OrderStatusBadge status={order.order_status} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <EmptyState
          description="New customer checkouts will appear here."
          icon="shippingbox"
          title="No orders yet"
        />
      )}
    </View>
  );
}

function OrdersSection({
  filter,
  loading,
  onFilterChange,
  onManage,
  orders,
}: {
  filter: AdminOrderFilter;
  loading: boolean;
  onFilterChange: (filter: AdminOrderFilter) => void;
  onManage: (order: AdminOrder) => void;
  orders: AdminOrder[];
}) {
  const { palette, styles } = useAdminTheme();
  return (
    <View style={styles.sectionContent}>
      <View style={styles.sectionHeading}>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>Orders</Text>
          <Text style={styles.headingSubtitle}>Track fulfillment and keep deliveries moving.</Text>
        </View>
        {loading && <ActivityIndicator color={palette.orange} size="small" />}
      </View>
      <ScrollView
        contentContainerStyle={styles.filterList}
        horizontal
        showsHorizontalScrollIndicator={false}>
        {orderFilters.map((item) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: filter === item.value }}
            key={item.value}
            onPress={() => onFilterChange(item.value)}
            style={[styles.filterChip, filter === item.value && styles.filterChipSelected]}>
            <Text style={[styles.filterChipText, filter === item.value && styles.filterChipTextSelected]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {orders.length ? (
        <View style={styles.orderList}>
          {orders.map((order) => (
            <View key={order.id} style={styles.card}>
              <View style={styles.orderCardTop}>
                <View style={styles.orderCardCopy}>
                  <Text style={styles.orderNumber}>{order.order_number}</Text>
                  <Text style={styles.orderSecondary}>{formatDate(order.created_at)}</Text>
                </View>
                <OrderStatusBadge status={order.order_status} />
              </View>
              <View style={styles.divider} />
              <Text style={styles.customerName}>{order.customer?.name ?? 'Customer'}</Text>
              {!!order.customer?.email && (
                <Text style={styles.orderSecondary}>{order.customer.email}</Text>
              )}
              <Text numberOfLines={2} style={styles.addressText}>{order.shipping_address}</Text>
              <View style={styles.orderMetaRow}>
                <Text style={styles.orderMetaLabel}>
                  {order.items.length} {order.items.length === 1 ? 'item' : 'items'} ·{' '}
                  {order.rider?.name ?? 'No rider assigned'}
                </Text>
                <Text style={styles.orderTotal}>{formatCurrency(order.total_amount)}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => onManage(order)}
                style={({ pressed }) => [styles.manageButton, pressed && styles.pressed]}>
                <Icon ios="slider.horizontal.3" android="tune" color={palette.orange} size={16} />
                <Text style={styles.manageButtonText}>Update status or rider</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : loading ? (
        <LoadingPanel label="Loading orders…" />
      ) : (
        <EmptyState
          description="Try another status filter or refresh to check for new orders."
          icon="shippingbox"
          title="No orders in this view"
        />
      )}
    </View>
  );
}

function ProductsSection({
  categories,
  loading,
  onAddCategory,
  onAddProduct,
  onAdjust,
  onCategoryChange,
  onEdit,
  onSearch,
  products,
  selectedCategoryId,
  search,
}: {
  categories: AdminCategory[];
  loading: boolean;
  onAddCategory: () => void;
  onAddProduct: () => void;
  onAdjust: (product: AdminProduct) => void;
  onCategoryChange: (categoryId: number | null) => void;
  onEdit: (product: AdminProduct) => void;
  onSearch: (search: string) => void;
  products: AdminProduct[];
  selectedCategoryId: number | null;
  search: string;
}) {
  const { palette, styles } = useAdminTheme();
  const lowStockCount = products.filter(
    (product) => product.stock_qty <= product.low_stock_threshold,
  ).length;

  return (
    <View style={styles.sectionContent}>
      <View style={styles.sectionHeading}>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>Products & stock</Text>
          <Text style={styles.headingSubtitle}>Search inventory and make quick adjustments.</Text>
        </View>
        {loading && <ActivityIndicator color={palette.orange} size="small" />}
      </View>
      <View style={styles.productActionRow}>
        <Pressable
          accessibilityRole="button"
          onPress={onAddCategory}
          style={({ pressed }) => [styles.addCategoryButton, pressed && styles.pressed]}>
          <Icon ios="plus" android="add" color={palette.orange} size={15} />
          <Text style={styles.addCategoryButtonText}>Add Category</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onAddProduct}
          style={({ pressed }) => [styles.addProductButton, pressed && styles.pressed]}>
          <Icon ios="plus" android="add" color={palette.white} size={15} />
          <Text style={styles.addProductButtonText}>Add Product</Text>
        </Pressable>
      </View>
      <View style={styles.searchBox}>
        <Icon ios="magnifyingglass" android="search" color={palette.muted} size={18} />
        <TextInput
          accessibilityLabel="Search products"
          autoCapitalize="none"
          onChangeText={onSearch}
          placeholder="Search products"
          placeholderTextColor={palette.muted}
          returnKeyType="search"
          style={styles.searchInput}
          value={search}
        />
        {!!search && (
          <Pressable accessibilityRole="button" onPress={() => onSearch('')}>
            <Icon ios="xmark.circle.fill" android="cancel" color={palette.muted} size={18} />
          </Pressable>
        )}
      </View>
      <ScrollView
        contentContainerStyle={styles.filterList}
        horizontal
        showsHorizontalScrollIndicator={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedCategoryId === null }}
          onPress={() => onCategoryChange(null)}
          style={[
            styles.filterChip,
            selectedCategoryId === null && styles.filterChipSelected,
          ]}>
          <Text
            style={[
              styles.filterChipText,
              selectedCategoryId === null && styles.filterChipTextSelected,
            ]}>
            All categories
          </Text>
        </Pressable>
        {categories.map((category) => {
          const selected = category.id === selectedCategoryId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={category.id}
              onPress={() => onCategoryChange(category.id)}
              style={[styles.filterChip, selected && styles.filterChipSelected]}>
              <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                {category.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={styles.inventorySummary}>
        <Text style={styles.inventorySummaryText}>
          {products.length} {products.length === 1 ? 'product' : 'products'}
        </Text>
        <View style={styles.inventorySummaryDot} />
        <Text style={lowStockCount > 0 ? styles.inventoryWarningText : styles.inventorySummaryText}>
          {lowStockCount} low stock
        </Text>
      </View>
      {products.length ? (
        <View style={styles.card}>
          {products.map((product, index) => {
            const isLow = product.stock_qty <= product.low_stock_threshold;

            return (
              <View key={product.id}>
                {index > 0 && <View style={styles.divider} />}
                <View style={styles.productRow}>
                  <View style={styles.productSymbol}>
                    <Icon ios="shippingbox.fill" android="inventory_2" color={palette.orange} size={19} />
                  </View>
                  <View style={styles.productInfo}>
                    <View style={styles.productNameRow}>
                      <Text numberOfLines={1} style={styles.productName}>{product.name}</Text>
                      {!product.is_active && (
                        <Text style={styles.inactiveLabel}>Inactive</Text>
                      )}
                    </View>
                    <Text style={styles.productCategory}>
                      {product.category_name || 'Uncategorized'} · {formatCurrency(product.price)}
                    </Text>
                    <View style={styles.productStockRow}>
                      <Text style={[styles.stockText, isLow && styles.stockTextLow]}>
                        {product.stock_qty} in stock
                      </Text>
                      <Text style={styles.thresholdText}>· Reorder at {product.low_stock_threshold}</Text>
                    </View>
                  </View>
                  <View style={styles.productActionButtons}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${product.name}`}
                      onPress={() => onEdit(product)}
                      style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}>
                      <Text style={styles.editButtonText}>Edit</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Adjust stock for ${product.name}`}
                      onPress={() => onAdjust(product)}
                      style={({ pressed }) => [styles.adjustButton, pressed && styles.pressed]}>
                      <Text style={styles.adjustButtonText}>Adjust</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : loading ? (
        <LoadingPanel label="Loading inventory…" />
      ) : (
        <EmptyState
          description={search ? 'Try another product name.' : 'Products will appear here once they are added to the catalog.'}
          icon="shippingbox"
          title={search ? 'No matching products' : 'No products found'}
        />
      )}
    </View>
  );
}

function ChoicePill({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { styles } = useAdminTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choicePill, selected && styles.choicePillSelected]}>
      <Text style={[styles.choicePillText, selected && styles.choicePillTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function ActionButton({
  disabled,
  label,
  loading,
  onPress,
}: {
  disabled: boolean;
  label: string;
  loading: boolean;
  onPress: () => void;
}) {
  const { palette, styles } = useAdminTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && styles.pressed,
        disabled && styles.buttonDisabled,
      ]}>
      {loading && <ActivityIndicator color={palette.white} size="small" />}
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function EmptyState({
  description,
  icon,
  title,
}: {
  description: string;
  icon: SFSymbol;
  title: string;
}) {
  const { palette, styles } = useAdminTheme();
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Icon ios={icon} android="inventory_2" color={palette.orange} size={21} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </View>
  );
}

function LoadingPanel({ label }: { label: string }) {
  const { palette, styles } = useAdminTheme();
  return (
    <View style={styles.loadingPanel}>
      <ActivityIndicator color={palette.orange} />
      <Text style={styles.loadingText}>{label}</Text>
    </View>
  );
}

function createStyles(palette: AdminPalette) {
  return StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: 'center',
  },
  header: {
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 15,
    gap: 14,
  },
  headerMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandImage: {
    width: 40,
    height: 40,
  },
  brandName: {
    color: palette.ink,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  brandSubtitle: {
    color: palette.muted,
    fontSize: 11,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  adminName: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  adminEmail: {
    color: palette.muted,
    fontSize: 11,
    marginTop: 2,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  adminBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: palette.softOrange,
  },
  adminBadgeText: {
    color: palette.orange,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: palette.successBg,
  },
  connectionBadgeError: {
    backgroundColor: palette.dangerBg,
  },
  connectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: palette.green,
  },
  connectionDotError: {
    backgroundColor: palette.red,
  },
  connectionText: {
    color: palette.green,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  connectionTextError: {
    color: palette.red,
  },
  contentFrame: {
    width: '100%',
    flex: 1,
    paddingHorizontal: 18,
  },
  sectionTabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    backgroundColor: palette.surfaceAlt,
    borderRadius: 15,
    marginBottom: 13,
  },
  sectionTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTabSelected: {
    backgroundColor: palette.surface,
    shadowColor: palette.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 1,
  },
  sectionTabText: {
    color: palette.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTabTextSelected: {
    color: palette.ink,
    fontWeight: '800',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.errorBorder,
    borderRadius: 13,
    backgroundColor: palette.errorBg,
  },
  errorText: {
    flex: 1,
    color: palette.errorText,
    fontSize: 12,
    lineHeight: 17,
  },
  errorAction: {
    color: palette.errorText,
    fontSize: 12,
    fontWeight: '800',
  },
  successBanner: {
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: palette.successBg,
    borderRadius: 13,
    backgroundColor: palette.successBg,
  },
  successText: {
    color: palette.successText,
    fontSize: 12,
    lineHeight: 17,
  },
  scrollContent: {
    alignSelf: 'center',
    paddingTop: 8,
    paddingBottom: 30,
    gap: 8,
  },
  mainScroll: {
    flex: 1,
  },
  sectionContent: {
    gap: 16,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  productActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
  },
  addCategoryButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 10,
    backgroundColor: palette.surface,
  },
  addCategoryButtonText: {
    color: palette.ink,
    fontSize: 10,
    fontWeight: '800',
  },
  addProductButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 9,
    borderRadius: 10,
    backgroundColor: palette.orange,
  },
  addProductButtonText: {
    color: palette.white,
    fontSize: 10,
    fontWeight: '800',
  },
  headingCopy: {
    flex: 1,
    gap: 4,
  },
  headingTitle: {
    color: palette.ink,
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  headingSubtitle: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  blockTitle: {
    color: palette.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    minHeight: 142,
    padding: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    justifyContent: 'space-between',
  },
  metricIcon: {
    width: 33,
    height: 33,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIcon_orange: { backgroundColor: palette.metricOrangeBg },
  metricIcon_green: { backgroundColor: palette.metricGreenBg },
  metricIcon_blue: { backgroundColor: palette.metricBlueBg },
  metricIcon_red: { backgroundColor: palette.metricRedBg },
  metricLabel: {
    marginTop: 11,
    color: palette.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  metricValue: {
    marginTop: 2,
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  metricDetail: {
    marginTop: 3,
    color: palette.mutedSecondary,
    fontSize: 9,
  },
  pendingCard: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: palette.pendingBg,
    borderWidth: 1,
    borderColor: palette.pendingBorder,
    borderRadius: 16,
  },
  pendingIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.pendingIconBg,
  },
  pendingCopy: {
    flex: 1,
    minWidth: 0,
  },
  pendingTitle: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  pendingDescription: {
    color: palette.muted,
    fontSize: 11,
    marginTop: 3,
  },
  pendingAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 5,
  },
  pendingActionText: {
    color: palette.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  textLink: {
    color: palette.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  card: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 17,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: palette.border,
  },
  lowStockRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  lowStockIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.softOrange,
  },
  lowStockCopy: {
    flex: 1,
    minWidth: 0,
  },
  lowStockName: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  lowStockMeta: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 4,
  },
  stockCountWarning: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 99,
    backgroundColor: palette.dangerBg,
  },
  stockCountWarningText: {
    color: palette.dangerText,
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  recentOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 13,
  },
  recentOrderCopy: {
    flex: 1,
    minWidth: 0,
  },
  recentOrderAside: {
    alignItems: 'flex-end',
    gap: 5,
  },
  recentOrderTotal: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  orderNumber: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  orderSecondary: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 3,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 99,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 25,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 17,
  },
  emptyIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.softOrange,
    marginBottom: 10,
  },
  emptyTitle: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  emptyDescription: {
    maxWidth: 260,
    marginTop: 5,
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  updatedText: {
    alignSelf: 'center',
    paddingTop: 5,
    color: palette.mutedSecondary,
    fontSize: 10,
  },
  loadingState: {
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingPanel: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: palette.muted,
    fontSize: 12,
  },
  filterList: {
    gap: 8,
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 99,
    backgroundColor: palette.surface,
  },
  filterChipSelected: {
    borderColor: palette.selectedChipBg,
    backgroundColor: palette.selectedChipBg,
  },
  filterChipText: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  filterChipTextSelected: {
    color: palette.selectedChipText,
  },
  orderList: {
    gap: 11,
  },
  orderCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    paddingVertical: 11,
  },
  orderCardCopy: {
    flex: 1,
  },
  customerName: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 3,
  },
  addressText: {
    color: palette.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  orderMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 14,
  },
  orderMetaLabel: {
    flex: 1,
    color: palette.muted,
    fontSize: 10,
  },
  orderTotal: {
    color: palette.ink,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  manageButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 12,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    borderRadius: 11,
    backgroundColor: palette.accentSoft,
  },
  manageButtonText: {
    color: palette.orange,
    fontSize: 11,
    fontWeight: '800',
  },
  searchBox: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 13,
    backgroundColor: palette.surface,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    color: palette.ink,
    fontSize: 13,
  },
  inventorySummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  inventorySummaryText: {
    color: palette.muted,
    fontSize: 11,
  },
  inventorySummaryDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: palette.subtle,
  },
  inventoryWarningText: {
    color: palette.red,
    fontSize: 11,
    fontWeight: '700',
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  productSymbol: {
    width: 39,
    height: 39,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.softOrange,
  },
  productInfo: {
    flex: 1,
    minWidth: 0,
  },
  productActionButtons: {
    alignItems: 'stretch',
    gap: 6,
  },
  productNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  productName: {
    flexShrink: 1,
    color: palette.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  inactiveLabel: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: '700',
  },
  productCategory: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 4,
  },
  productStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 5,
  },
  stockText: {
    color: palette.green,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  stockTextLow: {
    color: palette.red,
  },
  thresholdText: {
    color: palette.muted,
    fontSize: 9,
    marginLeft: 4,
  },
  adjustButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: palette.softOrange,
  },
  adjustButtonText: {
    color: palette.orange,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
  },
  editButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 9,
    backgroundColor: palette.surface,
  },
  editButtonText: {
    color: palette.ink,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(25, 22, 18, 0.42)',
  },
  sheet: {
    maxHeight: '90%',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: palette.surface,
  },
  categoryFormContent: {
    paddingBottom: 8,
  },
  productFormContent: {
    paddingBottom: 8,
  },
  categorySelect: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    backgroundColor: palette.surface,
  },
  categorySelectOpen: {
    borderColor: palette.orange,
  },
  categorySelectText: {
    flex: 1,
    color: palette.ink,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryDropdown: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    backgroundColor: palette.surface,
    overflow: 'hidden',
  },
  categoryOptionsScroll: {
    maxHeight: 170,
  },
  categoryOption: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  categoryOptionSelected: {
    backgroundColor: palette.softOrange,
  },
  categoryOptionText: {
    color: palette.ink,
    fontSize: 12,
  },
  categoryOptionTextSelected: {
    color: palette.orange,
    fontWeight: '700',
  },
  descriptionInput: {
    minHeight: 78,
    paddingTop: 11,
    textAlignVertical: 'top',
  },
  activeSettingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 13,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  activeSettingCopy: {
    flex: 1,
  },
  activeSettingTitle: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  activeSettingDescription: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 3,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.handle,
    marginBottom: 17,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  sheetEyebrow: {
    color: palette.orange,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  sheetTitle: {
    maxWidth: 300,
    color: palette.ink,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  formLabel: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 7,
    marginBottom: 9,
  },
  choiceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 13,
  },
  riderChoices: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 12,
  },
  choicePill: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 99,
    backgroundColor: palette.surface,
  },
  choicePillSelected: {
    borderColor: palette.orange,
    backgroundColor: palette.softOrange,
  },
  choicePillText: {
    color: palette.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  choicePillTextSelected: {
    color: palette.orange,
  },
  helperText: {
    color: palette.muted,
    fontSize: 10,
    marginTop: 9,
  },
  primaryButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    borderRadius: 13,
    backgroundColor: palette.orange,
  },
  primaryButtonText: {
    color: palette.white,
    fontSize: 13,
    fontWeight: '800',
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  stockCurrent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 13,
    borderRadius: 13,
    backgroundColor: palette.background,
    marginBottom: 9,
  },
  stockCurrentLabel: {
    color: palette.muted,
    fontSize: 11,
  },
  stockCurrentValue: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  adjustmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  adjustmentSign: {
    width: 46,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    backgroundColor: palette.surface,
  },
  adjustmentSignActive: {
    borderColor: palette.orange,
    backgroundColor: palette.softOrange,
  },
  adjustmentSignText: {
    color: palette.muted,
    fontSize: 23,
    lineHeight: 25,
  },
  adjustmentSignTextActive: {
    color: palette.orange,
    fontWeight: '700',
  },
  quantityInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    color: palette.ink,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  textInput: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    backgroundColor: palette.surface,
    color: palette.ink,
    fontSize: 12,
  },
  reasonInput: {
    marginBottom: 4,
  },
  pressed: {
    opacity: 0.78,
  },
  });
}
