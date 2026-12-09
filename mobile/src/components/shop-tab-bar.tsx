import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export type ShopTab = 'home' | 'cart' | 'orders' | 'profile';

type ShopTabBarProps = {
  activeTab: ShopTab;
  cartCount: number;
  onChangeTab: (tab: ShopTab) => void;
};

const tabs = [
  { id: 'home', label: 'Home', iosIcon: 'house.fill', androidIcon: 'home', webIcon: 'home' },
  {
    id: 'cart',
    label: 'Cart',
    iosIcon: 'cart.fill',
    androidIcon: 'shopping_cart',
    webIcon: 'shopping_cart',
  },
  {
    id: 'orders',
    label: 'Orders',
    iosIcon: 'shippingbox.fill',
    androidIcon: 'inventory_2',
    webIcon: 'inventory_2',
  },
  {
    id: 'profile',
    label: 'Profile',
    iosIcon: 'person.crop.circle.fill',
    androidIcon: 'person',
    webIcon: 'person',
  },
] as const;

export function ShopTabBar({ activeTab, cartCount, onChangeTab }: ShopTabBarProps) {
  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={
              tab.id === 'cart' && cartCount > 0
                ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`
                : tab.label
            }
            key={tab.id}
            onPress={() => onChangeTab(tab.id)}
            style={({ pressed }) => [
              styles.tab,
              pressed && styles.pressed,
            ]}>
            <View style={styles.iconWrap}>
              <SymbolView
                name={{ ios: tab.iosIcon, android: tab.androidIcon, web: tab.webIcon }}
                size={21}
                tintColor={isActive ? '#FF6B00' : '#9A9189'}
              />
              {tab.id === 'cart' && cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, isActive && styles.activeLabel]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '96%',
    maxWidth: 560,
    minHeight: 66,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
    paddingTop: 7,
    paddingBottom: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE6E0',
    borderRadius: 22,
    marginBottom: 8,
    shadowColor: '#302820',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
  tab: {
    minWidth: 64,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.72,
  },
  iconWrap: {
    position: 'relative',
    width: 25,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: '#918980',
    fontSize: 10,
    fontWeight: '600',
  },
  activeLabel: {
    color: '#FF6B00',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 17,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderRadius: 9,
    backgroundColor: '#FF6B00',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
