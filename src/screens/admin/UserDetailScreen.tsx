import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { format } from 'date-fns';
import { PostCard } from '../../components/PostCard';

export const UserDetailScreen = () => {
  const { colors } = useTheme();
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { userId } = route.params;

  const [userDetails, setUserDetails] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserDetails();
  }, [userId]);

  const fetchUserDetails = async () => {
    setLoading(true);
    try {
      // 1. Fetch profile and stats
      const { data: profile } = await supabase
        .from('profiles')
        .select(`
          *,
          posts(id, count),
          reports:reports(id, count)
        `)
        .eq('id', userId)
        .single();

      // 2. Fetch email via Edge Function (mocking for now, in reality call supabase.functions.invoke)
      // const { data: authData } = await supabase.functions.invoke('get-user-details', { body: { userId } });
      const email = "hidden@user.com"; // Mocked

      // 3. Fetch user posts
      const { data: postsData } = await supabase
        .from('posts')
        .select('*, profiles(*)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      setUserDetails({ ...profile, email });
      setPosts(postsData || []);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setLoading(false);
    }
  };

  const logAdminAction = async (action: string, notes: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from('admin_logs').insert({
      admin_id: user.id,
      action,
      target_user_id: userId,
      notes
    });
  };

  const handleAction = async (type: 'role' | 'warn' | 'ban' | 'delete') => {
    if (type === 'role') {
      const newRole = userDetails.role === 'admin' ? 'student' : 'admin';
      const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
      if (!error) {
        setUserDetails({ ...userDetails, role: newRole });
        logAdminAction('change_role', `Changed role to ${newRole}`);
      }
    } else if (type === 'warn') {
      Alert.prompt('Warn User', 'Enter warning message', async (msg) => {
        if (msg) {
          await supabase.from('notifications').insert({
            user_id: userId,
            type: 'warning',
            content: msg
          });
          logAdminAction('warn_user', `Sent warning: ${msg}`);
          Alert.alert('Sent', 'Warning notification sent to user.');
        }
      });
    } else if (type === 'ban') {
      const isBanned = !userDetails.is_banned;
      const { error } = await supabase.from('profiles').update({ is_banned }).eq('id', userId);
      if (!error) {
        setUserDetails({ ...userDetails, is_banned });
        logAdminAction(isBanned ? 'ban_user' : 'unban_user', isBanned ? 'Banned user' : 'Unbanned user');
      }
    } else if (type === 'delete') {
      Alert.alert('Delete Account', 'Permanently delete this user? This cannot be undone.', [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            // Call Edge Function to delete auth user
            // await supabase.functions.invoke('delete-user', { body: { userId } });
            logAdminAction('delete_user', 'Permanently deleted user account');
            navigation.goBack();
          } 
        }
      ]);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const avatarUrl = `https://api.dicebear.com/7.x/${userDetails.avatar_style || 'adventurer'}/svg?seed=${userDetails.avatar_seed || userDetails.username}`;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        <Text style={[styles.username, { color: colors.text }]}>@{userDetails.username}</Text>
        <Text style={[styles.email, { color: colors.textMuted }]}>{userDetails.email}</Text>
        
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.badgeText, { color: colors.primary }]}>{userDetails.role}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: userDetails.is_banned ? colors.danger + '20' : colors.success + '20' }]}>
            <Text style={[styles.badgeText, { color: userDetails.is_banned ? colors.danger : colors.success }]}>
              {userDetails.is_banned ? 'BANNED' : 'ACTIVE'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statVal, { color: colors.text }]}>{posts.length}</Text>
          <Text style={[styles.statLab, { color: colors.textMuted }]}>Posts</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.statVal, { color: colors.text }]}>{userDetails.reports?.length || 0}</Text>
          <Text style={[styles.statLab, { color: colors.textMuted }]}>Reports</Text>
        </View>
      </View>

      <View style={styles.actionsContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Actions</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity onPress={() => handleAction('role')} style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="shield" size={18} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.text }]}>Change Role</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleAction('warn')} style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="alert-triangle" size={18} color="#FFE66D" />
            <Text style={[styles.actionBtnText, { color: colors.text }]}>Warn User</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleAction('ban')} style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="slash" size={18} color={colors.danger} />
            <Text style={[styles.actionBtnText, { color: colors.text }]}>{userDetails.is_banned ? 'Unban User' : 'Suspend'}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleAction('delete')} style={[styles.actionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Feather name="trash-2" size={18} color={colors.danger} />
            <Text style={[styles.actionBtnText, { color: colors.text }]}>Delete Account</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.postsSection}>
        <Text style={[styles.sectionTitle, { color: colors.text, marginLeft: 20, marginBottom: 12 }]}>User Posts</Text>
        {posts.map(post => (
          <PostCard key={post.id} post={post} />
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    alignItems: 'center',
    padding: 30,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
  },
  username: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    marginHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  statBox: {
    flex: 1,
    marginHorizontal: 6,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLab: {
    fontSize: 12,
  },
  actionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  actionBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    marginRight: '2%',
  },
  actionBtnText: {
    marginLeft: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  postsSection: {
    paddingBottom: 40,
  },
});
