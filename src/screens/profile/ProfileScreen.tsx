import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator,
  RefreshControl,
  ScrollView
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Profile, Post, JourneyPost } from '../../types';
import { PostCard } from '../../components/PostCard';
import { JourneyCard } from '../../components/JourneyCard';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/MainNavigator';

type ProfileRouteProp = RouteProp<MainStackParamList, 'Profile'>;
type TabType = 'posts' | 'journey';

export const ProfileScreen = () => {
  const { colors } = useTheme();
  const { user: currentUser, profile: currentProfile } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<any>(); // Profile can be current user or another user
  
  const userId = route.params?.userId || currentUser?.id;
  const isSelf = userId === currentUser?.id;

  const [profile, setProfile] = useState<Profile | null>(isSelf ? currentProfile : null);
  const [posts, setPosts] = useState<any[]>([]);
  const [journeyEntries, setJourneyEntries] = useState<JourneyPost[]>([]);
  const [stats, setStats] = useState({ posts: 0, questions: 0, journey: 0 });
  const [activeTab, setActiveTab] = useState<TabType>('posts');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      // 1. Fetch Profile if not self
      if (!isSelf) {
        const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
        setProfile(data);
      }

      // 2. Fetch Stats
      const [postsRes, questionsRes, journeyRes] = await Promise.all([
        supabase.from('posts').select('id', { count: 'exact' }).eq('user_id', userId).eq('is_deleted', false),
        supabase.from('questions').select('id', { count: 'exact' }).eq('user_id', userId),
        supabase.from('journey_posts').select('id', { count: 'exact' }).eq('user_id', userId)
      ]);

      setStats({
        posts: postsRes.count || 0,
        questions: questionsRes.count || 0,
        journey: journeyRes.count || 0
      });

      // 3. Fetch Posts
      const { data: postsData } = await supabase
        .from('posts')
        .select('*, profiles(*)')
        .eq('user_id', userId)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false });
      setPosts(postsData || []);

      // 4. Fetch Journey
      const { data: journeyData } = await supabase
        .from('journey_posts')
        .select('*')
        .eq('user_id', userId)
        .order('milestone_date', { ascending: false });
      setJourneyEntries(journeyData || []);

    } catch (error) {
      console.error('Error fetching profile data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId, isSelf]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleEditProfile = () => {
    navigation.navigate('EditProfile');
  };

  const handleNotifications = () => {
    navigation.navigate('Notifications');
  };

  const handleMessage = () => {
    if (profile) {
      navigation.navigate('Conversation', { targetUserId: userId, otherProfile: profile });
    }
  };

  const renderHeader = () => {
    if (!profile) return null;
    const avatarUrl = `https://api.dicebear.com/7.x/${profile.avatar_style || 'adventurer'}/svg?seed=${profile.avatar_seed || profile.username}`;

    return (
      <View style={styles.headerContainer}>
        <View style={styles.topActions}>
          {isSelf && (
            <TouchableOpacity onPress={handleNotifications} style={[styles.iconButton, { backgroundColor: colors.surface, marginRight: 10 }]}>
              <Feather name="bell" size={18} color={colors.text} />
            </TouchableOpacity>
          )}
          {isSelf ? (
            <TouchableOpacity onPress={handleEditProfile} style={[styles.iconButton, { backgroundColor: colors.surface }]}>
              <Feather name="edit-2" size={18} color={colors.text} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={handleMessage} style={[styles.iconButton, { backgroundColor: colors.primary }]}>
              <Feather name="message-circle" size={18} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.profileInfo}>
          <View style={[styles.avatarFrame, { borderColor: colors.primary }]}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </View>
          <Text style={[styles.username, { color: colors.text }]}>@{profile.username}</Text>
          
          <View style={[styles.roleBadge, { backgroundColor: colors.primary + '20' }]}>
            <Text style={[styles.roleText, { color: colors.primary }]}>
              {profile.role?.toUpperCase() || 'STUDENT'}
            </Text>
          </View>

          {profile.bio && (
            <Text style={[styles.bio, { color: colors.textMuted }]}>{profile.bio}</Text>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.posts}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Posts</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.questions}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Q&A</Text>
            </View>
            <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: colors.text }]}>{stats.journey}</Text>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>Journey</Text>
            </View>
          </View>
        </View>

        <View style={[styles.tabContainer, { borderBottomColor: colors.border }]}>
          <TouchableOpacity 
            onPress={() => setActiveTab('posts')}
            style={[styles.tab, activeTab === 'posts' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'posts' ? colors.primary : colors.textMuted }]}>Posts</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setActiveTab('journey')}
            style={[styles.tab, activeTab === 'journey' && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
          >
            <Text style={[styles.tabText, { color: activeTab === 'journey' ? colors.primary : colors.textMuted }]}>Journey</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={activeTab === 'posts' ? posts : journeyEntries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          activeTab === 'posts' 
            ? <PostCard post={item} onPress={() => navigation.navigate('PostDetail', { post: item })} />
            : <JourneyCard item={item} />
        )}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fetchData()} tintColor={colors.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={{ color: colors.textMuted }}>
              {activeTab === 'posts' ? 'No posts yet.' : 'No journey milestones yet.'}
            </Text>
            {isSelf && (
              <TouchableOpacity 
                style={[styles.addButton, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate(activeTab === 'posts' ? 'Post' : 'AddJourney')}
              >
                <Text style={styles.addButtonText}>Add One</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerContainer: {
    paddingTop: 20,
  },
  topActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    position: 'absolute',
    top: 20,
    right: 0,
    zIndex: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  profileInfo: {
    alignItems: 'center',
    paddingHorizontal: 30,
    marginBottom: 30,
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
  username: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  roleText: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  bio: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 40,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  addButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  addButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
});
