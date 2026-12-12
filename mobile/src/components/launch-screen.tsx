import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { AuthAtmosphere } from '@/components/auth-atmosphere';
import { GrabItLogo } from '@/components/grabit-logo';
import { AuthColors, SpacingTokens } from '@/constants/theme';

export function LaunchScreen() {
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );

    animation.start();

    return () => animation.stop();
  }, [pulse]);

  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.8],
  });
  const glowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.12],
  });

  return (
    <View style={styles.screen}>
      <AuthAtmosphere />
      <StatusBar style="light" />
      <View style={styles.content}>
        <View style={styles.logoStage}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glow,
              {
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              },
            ]}
          />
          <GrabItLogo size={248} />
        </View>
        <Text style={styles.caption}>GETTING GRABIT READY</Text>
        <ActivityIndicator color={AuthColors.primary} size="small" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#10110C',
  },
  content: {
    alignItems: 'center',
    gap: SpacingTokens.lg,
  },
  logoStage: {
    width: 280,
    height: 280,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderWidth: 1,
    borderColor: 'rgba(223, 255, 79, 0.55)',
    borderRadius: 130,
    backgroundColor: 'rgba(223, 255, 79, 0.035)',
    shadowColor: AuthColors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 34,
    elevation: 18,
  },
  caption: {
    color: AuthColors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
});
