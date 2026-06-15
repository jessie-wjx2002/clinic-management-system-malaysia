import { supabase, usernameToEmail } from '../lib/supabase';
import type { UserProfile } from '../types/database';

export async function signInWithUsernamePin(username: string, pin: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password: pin,
  });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  const { data: sessionData } = await supabase.auth.getUser();
  if (!sessionData.user) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('auth_user_id', sessionData.user.id)
    .eq('active', true)
    .single();
  if (error) throw error;
  return data;
}
