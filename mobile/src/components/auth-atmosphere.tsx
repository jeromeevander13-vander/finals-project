import { StyleSheet, View } from 'react-native';

const glowBands = Array.from({ length: 64 }, (_, index) => ({
  top: index * 8,
  backgroundColor: `rgba(217, 194, 84, ${(0.18 * (64 - index)) / 64})`,
}));

export function AuthAtmosphere() {
  return (
    <View pointerEvents="none" style={styles.container}>
      {glowBands.map((band, index) => (
        <View key={index} style={[styles.glowBand, band]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  glowBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 8,
  },
});
