import { supabase } from './supabase';

export const getOrCreateConversation = async (currentUserId: string, otherUserId: string) => {
  // Check if conversation exists (in either order)
  const { data: existing, error: fetchError } = await supabase
    .from('conversations')
    .select('id')
    .or(`and(participant_one.eq.${currentUserId},participant_two.eq.${otherUserId}),and(participant_one.eq.${otherUserId},participant_two.eq.${currentUserId})`)
    .maybeSingle();

  if (fetchError) throw fetchError;
  if (existing) return existing.id;

  // Create new if not exists
  const { data: created, error: createError } = await supabase
    .from('conversations')
    .insert({
      participant_one: currentUserId,
      participant_two: otherUserId
    })
    .select('id')
    .single();

  if (createError) throw createError;
  return created.id;
};

export const sendMessage = async (conversationId: string, senderId: string, content: string) => {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      content
    })
    .select()
    .single();

  if (error) throw error;

  // Update conversation last message
  await supabase
    .from('conversations')
    .update({
      last_message: content,
      last_message_at: new Date().toISOString()
    })
    .eq('id', conversationId);

  return data;
};

export const getMessages = async (conversationId: string) => {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data;
};

export const markMessagesAsRead = async (conversationId: string, userId: string) => {
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', userId)
    .eq('is_read', false);

  if (error) console.error('Error marking messages as read:', error);
};
