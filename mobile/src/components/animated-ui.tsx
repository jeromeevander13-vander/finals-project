import { SymbolView } from 'expo-symbols';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import type { PropsWithChildren } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOutUp,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import type { AppThemePalette } from '@/theme/app-theme';

export function impactLight() {
  if (Platform.OS !== 'web') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch((feedbackError: unknown) => {
      console.warn('Light haptic feedback failed.', feedbackError);
    });
  }
}

export function notifySuccess() {
  if (Platform.OS !== 'web') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      (feedbackError: unknown) => {
        console.warn('Success haptic feedback failed.', feedbackError);
      },
    );
  }
}

type SpringPressableProps = PropsWithChildren<{
  accessibilityLabel?: PressableProps['accessibilityLabel'];
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
  disabled?: boolean;
  onLayout?: PressableProps['onLayout'];
  onPress?: PressableProps['onPress'];
  style?: StyleProp<ViewStyle>;
}>;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function SpringPressable({
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  children,
  disabled,
  onLayout,
  onPress,
  style,
}: SpringPressableProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      disabled={disabled}
      onLayout={onLayout}
      onPress={onPress}
      onPressIn={() => {
        // Reanimated shared values are intentionally updated by press handlers.
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(0.97, { damping: 16, stiffness: 320 });
      }}
      onPressOut={() => {
        // eslint-disable-next-line react-hooks/immutability
        scale.value = withSpring(1, { damping: 14, stiffness: 280 });
      }}
      style={[style, animatedStyle]}>
      {children}
    </AnimatedPressable>
  );
}

export function AnimatedBottomSheet({
  children,
  onClose,
  visible,
  backdropColor = 'rgba(25, 22, 18, 0.42)',
  rootStyle,
  sheetWrapperStyle,
}: PropsWithChildren<{
  backdropColor?: string;
  onClose: () => void;
  rootStyle?: StyleProp<ViewStyle>;
  sheetWrapperStyle?: StyleProp<ViewStyle>;
  visible: boolean;
}>) {
  const [isMounted, setIsMounted] = useState(visible);
  const progress = useSharedValue(0);
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 420 }],
  }));

  useEffect(() => {
    if (visible) {
      // The modal must remain mounted until the exit animation completes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsMounted(true);
      // eslint-disable-next-line react-hooks/immutability
      progress.value = 0;
      progress.value = withSpring(1, { damping: 23, stiffness: 190, mass: 0.9 });
    } else {
      progress.value = withTiming(0, { duration: 230 }, (finished) => {
        if (finished) {
          runOnJS(setIsMounted)(false);
        }
      });
    }
  }, [progress, visible]);

  return (
    <Modal animationType="none" onRequestClose={onClose} transparent visible={isMounted}>
      <View style={[styles.modalRoot, rootStyle]}>
        <Animated.View style={[styles.modalBackdrop, { backgroundColor: backdropColor }, backdropStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
            onPress={onClose}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        <Animated.View style={[styles.sheetWrapper, sheetWrapperStyle, sheetStyle]}>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

export function ToastBanner({
  message,
  onDismiss,
  palette,
  actionLabel,
  onAction,
  style,
  variant = 'success',
}: {
  actionLabel?: string;
  message: string;
  onDismiss: () => void;
  onAction?: () => void;
  palette: AppThemePalette;
  style?: StyleProp<ViewStyle>;
  variant?: 'success' | 'error';
}) {
  const isError = variant === 'error';

  useEffect(() => {
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <Animated.View
      accessibilityRole="alert"
      entering={FadeInDown.springify().damping(18).stiffness(170)}
      exiting={FadeOutUp.duration(220)}
      style={[
        styles.toast,
        {
          backgroundColor: palette.surface,
          borderColor: isError ? palette.errorBorder : palette.border,
        },
        style,
      ]}>
      <View
        style={[
          styles.toastIcon,
          { backgroundColor: isError ? palette.dangerBg : palette.successBg },
        ]}>
        <SymbolView
          name={{
            ios: isError ? 'exclamationmark.triangle.fill' : 'checkmark',
            android: isError ? 'warning' : 'check',
            web: isError ? 'warning' : 'check',
          }}
          size={16}
          tintColor={isError ? palette.dangerText : palette.successText}
        />
      </View>
      <Text style={[styles.toastText, { color: palette.ink }]}>{message}</Text>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={styles.toastAction}>
          <Text style={[styles.toastActionText, { color: palette.orange }]}>{actionLabel}</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        hitSlop={8}
        onPress={onDismiss}
        style={styles.toastDismiss}>
        <SymbolView
          name={{ ios: 'xmark', android: 'close', web: 'close' }}
          size={16}
          tintColor={palette.muted}
        />
      </Pressable>
    </Animated.View>
  );
}

export function SkeletonPulse({ style }: { style?: StyleProp<ViewStyle> }) {
  const opacity = useSharedValue(0.48);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  useEffect(() => {
    // Reanimated shared values are intentionally animated from this effect.
    // eslint-disable-next-line react-hooks/immutability
    opacity.value = withRepeat(withTiming(0.9, { duration: 850 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity]);

  return <Animated.View style={[styles.skeletonBlock, style, animatedStyle]} />;
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  sheetWrapper: {
    width: '100%',
  },
  toast: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 15,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  toastIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  toastAction: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  toastActionText: {
    fontSize: 11,
    fontWeight: '800',
  },
  toastDismiss: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonBlock: {
    backgroundColor: '#ECEAE4',
    borderRadius: 8,
  },
});
