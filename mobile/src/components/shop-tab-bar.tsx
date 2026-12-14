import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { impactLight, SpringPressable } from '@/components/animated-ui';
import { useAppTheme } from '@/theme/app-theme';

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
  const { palette } = useAppTheme();
  const [barWidth, setBarWidth] = useState(0);
  const activeIndex = tabs.findIndex((tab) => tab.id === activeTab);
  const indicatorX = useSharedValue(0);
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));
  const tabWidth = Math.max(0, (barWidth - 20) / tabs.length);

  useEffect(() => {
    // Reanimated shared values are intentionally updated when the active tab changes.
    // eslint-disable-next-line react-hooks/immutability
    indicatorX.value = withSpring(
      10 + activeIndex * tabWidth + (tabWidth - 28) / 2,
      { damping: 18, stiffness: 190 },
    );
  }, [activeIndex, indicatorX, tabWidth]);

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      style={[
        styles.container,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          shadowColor: palette.shadow,
        },
      ]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.indicator,
          { backgroundColor: palette.orange },
          indicatorStyle,
        ]}
      />
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <SpringPressable
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={
              tab.id === 'cart' && cartCount > 0
                ? `Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`
                : tab.label
            }
            key={tab.id}
            onPress={() => {
              if (!isActive) {
                impactLight();
                onChangeTab(tab.id);
              }
            }}
            style={[styles.tab, isActive && { backgroundColor: palette.metricOrangeBg }]}>
            <View style={styles.iconWrap}>
              <SymbolView
                name={{ ios: tab.iosIcon, android: tab.androidIcon, web: tab.webIcon }}
                size={21}
                tintColor={isActive ? palette.orange : palette.muted}
              />
              {tab.id === 'cart' && cartCount > 0 && (
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: palette.orange, borderColor: palette.surface },
                  ]}>
                  <Text style={styles.badgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.label, { color: isActive ? palette.orange : palette.muted }]}>
              {tab.label}
            </Text>
          </SpringPressable>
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
    borderWidth: 1,
    borderRadius: 22,
    marginBottom: 8,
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
    zIndex: 1,
  },
  indicator: {
    position: 'absolute',
    left: 0,
    bottom: 3,
    width: 28,
    height: 3,
    borderRadius: 2,
  },
  iconWrap: {
    position: 'relative',
    width: 25,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 10,
    fontWeight: '600',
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
    borderWidth: 1.5,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
