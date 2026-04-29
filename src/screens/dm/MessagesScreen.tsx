import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Profile, Conversation } from '../../types';
import { formatDistanceToNow } from 'date-fns';
import { useNavigation } from '@react-navigation/native';

type ConversationWithProfile = Conversation & {
  other_profile: Profile;
  unread_count: number;
};

export const MessagesScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [conversations, setConversations] = useState<ConversationWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        p1:participant_one(id, username, avatar_seed, avatar_style),
        p2:participant_two(id, username, avatar_seed, avatar_style),
        messages(id, is_read, sender_id)
      `)
      .or(`participant_one.eq.${user.id},participant_two.eq.${user.id}`)
      .order('last_message_at', { ascending: false });

    if (error) {
      console.error('Error fetching conversations:', error);
    } else {
      const formatted = data.map((conv: any) => {
        const otherProfile = conv.p1.id === user.id ? conv.p2 : conv.p1;
        const unreadCount = conv.messages.filter((m: any) => !m.is_read && m.sender_id !== user.id).length;
        return {
          ...conv,
          other_profile: otherProfile,
          unread_count: unreadCount
        };
      });
      setConversations(formatted);
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    fetchConversations();

    // Subscribe to changes in conversations and messages to update list
    const channel = supabase
      .channel('messages-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchConversations())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => fetchConversations())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchConversations]);

  const renderConversation = ({ item }: { item: ConversationWithProfile }) => {
    const avatarUrl = `https://api.dicebear.com/7.x/${item.other_profile.avatar_style || 'adventurer'}/svg?seed=${item.other_profile.avatar_seed || item.other_profile.username}`;
    
    return (
      <TouchableOpacity 
        onPress={() => navigation.navigate('Conversation', { conversationId: item.id, otherProfile: item.other_profile })}
        style={[styles.convItem, { borderBottomColor: colors.border }]}
      >
        <View style={[styles.avatarContainer, { backgroundColor: colors.background }]}>
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        </View>
        <View style={styles.convInfo}>
          <View style={styles.convHeader}>
            <Text style={[styles.username, { color: colors.text }]}>@{item.other_profile.username}</Text>
            {item.last_message_at && (
              <Text style={[styles.time, { color: colors.textMuted }]}>
                {formatDistanceToNow(new Date(item.last_message_at), { addSuffix: true })}
              </Text>
            )}
          </View>
          <View style={styles.convFooter}>
            <Text 
              style={[styles.lastMessage, { color: item.unread_count > 0 ? colors.text : colors.textMuted, fontWeight: item.unread_count > 0 ? '600' : '400' }]}
              numberOfLines={1}
            >
              {item.last_message || 'No messages yet'}
            </Text>
            {item.unread_count > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={styles.badgeText}>{item.unread_count}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={renderConversation}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fetchConversations()} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No conversations yet. Message someone from a post or comment!
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  convItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
  },
  convInfo: {
    flex: 1,
  },
  convHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  username: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  time: {
    fontSize: 12,
  },
  convFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  emptyState: {
    marginTop: 100,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
  },
});
