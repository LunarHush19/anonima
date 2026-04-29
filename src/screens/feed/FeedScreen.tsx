import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  TouchableOpacity, 
  ActivityIndicator,
  Modal
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../lib/supabase';
import { Post, Profile } from '../../types';
import { PostCard } from '../../components/PostCard';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../../navigation/MainNavigator';

type PostWithProfile = Post & { profiles: Profile };
type FilterType = 'all' | 'thought' | 'quote' | 'journey';

export const FeedScreen = () => {
  const { colors } = useTheme();
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  const [posts, setPosts] = useState<PostWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const fetchPosts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    let query = supabase
      .from('posts')
      .select('*, profiles(*)')
      .eq('is_deleted', false)
      .order('created_at', { ascending: false });

    if (activeFilter !== 'all') {
      query = query.eq('post_type', activeFilter);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching posts:', error);
    } else {
      setPosts(data as PostWithProfile[]);
    }

    setLoading(false);
    setRefreshing(false);
  }, [activeFilter]);

  useEffect(() => {
    fetchPosts();

    // Set up Realtime subscription
    const subscription = supabase
      .channel('public:posts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, async (payload) => {
        // Fetch the full post with profile info for the new post
        const { data } = await supabase
          .from('posts')
          .select('*, profiles(*)')
          .eq('id', payload.new.id)
          .single();
        
        if (data) {
          setPosts(prev => [data as PostWithProfile, ...prev]);
        }
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchPosts]);

  const handleReport = (postId: string) => {
    setSelectedPostId(postId);
    setReportModalVisible(true);
  };

  const submitReport = async (reason: string) => {
    if (!selectedPostId) return;
    
    // In a real app, we'd get the reporter_id from useAuth()
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const postToReport = posts.find(p => p.id === selectedPostId);
    
    await supabase.from('reports').insert({
      reporter_id: user.id,
      reported_user_id: postToReport?.user_id,
      report_type: 'post',
      content_id: selectedPostId,
      reason,
      full_context: postToReport,
      status: 'pending'
    });

    setReportModalVisible(false);
    alert('Report submitted. Our team will review it.');
  };

  const renderFilterTab = (type: FilterType, label: string) => (
    <TouchableOpacity 
      onPress={() => setActiveFilter(type)}
      style={[
        styles.filterTab, 
        activeFilter === type && { backgroundColor: colors.primary }
      ]}
    >
      <Text style={[
        styles.filterLabel, 
        { color: activeFilter === type ? '#FFF' : colors.textMuted }
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Filter Tabs */}
      <View style={[styles.filterBar, { borderBottomColor: colors.border }]}>
        {renderFilterTab('all', 'All')}
        {renderFilterTab('thought', 'Thoughts')}
        {renderFilterTab('quote', 'Quotes')}
        {renderFilterTab('journey', 'Journey')}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <PostCard 
              post={item} 
              onPress={() => navigation.navigate('PostDetail', { post: item })}
              onDelete={(id) => setPosts(prev => prev.filter(p => p.id !== id))}
              onReport={handleReport}
            />
          )}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchPosts(true)} tintColor={colors.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                No posts yet. Be the first to share something.
              </Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
        />
      )}

      {/* Report Modal */}
      <Modal visible={reportModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Why are you reporting this?</Text>
            {['Harassment', 'Hate speech', 'Spam', 'Inappropriate content'].map((reason) => (
              <TouchableOpacity 
                key={reason} 
                onPress={() => submitReport(reason)}
                style={[styles.reportOption, { borderBottomColor: colors.border }]}
              >
                <Text style={{ color: colors.text }}>{reason}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity 
              onPress={() => setReportModalVisible(false)}
              style={styles.cancelReport}
            >
              <Text style={{ color: colors.danger }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyState: {
    marginTop: 100,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  reportOption: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  cancelReport: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
  },
});
