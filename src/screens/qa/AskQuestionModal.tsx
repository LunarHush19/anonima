import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

const TAGS = ['Career', 'Academic', 'Life', 'Mental Health', 'College', 'General'];

export const AskQuestionModal = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [selectedTag, setSelectedTag] = useState('General');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !user) {
      Alert.alert('Error', 'Please enter a title for your question.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase
      .from('questions')
      .insert({
        user_id: user.id,
        title: title.trim(),
        body: body.trim(),
        tag: selectedTag.toLowerCase(),
      });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      navigation.goBack();
    }
    setSubmitting(false);
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={{ color: colors.textMuted, fontSize: 16 }}>Cancel</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Ask Question</Text>
        <TouchableOpacity 
          onPress={handleSubmit} 
          disabled={!title.trim() || submitting}
          style={[styles.postButton, { opacity: title.trim() ? 1 : 0.5 }]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.postButtonText}>Post</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={[styles.label, { color: colors.text }]}>Question Title</Text>
        <TextInput
          style={[styles.titleInput, { color: colors.text, borderBottomColor: colors.border }]}
          placeholder="What's your question?"
          placeholderTextColor={colors.textMuted}
          value={title}
          onChangeText={setTitle}
          maxLength={100}
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 24 }]}>Details (Optional)</Text>
        <TextInput
          style={[styles.bodyInput, { color: colors.text, backgroundColor: colors.surface }]}
          placeholder="Add more details or context here..."
          placeholderTextColor={colors.textMuted}
          multiline
          value={body}
          onChangeText={setBody}
          textAlignVertical="top"
        />

        <Text style={[styles.label, { color: colors.text, marginTop: 24 }]}>Select Tag</Text>
        <View style={styles.tagContainer}>
          {TAGS.map((tag) => (
            <TouchableOpacity 
              key={tag} 
              onPress={() => setSelectedTag(tag)}
              style={[
                styles.tagChip, 
                { backgroundColor: selectedTag === tag ? colors.primary : colors.surface, borderColor: colors.border }
              ]}
            >
              <Text style={[styles.tagText, { color: selectedTag === tag ? '#FFF' : colors.text }]}>
                {tag}
              </Text>
            </TouchableOpacity>
          ))}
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
    padding: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  titleInput: {
    fontSize: 18,
    fontWeight: '500',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  bodyInput: {
    fontSize: 16,
    borderRadius: 12,
    padding: 16,
    minHeight: 150,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tagChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
