import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { AuthAtmosphere } from '@/components/auth-atmosphere';
import { GrabItLogo } from '@/components/grabit-logo';
import { AuthColors, SpacingTokens } from '@/constants/theme';

type LaunchScreenProps = {
  onDismiss: () => void;
  shouldDismiss: boolean;
};

export function LaunchScreen({ onDismiss, shouldDismiss }: LaunchScreenProps) {
  const [pulse] = useState(() => new Animated.Value(0));
  const [screenOpacity] = useState(() => new Animated.Value(1));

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

  useEffect(() => {
    if (!shouldDismiss) {
      return;
    }

    const animation = Animated.timing(screenOpacity, {
      toValue: 0,
      duration: 420,
      useNativeDriver: Platform.OS !== 'web',
    });

    animation.start(({ finished }) => {
      if (finished) {
        onDismiss();
      }
    });

    return () => animation.stop();
  }, [onDismiss, screenOpacity, shouldDismiss]);

  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.8],
  });
  const glowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.12],
  });

  return (
    <Animated.View style={[styles.screen, { opacity: screenOpacity }]}>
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#10110C',
    zIndex: 10,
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
