import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  ActivityIndicator,
  Image,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Post, Profile, Comment } from '../../types';
import { PostCard } from '../../components/PostCard';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/MainNavigator';
import { Feather } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';

type PostWithProfile = Post & { profiles: Profile };
type CommentWithProfile = Comment & { profiles: Profile };

export const PostDetailScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<MainStackParamList, 'PostDetail'>>();
  const { post } = route.params;

  const [comments, setComments] = useState<CommentWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('comments')
      .select('*, profiles(*)')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching comments:', error);
    } else {
      setComments(data as CommentWithProfile[]);
    }
    setLoading(false);
  }, [post.id]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleSubmitComment = async () => {
    if (!commentText.trim() || !user) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from('comments')
      .insert({
        post_id: post.id,
        user_id: user.id,
        content: commentText.trim()
      })
      .select('*, profiles(*)')
      .single();

    if (error) {
      Alert.alert('Error', 'Could not post comment');
    } else {
      setComments(prev => [...prev, data as CommentWithProfile]);
      setCommentText('');
    }
    setSubmitting(false);
  };

  const handleStartDM = async (targetUserId: string) => {
    if (!user) return;
    if (user.id === targetUserId) {
      Alert.alert('Info', "You can't message yourself.");
      return;
    }

    // Logic to find or create conversation would go here
    // For now, we'll just navigate to a placeholder
    navigation.navigate('Conversation', { targetUserId });
  };

  const renderComment = ({ item }: { item: CommentWithProfile }) => {
    const avatarUrl = `https://api.dicebear.com/7.x/${item.profiles.avatar_style || 'adventurer'}/svg?seed=${item.profiles.avatar_seed || item.profiles.username}`;
    
    return (
      <View style={[styles.commentItem, { borderBottomColor: colors.border }]}>
        <View style={styles.commentHeader}>
          <View style={styles.commentUserInfo}>
            <View style={[styles.commentAvatarContainer, { backgroundColor: colors.background }]}>
              <Image source={{ uri: avatarUrl }} style={styles.commentAvatar} />
            </View>
            <View>
              <Text style={[styles.commentUsername, { color: colors.text }]}>@{item.profiles.username}</Text>
              <Text style={[styles.commentTime, { color: colors.textMuted }]}>
                {formatDistanceToNow(new Date(item.created_at))} ago
              </Text>
            </View>
          </View>
        </View>
        <Text style={[styles.commentContent, { color: colors.text }]}>{item.content}</Text>
        
        {user?.id !== item.user_id && (
          <TouchableOpacity 
            onPress={() => handleStartDM(item.user_id)}
            style={styles.messageButton}
          >
            <Feather name="message-square" size={14} color={colors.primary} />
            <Text style={[styles.messageButtonText, { color: colors.primary }]}>Message this person</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <FlatList
        data={comments}
        keyExtractor={(item) => item.id}
        renderItem={renderComment}
        ListHeaderComponent={
          <View>
            <PostCard post={post} />
            <View style={[styles.commentsDivider, { backgroundColor: colors.surface }]}>
              <Text style={[styles.dividerText, { color: colors.textMuted }]}>Comments</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyComments}>
              <Text style={{ color: colors.textMuted }}>No comments yet. Start the conversation!</Text>
            </View>
          ) : <ActivityIndicator style={{ marginTop: 20 }} color={colors.primary} />
        }
      />

      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          placeholder="Write a comment..."
          placeholderTextColor={colors.textMuted}
          value={commentText}
          onChangeText={setCommentText}
          multiline
        />
        <TouchableOpacity 
          onPress={handleSubmitComment}
          disabled={!commentText.trim() || submitting}
          style={[styles.sendButton, { opacity: commentText.trim() ? 1 : 0.5 }]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Feather name="send" size={20} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  commentsDivider: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 8,
  },
  dividerText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  commentItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentAvatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentAvatar: {
    width: 24,
    height: 24,
  },
  commentUsername: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  commentTime: {
    fontSize: 11,
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 42,
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 42,
    marginTop: 10,
  },
  messageButtonText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  emptyComments: {
    padding: 40,
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 14,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6C63FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
});
