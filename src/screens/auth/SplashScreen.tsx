import React, { useEffect } from 'react';
import { View, Text, StyleSheet, useColorScheme } from 'react-native';
import { COLORS } from '../../constants/theme';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  OTP: { email: string };
  UsernameSetup: undefined;
};

export const SplashScreen = () => {
  const navigation = useNavigation<StackNavigationProp<AuthStackParamList>>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 2500);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={[
      styles.container, 
      { backgroundColor: isDark ? COLORS.dark.background : COLORS.light.background }
    ]}>
      <Text style={styles.title}>Anonyma</Text>
      <Text style={[
        styles.tagline,
        { color: isDark ? COLORS.dark.textMuted : COLORS.light.textMuted }
      ]}>
        Your thoughts. Your space. Anonymous.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: COLORS.primary,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 16,
    marginTop: 12,
    opacity: 0.8,
  },
});
