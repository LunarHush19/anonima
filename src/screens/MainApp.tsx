import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { COLORS, SIZES } from '../constants/theme';

export default function MainApp() {
  const { user, profile, signOut } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const themeColors = isDark ? COLORS.dark : COLORS.light;

  return (
    <View style={[styles.container, { backgroundColor: themeColors.background }]}>
      <Text style={[styles.welcome, { color: themeColors.text }]}>
        Welcome, {profile?.display_name || user?.email}!
      </Text>
      <Text style={[styles.subtitle, { color: themeColors.textMuted }]}>
        You are now part of the Anonyma community.
      </Text>
      
      <TouchableOpacity 
        style={styles.button}
        onPress={() => signOut()}
      >
        <Text style={styles.buttonText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SIZES.spacing.xl,
  },
  welcome: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: SIZES.spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: SIZES.spacing.xxxl,
    textAlign: 'center',
  },
  button: {
    height: 50,
    width: '100%',
    backgroundColor: COLORS.danger,
    borderRadius: SIZES.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
