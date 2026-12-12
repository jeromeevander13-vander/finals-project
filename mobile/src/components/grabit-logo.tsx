import { Image, StyleSheet } from 'react-native';

type GrabItLogoProps = {
  size?: number;
};

const logoAspectRatio = 402 / 509;

export function GrabItLogo({ size = 160 }: GrabItLogoProps) {
  return (
    <Image
      accessibilityLabel="GrabIt - E-Commerce and Delivery"
      accessible
      resizeMode="contain"
      source={require('../../assets/images/grabit-logo.png')}
      style={[styles.logo, { width: size * logoAspectRatio, height: size }]}
    />
  );
}

const styles = StyleSheet.create({
  logo: {
    alignSelf: 'center',
  },
});
