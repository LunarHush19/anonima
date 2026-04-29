import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  ActionSheetIOS, 
  Platform, 
  Alert 
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useTheme } from '../hooks/useTheme';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { Post, Profile } from '../types';

interface PostCardProps {
  post: Post & { profiles: Profile };
  onPress?: () => void;
  onDelete?: (postId: string) => void;
  onReport?: (postId: string) => void;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onPress, onDelete, onReport }) => {
  const { colors, sizes } = useTheme();
  const { user } = useAuth();
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [isExpanded, setIsExpanded] = useState(false);

  const isOwner = user?.id === post.user_id;

  useEffect(() => {
    checkIfLiked();
  }, [post.id, user?.id]);

  const checkIfLiked = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('likes')
      .select('id')
      .eq('post_id', post.id)
      .eq('user_id', user.id)
      .maybeSingle();
    
    setIsLiked(!!data);
  };

  const handleLike = async () => {
    if (!user) return;

    if (isLiked) {
      setIsLiked(false);
      setLikeCount(prev => prev - 1);
      await supabase
        .from('likes')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', user.id);
    } else {
      setIsLiked(true);
      setLikeCount(prev => prev + 1);
      await supabase
        .from('likes')
        .insert({ post_id: post.id, user_id: user.id });
    }
  };

  const showOptionsMenu = () => {
    const options = ['Delete', 'Cancel'];
    const destructiveButtonIndex = 0;
    const cancelButtonIndex = 1;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          destructiveButtonIndex,
          cancelButtonIndex,
        },
        (buttonIndex) => {
          if (buttonIndex === destructiveButtonIndex) {
            handleDelete();
          }
        }
      );
    } else {
      Alert.alert(
        'Post Options',
        '',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: handleDelete },
        ]
      );
    }
  };

  const handleDelete = async () => {
    const { error } = await supabase
      .from('posts')
      .update({ is_deleted: true })
      .eq('id', post.id);

    if (error) {
      Alert.alert('Error', 'Could not delete post');
    } else if (onDelete) {
      onDelete(post.id);
    }
  };

  const avatarUrl = `https://api.dicebear.com/7.x/${post.profiles.avatar_style || 'adventurer'}/svg?seed=${post.profiles.avatar_seed || post.profiles.username}`;

  return (
    <TouchableOpacity 
      activeOpacity={0.9} 
      onPress={onPress}
      style={[styles.container, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <View style={[styles.avatarContainer, { backgroundColor: colors.background }]}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </View>
          <View>
            <Text style={[styles.username, { color: colors.text }]}>@{post.profiles.username}</Text>
            <Text style={[styles.time, { color: colors.textMuted }]}>
              {formatDistanceToNow(new Date(post.created_at))} ago
            </Text>
          </View>
        </View>
        {isOwner ? (
          <TouchableOpacity onPress={showOptionsMenu} style={styles.menuButton}>
            <Feather name="more-horizontal" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => onReport?.(post.id)} style={styles.menuButton}>
            <Feather name="flag" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <View style={styles.contentContainer}>
        <Text 
          style={[styles.content, { color: colors.text }]}
          numberOfLines={isExpanded ? undefined : 4}
          onPress={() => setIsExpanded(!isExpanded)}
        >
          {post.content}
        </Text>
        
        {post.image_url && (
          <Image 
            source={{ uri: post.image_url }} 
            style={styles.postImage}
            resizeMode="cover"
          />
        )}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.actions}>
          <TouchableOpacity onPress={handleLike} style={styles.actionButton}>
            <Feather 
              name={isLiked ? "heart" : "heart"} 
              size={20} 
              color={isLiked ? colors.danger : colors.textMuted} 
              style={isLiked && styles.filledHeart}
            />
            <Text style={[styles.actionText, { color: colors.textMuted }]}>{likeCount}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onPress} style={styles.actionButton}>
            <Feather name="message-circle" size={20} color={colors.textMuted} />
            <Text style={[styles.actionText, { color: colors.textMuted }]}>{post.comment_count}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.typeBadge, { backgroundColor: colors.background }]}>
          <Text style={[styles.typeText, { color: colors.primary }]}>{post.post_type}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
  },
  username: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  time: {
    fontSize: 12,
  },
  menuButton: {
    padding: 4,
  },
  contentContainer: {
    marginBottom: 16,
  },
  content: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  postImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  actionText: {
    fontSize: 13,
    marginLeft: 6,
    fontWeight: '500',
  },
  filledHeart: {
    // Note: Feather doesn't have a filled heart with the same name, 
    // usually it's "heart" with fill or another library.
    // I'll stick to color for now.
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  typeText: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
});
