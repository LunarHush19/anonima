import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { formatDistanceToNow } from 'date-fns';

export const NotificationsScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (!error) {
      setNotifications(data || []);
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
    
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const handleNotificationPress = async (notification: any) => {
    if (!notification.is_read) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notification.id);
      
      setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
    }

    // Navigation logic based on type
    if (notification.type === 'like' || notification.type === 'comment') {
        const { data: post } = await supabase.from('posts').select('*, profiles(*)').eq('id', notification.reference_id).single();
        if (post) navigation.navigate('PostDetail', { post });
    } else if (notification.type === 'dm') {
        navigation.navigate('Conversation', { conversationId: notification.reference_id });
    } else if (notification.type === 'answer') {
        const { data: question } = await supabase.from('questions').select('*, profiles(*)').eq('id', notification.reference_id).single();
        if (question) navigation.navigate('QuestionDetail', { question });
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like': return { name: 'heart', color: colors.danger };
      case 'comment': return { name: 'message-circle', color: colors.primary };
      case 'dm': return { name: 'mail', color: colors.primary };
      case 'answer': return { name: 'help-circle', color: colors.success };
      case 'warning': return { name: 'alert-triangle', color: '#FFE66D' };
      default: return { name: 'bell', color: colors.textMuted };
    }
  };

  const renderNotification = ({ item }: { item: any }) => {
    const icon = getIcon(item.type);
    return (
      <TouchableOpacity 
        onPress={() => handleNotificationPress(item)}
        style={[styles.notifRow, { borderBottomColor: colors.border }]}
      >
        <View style={[styles.iconContainer, { backgroundColor: icon.color + '15' }]}>
          <Feather name={icon.name as any} size={20} color={icon.color} />
        </View>
        <View style={styles.notifContent}>
          <Text style={[styles.notifText, { color: colors.text, fontWeight: item.is_read ? '400' : '600' }]}>
            {item.content}
          </Text>
          <Text style={[styles.timeText, { color: colors.textMuted }]}>
            {formatDistanceToNow(new Date(item.created_at))} ago
          </Text>
        </View>
        {!item.is_read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>Notifications</Text>
        <TouchableOpacity onPress={markAllAsRead}>
          <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Mark all as read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchNotifications} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={{ color: colors.textMuted }}>No notifications yet.</Text>
            </View>
          ) : <ActivityIndicator style={{ marginTop: 20 }} color={colors.primary} />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  notifRow: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  notifContent: {
    flex: 1,
  },
  notifText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  timeText: {
    fontSize: 11,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 12,
  },
  emptyState: {
    marginTop: 100,
    alignItems: 'center',
  },
});
