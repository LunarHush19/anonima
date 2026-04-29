import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  ActivityIndicator,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const AVATAR_STYLES = ['adventurer', 'pixel-art', 'bottts', 'lorelei', 'notionists'];

export const EditProfileScreen = () => {
  const { colors } = useTheme();
  const { profile, refreshProfile } = useAuth();
  const navigation = useNavigation();

  const [bio, setBio] = useState(profile?.bio || '');
  const [role, setRole] = useState<'student' | 'teacher'>(profile?.role === 'teacher' ? 'teacher' : 'student');
  const [avatarSeed, setAvatarSeed] = useState(profile?.avatar_seed || profile?.username || 'default');
  const [avatarStyle, setAvatarStyle] = useState(profile?.avatar_style || 'adventurer');
  const [loading, setLoading] = useState(false);
  const { themeMode, setThemeMode } = useTheme();

  const handleRegenerate = () => {
    setAvatarSeed(Math.random().toString(36).substring(7));
  };

  const handleSave = async () => {
    if (!profile) return;

    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        bio: bio.trim(),
        role,
        avatar_seed: avatarSeed,
        avatar_style: avatarStyle,
      })
      .eq('id', profile.id);

    if (error) {
      Alert.alert('Error', 'Failed to update profile');
    } else {
      await refreshProfile();
      navigation.goBack();
    }
    setLoading(false);
  };

  const renderStylePicker = () => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.styleList}>
      {AVATAR_STYLES.map((style) => {
        const previewUrl = `https://api.dicebear.com/7.x/${style}/svg?seed=${avatarSeed}`;
        return (
          <TouchableOpacity 
            key={style} 
            onPress={() => setAvatarStyle(style)}
            style={[
              styles.styleOption, 
              { borderColor: avatarStyle === style ? colors.primary : colors.border }
            ]}
          >
            <Image source={{ uri: previewUrl }} style={styles.stylePreview} />
            <Text style={[styles.styleName, { color: colors.text }]}>{style}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );

  const currentAvatarUrl = `https://api.dicebear.com/7.x/${avatarStyle}/svg?seed=${avatarSeed}`;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.avatarSection}>
        <View style={[styles.avatarFrame, { borderColor: colors.primary }]}>
          <Image source={{ uri: currentAvatarUrl }} style={styles.avatar} />
        </View>
        <TouchableOpacity onPress={handleRegenerate} style={[styles.regenerateButton, { backgroundColor: colors.surface }]}>
          <Feather name="refresh-cw" size={16} color={colors.primary} />
          <Text style={[styles.regenerateText, { color: colors.primary }]}>Regenerate Seed</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <Text style={[styles.label, { color: colors.text }]}>Choose Avatar Style</Text>
        {renderStylePicker()}

        <Text style={[styles.label, { color: colors.text, marginTop: 24 }]}>Bio</Text>
        <TextInput
          style={[styles.bioInput, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]}
          placeholder="Tell the community about yourself (anonymously)..."
          placeholderTextColor={colors.textMuted}
          multiline
          value={bio}
          onChangeText={setBio}
          maxLength={150}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 24 }]}>I am a...</Text>
        <View style={styles.roleContainer}>
          <TouchableOpacity 
            onPress={() => setRole('student')}
            style={[
              styles.roleOption, 
              { borderColor: colors.border },
              role === 'student' && { backgroundColor: colors.primary, borderColor: colors.primary }
            ]}
          >
            <Text style={[styles.roleText, { color: role === 'student' ? '#FFF' : colors.text }]}>Student</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setRole('teacher')}
            style={[
              styles.roleOption, 
              { borderColor: colors.border },
              role === 'teacher' && { backgroundColor: colors.primary, borderColor: colors.primary }
            ]}
          >
            <Text style={[styles.roleText, { color: role === 'teacher' ? '#FFF' : colors.text }]}>Teacher</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.label, { color: colors.text, marginTop: 24 }]}>App Theme</Text>
        <View style={styles.roleContainer}>
          {(['light', 'dark', 'system'] as const).map((mode) => (
            <TouchableOpacity 
              key={mode}
              onPress={() => setThemeMode(mode)}
              style={[
                styles.roleOption, 
                { borderColor: colors.border },
                themeMode === mode && { backgroundColor: colors.primary, borderColor: colors.primary }
              ]}
            >
              <Text style={[styles.roleText, { color: themeMode === mode ? '#FFF' : colors.text, textTransform: 'capitalize' }]}>{mode}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity 
          onPress={handleSave}
          disabled={loading}
          style={[styles.saveButton, { backgroundColor: colors.primary }]}
        >
          {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.saveButtonText}>Save Profile</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  avatarFrame: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    padding: 5,
    marginBottom: 16,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  regenerateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  regenerateText: {
    marginLeft: 8,
    fontWeight: 'bold',
    fontSize: 12,
  },
  form: {
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  styleList: {
    marginBottom: 10,
  },
  styleOption: {
    alignItems: 'center',
    marginRight: 15,
    padding: 10,
    borderRadius: 12,
    borderWidth: 2,
    width: 90,
  },
  stylePreview: {
    width: 50,
    height: 50,
    marginBottom: 8,
  },
  styleName: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  bioInput: {
    fontSize: 16,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  roleContainer: {
    flexDirection: 'row',
  },
  roleOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    marginRight: 10,
  },
  roleText: {
    fontWeight: 'bold',
  },
  saveButton: {
    marginTop: 40,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 40,
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
