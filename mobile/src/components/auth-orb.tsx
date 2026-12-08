import { StyleSheet, View } from 'react-native';

import { AuthColors } from '@/constants/theme';

export function AuthOrb() {
  return (
    <View style={styles.halo}>
      <View style={styles.orb}>
        <View style={styles.core} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  halo: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 41,
    borderWidth: 1,
    borderColor: 'rgba(233, 213, 84, 0.2)',
  },
  orb: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 31,
    borderWidth: 2,
    borderColor: '#E2D150',
    backgroundColor: '#171707',
    shadowColor: '#E2D150',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    elevation: 8,
  },
  core: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#6E681D',
    backgroundColor: '#090A04',
  },
});
