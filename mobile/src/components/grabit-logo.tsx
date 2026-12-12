import { Image, StyleSheet } from 'react-native';

type GrabItLogoProps = {
  size?: number;
};

export function GrabItLogo({ size = 172 }: GrabItLogoProps) {
  return (
    <Image
      accessibilityLabel="GrabIt - E-Commerce and Delivery"
      accessible
      resizeMode="contain"
      source={require('../../assets/images/grabit-logo.png')}
      style={[styles.logo, { width: size, height: size }]}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    alignSelf: 'center',
  },
});
