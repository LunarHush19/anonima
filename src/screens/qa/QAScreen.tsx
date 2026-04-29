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
import { Question, Profile } from '../../types';
import { Feather } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { MainStackParamList } from '../../navigation/MainNavigator';

type QuestionWithProfile = Question & { profiles: Profile };
type QAFilter = 'all' | 'unresolved' | 'resolved' | 'my';
type QATag = 'All' | 'Career' | 'Academic' | 'Life' | 'Mental Health' | 'College' | 'General';

export const QAScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<StackNavigationProp<MainStackParamList>>();
  
  const [questions, setQuestions] = useState<QuestionWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<QAFilter>('all');
  const [activeTag, setActiveTag] = useState<QATag>('All');

  const fetchQuestions = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    let query = supabase
      .from('questions')
      .select('*, profiles(*)')
      .order('created_at', { ascending: false });

    if (filter === 'unresolved') query = query.eq('is_resolved', false);
    if (filter === 'resolved') query = query.eq('is_resolved', true);
    if (filter === 'my' && user) query = query.eq('user_id', user.id);
    
    if (activeTag !== 'All') query = query.eq('tag', activeTag.toLowerCase());

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching questions:', error);
    } else {
      setQuestions(data as QuestionWithProfile[]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [filter, activeTag, user]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const renderFilterTab = (type: QAFilter, label: string) => (
    <TouchableOpacity 
      onPress={() => setFilter(type)}
      style={[styles.filterTab, filter === type && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]}
    >
      <Text style={[styles.filterLabel, { color: filter === type ? colors.primary : colors.textMuted }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderTagChip = (tag: QATag) => (
    <TouchableOpacity 
      onPress={() => setActiveTag(tag)}
      style={[
        styles.tagChip, 
        { backgroundColor: activeTag === tag ? colors.primary : colors.surface, borderColor: colors.border }
      ]}
    >
      <Text style={[styles.tagText, { color: activeTag === tag ? '#FFF' : colors.text }]}>
        {tag}
      </Text>
    </TouchableOpacity>
  );

  const renderQuestion = ({ item }: { item: QuestionWithProfile }) => (
    <TouchableOpacity 
      onPress={() => navigation.navigate('QuestionDetail', { question: item })}
      style={[styles.qCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.qHeader}>
        <View style={[styles.tagBadge, { backgroundColor: colors.background }]}>
          <Text style={[styles.tagBadgeText, { color: colors.primary }]}>{item.tag}</Text>
        </View>
        {item.is_resolved && (
          <View style={[styles.resolvedBadge, { backgroundColor: colors.success }]}>
            <Feather name="check" size={10} color="#FFF" />
            <Text style={styles.resolvedText}>Resolved</Text>
          </View>
        )}
      </View>
      
      <Text style={[styles.qTitle, { color: colors.text }]}>{item.title}</Text>
      
      <View style={styles.qFooter}>
        <View style={styles.qAsker}>
          <Text style={[styles.askerName, { color: colors.textMuted }]}>by @{item.profiles.username}</Text>
          <Text style={[styles.qTime, { color: colors.textMuted }]}> • {formatDistanceToNow(new Date(item.created_at))} ago</Text>
        </View>
        <View style={styles.qStats}>
          <Feather name="message-square" size={14} color={colors.textMuted} />
          <Text style={[styles.qStatText, { color: colors.textMuted }]}>{item.answer_count}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        {renderFilterTab('all', 'All')}
        {renderFilterTab('unresolved', 'Unresolved')}
        {renderFilterTab('resolved', 'Resolved')}
        {renderFilterTab('my', 'My Questions')}
      </View>

      <View style={styles.tagScrollContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={['All', 'Career', 'Academic', 'Life', 'Mental Health', 'College', 'General']}
          renderItem={({ item }) => renderTagChip(item as QATag)}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.tagList}
        />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={questions}
          keyExtractor={(item) => item.id}
          renderItem={renderQuestion}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchQuestions(true)} tintColor={colors.primary} />
          }
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={{ color: colors.textMuted }}>No questions found in this category.</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => navigation.navigate('AskQuestion')}
      >
        <Feather name="plus" size={24} color="#FFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  filterTab: {
    paddingVertical: 12,
    marginRight: 20,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  tagScrollContainer: {
    paddingVertical: 12,
  },
  tagList: {
    paddingHorizontal: 16,
  },
  tagChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
  },
  listContent: {
    padding: 16,
  },
  qCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  qHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  resolvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  resolvedText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  qTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    lineHeight: 22,
    marginBottom: 12,
  },
  qFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qAsker: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  askerName: {
    fontSize: 12,
  },
  qTime: {
    fontSize: 12,
  },
  qStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qStatText: {
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  emptyState: {
    marginTop: 60,
    alignItems: 'center',
  },
});
