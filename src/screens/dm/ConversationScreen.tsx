import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform, 
  Image,
  ActivityIndicator,
  Alert
} from 'react-native';
import { useTheme } from '../../hooks/useTheme';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { Message, Profile } from '../../types';
import { getMessages, sendMessage, markMessagesAsRead } from '../../lib/messages';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { MainStackParamList } from '../../navigation/MainNavigator';
import { Feather } from '@expo/vector-icons';

export const ConversationScreen = () => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<MainStackParamList, 'Conversation'>>();
  const { conversationId, otherProfile, targetUserId } = route.params;

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  // We might not have conversationId yet if coming from "Message this person"
  const [convId, setConvId] = useState<string | undefined>(conversationId);
  const [targetProf, setTargetProf] = useState<Profile | undefined>(otherProfile);

  const fetchInitialData = useCallback(async () => {
    try {
      let currentConvId = convId;

      // 1. If we only have targetUserId, get or create conversation
      if (!currentConvId && targetUserId && user) {
        const { data: existing, error: fetchError } = await supabase
          .from('conversations')
          .select('id')
          .or(`and(participant_one.eq.${user.id},participant_two.eq.${targetUserId}),and(participant_one.eq.${targetUserId},participant_two.eq.${user.id})`)
          .maybeSingle();
        
        if (existing) {
          currentConvId = existing.id;
        } else {
          const { data: created, error: createError } = await supabase
            .from('conversations')
            .insert({ participant_one: user.id, participant_two: targetUserId })
            .select('id')
            .single();
          currentConvId = created.id;
        }
        setConvId(currentConvId);
      }

      // 2. If we don't have otherProfile, fetch it
      if (!targetProf && targetUserId) {
        const { data } = await supabase.from('profiles').select('*').eq('id', targetUserId).single();
        setTargetProf(data);
      } else if (!targetProf && currentConvId && user) {
        const { data: conv } = await supabase
          .from('conversations')
          .select('participant_one, participant_two')
          .eq('id', currentConvId)
          .single();
        const otherId = conv.participant_one === user.id ? conv.participant_two : conv.participant_one;
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', otherId).single();
        setTargetProf(prof);
      }

      // 3. Fetch messages
      if (currentConvId) {
        const msgs = await getMessages(currentConvId);
        setMessages(msgs);
        await markMessagesAsRead(currentConvId, user!.id);
      }
    } catch (error) {
      console.error('Error loading conversation:', error);
    } finally {
      setLoading(false);
    }
  }, [convId, targetUserId, user, targetProf]);

  useEffect(() => {
    fetchInitialData();

    if (convId) {
      const channel = supabase
        .channel(`room-${convId}`)
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `conversation_id=eq.${convId}`
        }, (payload) => {
          const newMessage = payload.new as Message;
          setMessages(prev => [...prev, newMessage]);
          if (newMessage.sender_id !== user?.id) {
            markMessagesAsRead(convId, user!.id);
          }
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [convId, fetchInitialData, user]);

  const handleSend = async () => {
    if (!inputText.trim() || !user || !convId) return;

    setSending(true);
    try {
      await sendMessage(convId, user.id, inputText.trim());
      setInputText('');
    } catch (error) {
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleReport = async () => {
    if (!user || !targetProf || !convId) return;
    
    await supabase.from('reports').insert({
      reporter_id: user.id,
      reported_user_id: targetProf.id,
      report_type: 'message',
      content_id: convId,
      reason: 'Reported from chat',
      full_context: { messages, conversationId: convId },
      status: 'pending'
    });
    Alert.alert('Success', 'Report submitted. Our team will review it.');
  };

  const handleBlock = async () => {
    if (!user || !targetProf) return;
    
    const { error } = await supabase.from('blocks').insert({
      blocker_id: user.id,
      blocked_id: targetProf.id
    });

    if (error) {
      Alert.alert('Error', 'Failed to block user');
    } else {
      Alert.alert('Blocked', `You have blocked @${targetProf.username}`);
      navigation.goBack();
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.sender_id === user?.id;
    return (
      <View style={[
        styles.messageBubble, 
        isMe ? styles.myMessage : styles.theirMessage,
        { backgroundColor: isMe ? colors.primary : colors.surface }
      ]}>
        <Text style={[styles.messageText, { color: isMe ? '#FFF' : colors.text }]}>
          {item.content}
        </Text>
      </View>
    );
  };

  useEffect(() => {
    if (navigation && targetProf) {
      navigation.setOptions({
        headerShown: true,
        headerTitle: () => (
          <View style={styles.headerTitle}>
            <Image 
              source={{ uri: `https://api.dicebear.com/7.x/${targetProf.avatar_style || 'adventurer'}/svg?seed=${targetProf.avatar_seed || targetProf.username}` }} 
              style={styles.headerAvatar} 
            />
            <Text style={[styles.headerText, { color: colors.text }]}>@{targetProf.username}</Text>
          </View>
        ),
        headerRight: () => (
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleReport} style={styles.headerIcon}>
              <Feather name="flag" size={18} color={colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleBlock} style={styles.headerIcon}>
              <Feather name="slash" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>
        )
      });
    }
  }, [navigation, targetProf, colors, messages]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      <View style={[styles.inputContainer, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
        <TextInput
          style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
          placeholder="Type a message..."
          placeholderTextColor={colors.textMuted}
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <TouchableOpacity 
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
          style={[styles.sendButton, { opacity: inputText.trim() ? 1 : 0.5 }]}
        >
          {sending ? (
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  messagesList: {
    padding: 16,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
    marginBottom: 8,
  },
  myMessage: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  theirMessage: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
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
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    marginRight: 8,
  },
  headerText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerRight: {
    flexDirection: 'row',
    marginRight: 10,
  },
  headerIcon: {
    padding: 8,
  },
});
