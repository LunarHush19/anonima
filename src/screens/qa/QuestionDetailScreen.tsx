import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  TextInput, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Question, Profile, Answer } from '../../types';
import { Feather } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/MainNavigator';

type AnswerWithProfile = Answer & { profiles: Profile };

export const QuestionDetailScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const route = useRoute<RouteProp<MainStackParamList, 'QuestionDetail'>>();
  const navigation = useNavigation<any>();
  const { question: initialQuestion } = route.params;

  const [question, setQuestion] = useState(initialQuestion);
  const [answers, setAnswers] = useState<AnswerWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [answerText, setAnswerText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAnswers = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('answers')
      .select('*, profiles(*)')
      .eq('question_id', question.id)
      .order('is_best_answer', { ascending: false })
      .order('upvote_count', { ascending: false });

    if (error) {
      console.error('Error fetching answers:', error);
    } else {
      setAnswers(data as AnswerWithProfile[]);
    }
    setLoading(false);
  }, [question.id]);

  useEffect(() => {
    fetchAnswers();
  }, [fetchAnswers]);

  const handleResolve = async () => {
    const { error } = await supabase
      .from('questions')
      .update({ is_resolved: true })
      .eq('id', question.id);

    if (error) {
      Alert.alert('Error', 'Failed to resolve question');
    } else {
      setQuestion(prev => ({ ...prev, is_resolved: true }));
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answerText.trim() || !user) return;

    setSubmitting(true);
    const { data, error } = await supabase
      .from('answers')
      .insert({
        question_id: question.id,
        user_id: user.id,
        content: answerText.trim()
      })
      .select('*, profiles(*)')
      .single();

    if (error) {
      Alert.alert('Error', 'Failed to post answer');
    } else {
      setAnswers(prev => [...prev, data as AnswerWithProfile]);
      setAnswerText('');
      // Increment answer_count in DB (handled by trigger ideally, but let's update local state)
      setQuestion(prev => ({ ...prev, answer_count: prev.answer_count + 1 }));
    }
    setSubmitting(false);
  };

  const markAsBestAnswer = async (answerId: string) => {
    // 1. Mark answer as best
    const { error: ansError } = await supabase
      .from('answers')
      .update({ is_best_answer: true })
      .eq('id', answerId);

    if (ansError) {
      Alert.alert('Error', 'Failed to mark best answer');
      return;
    }

    // 2. Resolve question
    await supabase
      .from('questions')
      .update({ is_resolved: true })
      .eq('id', question.id);

    setQuestion(prev => ({ ...prev, is_resolved: true }));
    fetchAnswers(); // Refresh to show badge and pinned state
  };

  const handleUpvote = async (answerId: string, currentCount: number) => {
    // In a real app, we'd have an upvotes table to prevent double upvoting
    // For now, we'll just increment the count
    const { error } = await supabase
      .from('answers')
      .update({ upvote_count: currentCount + 1 })
      .eq('id', answerId);

    if (!error) {
      setAnswers(prev => prev.map(a => a.id === answerId ? { ...a, upvote_count: a.upvote_count + 1 } : a));
    }
  };

  const renderAnswer = ({ item }: { item: AnswerWithProfile }) => {
    const isAuthor = user?.id === question.user_id;
    const avatarUrl = `https://api.dicebear.com/7.x/${item.profiles.avatar_style || 'adventurer'}/svg?seed=${item.profiles.avatar_seed || item.profiles.username}`;

    return (
      <View style={[styles.answerCard, { backgroundColor: colors.surface, borderColor: item.is_best_answer ? colors.primary : colors.border }]}>
        <View style={styles.answerHeader}>
          <View style={styles.userInfo}>
            <View style={[styles.avatarContainer, { backgroundColor: colors.background }]}>
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            </View>
            <View>
              <Text style={[styles.username, { color: colors.text }]}>@{item.profiles.username}</Text>
              <Text style={[styles.time, { color: colors.textMuted }]}>{formatDistanceToNow(new Date(item.created_at))} ago</Text>
            </View>
          </View>
          {item.is_best_answer && (
            <View style={[styles.bestBadge, { backgroundColor: colors.primary }]}>
              <Feather name="star" size={10} color="#FFF" />
              <Text style={styles.bestText}>Best Answer</Text>
            </View>
          )}
        </View>

        <Text style={[styles.answerContent, { color: colors.text }]}>{item.content}</Text>

        <View style={styles.answerFooter}>
          <TouchableOpacity 
            onPress={() => handleUpvote(item.id, item.upvote_count)}
            style={[styles.upvoteButton, { backgroundColor: colors.background }]}
          >
            <Feather name="arrow-up" size={16} color={colors.primary} />
            <Text style={[styles.upvoteText, { color: colors.text }]}>{item.upvote_count}</Text>
          </TouchableOpacity>

          {isAuthor && !question.is_resolved && !item.is_best_answer && (
            <TouchableOpacity 
              onPress={() => markAsBestAnswer(item.id)}
              style={styles.markBestButton}
            >
              <Text style={{ color: colors.primary, fontSize: 12, fontWeight: 'bold' }}>Mark as Best</Text>
            </TouchableOpacity>
          )}
        </View>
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
        data={answers}
        keyExtractor={(item) => item.id}
        renderItem={renderAnswer}
        ListHeaderComponent={
          <View style={styles.questionSection}>
            <View style={styles.qHeader}>
              <View style={[styles.tagBadge, { backgroundColor: colors.surface }]}>
                <Text style={{ color: colors.primary, fontSize: 10, fontWeight: 'bold' }}>{question.tag?.toUpperCase()}</Text>
              </View>
              {question.is_resolved && (
                <View style={[styles.resolvedBadge, { backgroundColor: colors.success }]}>
                  <Text style={styles.resolvedText}>RESOLVED</Text>
                </View>
              )}
            </View>
            
            <Text style={[styles.qTitle, { color: colors.text }]}>{question.title}</Text>
            {question.body && <Text style={[styles.qBody, { color: colors.text }]}>{question.body}</Text>}
            
            <View style={styles.qFooter}>
              <Text style={[styles.qInfo, { color: colors.textMuted }]}>
                Asked by @{question.profiles.username} • {formatDistanceToNow(new Date(question.created_at))} ago
              </Text>
              {user?.id === question.user_id && !question.is_resolved && (
                <TouchableOpacity onPress={handleResolve} style={[styles.resolveButton, { borderColor: colors.success }]}>
                  <Text style={{ color: colors.success, fontSize: 12, fontWeight: 'bold' }}>Mark Resolved</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.answersTitle, { color: colors.text }]}>Answers ({question.answer_count})</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={{ color: colors.textMuted }}>No answers yet. Be the first to help!</Text>
            </View>
          ) : <ActivityIndicator style={{ marginTop: 20 }} color={colors.primary} />
        }
      />

      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          placeholder="Type your answer..."
          placeholderTextColor={colors.textMuted}
          value={answerText}
          onChangeText={setAnswerText}
          multiline
        />
        <TouchableOpacity 
          onPress={handleSubmitAnswer}
          disabled={!answerText.trim() || submitting}
          style={[styles.sendButton, { opacity: answerText.trim() ? 1 : 0.5 }]}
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
  listContent: { paddingBottom: 20 },
  questionSection: {
    padding: 20,
  },
  qHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tagBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  resolvedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  resolvedText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  qTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    lineHeight: 30,
    marginBottom: 12,
  },
  qBody: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  qFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qInfo: {
    fontSize: 12,
  },
  resolveButton: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
  answersTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  answerCard: {
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  answerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 24,
    height: 24,
  },
  username: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  time: {
    fontSize: 11,
  },
  bestBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bestText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  answerContent: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  answerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  upvoteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  upvoteText: {
    fontSize: 13,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  markBestButton: {
    padding: 8,
  },
  emptyState: {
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
