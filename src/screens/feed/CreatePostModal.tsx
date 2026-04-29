import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { decode } from 'base64-arraybuffer'; // User needs to install base64-arraybuffer

type PostType = 'thought' | 'quote' | 'journey';

export const CreatePostModal = () => {
  const { colors, sizes } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState<PostType>('thought');
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
      // We'll use the base64 for uploading if available, or fetch the uri
    }
  };

  const uploadImage = async (uri: string) => {
    try {
      setUploading(true);
      const fileName = `${user?.id}/${Date.now()}.jpg`;
      
      // In a real Expo app, we'd fetch the blob or use base64
      // For this implementation, I'll assume we have a way to get the arrayBuffer
      const response = await fetch(uri);
      const blob = await response.blob();
      const arrayBuffer = await new Promise<ArrayBuffer>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.readAsArrayBuffer(blob);
      });

      const { data, error } = await supabase.storage
        .from('post-images')
        .upload(fileName, arrayBuffer, {
          contentType: 'image/jpeg'
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('post-images')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handlePost = async () => {
    if (!content.trim() || !user) return;

    setSubmitting(true);
    let imageUrl = null;

    if (image) {
      imageUrl = await uploadImage(image);
    }

    const { error } = await supabase
      .from('posts')
      .insert({
        user_id: user.id,
        content: content.trim(),
        post_type: postType,
        image_url: imageUrl,
      });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      navigation.goBack();
    }
    setSubmitting(false);
  };

  const renderTypeOption = (type: PostType, label: string) => (
    <TouchableOpacity 
      onPress={() => setPostType(type)}
      style={[
        styles.typeOption, 
        { borderColor: colors.border },
        postType === type && { backgroundColor: colors.primary, borderColor: colors.primary }
      ]}
    >
      <Text style={[
        styles.typeOptionText, 
        { color: postType === type ? '#FFF' : colors.textMuted }
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ color: colors.textMuted, fontSize: 16 }}>Cancel</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>New Post</Text>
        <TouchableOpacity 
          onPress={handlePost} 
          disabled={!content.trim() || submitting || uploading}
          style={[styles.postButton, { opacity: content.trim() ? 1 : 0.5 }]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.postButtonText}>Post</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Type Selector */}
        <View style={styles.typeSelector}>
          {renderTypeOption('thought', 'Thought')}
          {renderTypeOption('quote', 'Quote')}
          {renderTypeOption('journey', 'Journey')}
        </View>

        {/* Input Area */}
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholder="What's on your mind? Keep it anonymous."
          placeholderTextColor={colors.textMuted}
          multiline
          autoFocus
          value={content}
          onChangeText={setContent}
          maxLength={500}
        />

        {/* Image Preview */}
        {image && (
          <View style={styles.imagePreviewContainer}>
            <Image source={{ uri: image }} style={styles.imagePreview} />
            <TouchableOpacity 
              style={styles.removeImage} 
              onPress={() => setImage(null)}
            >
              <Feather name="x" size={20} color="#FFF" />
            </TouchableOpacity>
            {uploading && (
              <View style={styles.uploadOverlay}>
                <ActivityIndicator color="#FFF" />
              </View>
            )}
          </View>
        )}

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.attachButton, { backgroundColor: colors.surface }]}
            onPress={pickImage}
          >
            <Feather name="image" size={24} color={colors.primary} />
            <Text style={[styles.attachText, { color: colors.text }]}>Add Image</Text>
          </TouchableOpacity>
          
          <Text style={[styles.charCount, { color: content.length > 450 ? colors.danger : colors.textMuted }]}>
            {content.length}/500
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  postButton: {
    backgroundColor: '#6C63FF',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  postButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  typeOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 10,
  },
  typeOptionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    fontSize: 18,
    lineHeight: 26,
    minHeight: 150,
    textAlignVertical: 'top',
  },
  imagePreviewContainer: {
    marginTop: 20,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: 250,
  },
  removeImage: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 15,
    padding: 5,
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    paddingBottom: 40,
  },
  attachButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  attachText: {
    marginLeft: 8,
    fontWeight: '600',
  },
  charCount: {
    fontSize: 12,
  },
});
