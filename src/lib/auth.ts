import { supabase } from './supabase';

export const signInWithEmail = async (email: string) => {
  const { data, error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
    },
  });
  return { data, error };
};

export const verifyOtp = async (email: string, token: string) => {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: 'email',
  });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error };
};

export const getProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  return { data, error };
};

export const checkUsernameAvailability = async (username: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('username')
    .eq('username', username.toLowerCase())
    .maybeSingle();
  
  if (error) return { available: false, error };
  return { available: !data, error: null };
};

export const createProfile = async (userId: string, username: string, displayName?: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .insert([
      { 
        id: userId, 
        username: username.toLowerCase(), 
        display_name: displayName || username,
        avatar_seed: username,
        avatar_style: 'adventurer'
      }
    ])
    .select()
    .single();
  return { data, error };
};
