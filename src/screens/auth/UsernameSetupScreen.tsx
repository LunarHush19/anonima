import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  useColorScheme, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image
} from 'react-native';
import { COLORS, SIZES } from '../../constants/theme';
import { checkUsernameAvailability, createProfile } from '../../lib/auth';
import { useAuth } from '../../hooks/useAuth';
import { SvgUri } from 'react-native-svg'; // Note: User needs to install react-native-svg
import { debounce } from 'lodash'; // Note: User needs to install lodash and @types/lodash

export const UsernameSetupScreen = () => {
  const [username, setUsername] = useState('');
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user, refreshProfile } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const checkAvailability = useCallback(
    debounce(async (val: string) => {
      if (val.length < 3) {
        setIsAvailable(null);
        setChecking(false);
        return;
      }
      const { available } = await checkUsernameAvailability(val);
      setIsAvailable(available);
      setChecking(false);
    }, 500),
    []
  );

  useEffect(() => {
    if (username.length >= 3) {
      setChecking(true);
      checkAvailability(username);
    } else {
      setIsAvailable(null);
      setChecking(false);
    }
  }, [username, checkAvailability]);

  const handleComplete = async () => {
    if (!user || !isAvailable) return;

    setLoading(true);
    const { error } = await createProfile(user.id, username);
    
    if (error) {
      setLoading(false);
      Alert.alert('Error', error.message);
    } else {
      await refreshProfile();
      // Navigation handled by App.tsx
    }
  };

  const themeColors = isDark ? COLORS.dark : COLORS.light;
  const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${username || 'default'}`;

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: themeColors.background }]}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: themeColors.text }]}>Create your anonymous identity</Text>
          <Text style={[styles.subtitle, { color: themeColors.textMuted }]}>
            This is how others will see you. Choose wisely!
          </Text>
        </View>

        <View style={styles.avatarContainer}>
          <View style={[styles.avatarFrame, { backgroundColor: themeColors.surface, borderColor: themeColors.border }]}>
            {/* Using Image for SVG if SvgUri isn't ready, but DiceBear works with standard Image in many cases or SvgUri is preferred */}
            <Image 
              source={{ uri: avatarUrl }} 
              style={styles.avatar}
              resizeMode="contain"
            />
          </View>
        </View>

        <View style={styles.inputWrapper}>
          <View style={[
            styles.inputContainer, 
            { 
              backgroundColor: themeColors.surface, 
              borderColor: isAvailable === true ? COLORS.success : (isAvailable === false ? COLORS.danger : themeColors.border) 
            }
          ]}>
            <Text style={[styles.prefix, { color: themeColors.textMuted }]}>@</Text>
            <TextInput
              style={[styles.input, { color: themeColors.text }]}
              placeholder="username"
              placeholderTextColor={themeColors.textMuted}
              value={username}
              onChangeText={(val) => setUsername(val.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
              autoCapitalize="none"
              maxLength={20}
            />
            {checking && <ActivityIndicator size="small" color={COLORS.primary} />}
            {!checking && isAvailable === true && <Text style={{ color: COLORS.success }}>✓</Text>}
            {!checking && isAvailable === false && <Text style={{ color: COLORS.danger }}>✗</Text>}
          </View>
          <Text style={[styles.hint, { color: themeColors.textMuted }]}>
            3-20 characters, letters, numbers, underscores only.
          </Text>
        </View>

        <TouchableOpacity 
          style={[
            styles.button, 
            { opacity: (isAvailable === true && !loading) ? 1 : 0.6 }
          ]}
          onPress={handleComplete}
          disabled={isAvailable !== true || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.buttonText}>Looks good, let's go</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: SIZES.spacing.xl,
    justifyContent: 'center',
  },
  header: {
    marginBottom: SIZES.spacing.xxl,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: SIZES.spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: SIZES.spacing.xl,
  },
  avatarFrame: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 100,
    height: 100,
  },
  inputWrapper: {
    marginBottom: SIZES.spacing.xl,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 56,
    borderRadius: SIZES.radius.md,
    borderWidth: 1,
    paddingHorizontal: SIZES.spacing.lg,
  },
  prefix: {
    fontSize: 18,
    fontWeight: '600',
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
  },
  hint: {
    fontSize: 12,
    marginTop: SIZES.spacing.xs,
    marginLeft: SIZES.spacing.xs,
  },
  button: {
    height: 56,
    backgroundColor: COLORS.primary,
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
