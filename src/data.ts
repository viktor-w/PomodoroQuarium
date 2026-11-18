import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { DecorColor, DecorType } from './art';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const backend = url && key ? createClient(url, key, {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
}) : null;

export const collectionNames: Record<string, string> = {
  'tropical-reef': 'Tropical Reef', freshwater: 'Freshwater', 'sharks-rays': 'Sharks & Rays',
  'deep-sea': 'Deep Sea', jellyfish: 'Jellyfish', crustaceans: 'Crustaceans',
  mollusks: 'Mollusks', 'marine-invertebrates': 'Marine Invertebrates',
};
export const tankCategories = ['School', 'Work', 'Personal'];
export const rarities = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const ranges = ['5–24 min', '25–44 min', '45–89 min', '90–179 min', '180+ min'];
export function tier(minutes: number) {
  return [25, 45, 90, 180].filter(threshold => minutes >= threshold).length;
}

export type Decoration = { id: string; type: DecorType; color: DecorColor; x: number; y: number };
export type Tank = { slot: number; name: string; collection: string; decorations: Decoration[]; maintained_at: string };
export type Profile = { id: string; username: string; display_name: string; show_aquarium: boolean; show_details: boolean; coins: number };
export type Catch = { session_id: string; species: string; collection: string; rarity: string; value: number; disposition: 'pending' | 'kept' | 'exchanged'; visible: boolean };
export type FocusRecord = { id: string; tank: number; task: string; notes: string; minutes: number; completed_at: string; event_id: string | null; catches: Catch | null };
export type Friend = { id: string; username: string; display_name: string; state: 'friend' | 'incoming' | 'sent' };
export type FocusEvent = {
  id: string; host: string; guest: string; title: string; kind: 'shared' | 'challenge'; minutes: number; starts_at: string;
  status: 'invited' | 'accepted' | 'declined' | 'complete'; host_seconds: number; guest_seconds: number;
  host_finished: boolean; guest_finished: boolean; winner: string | null;
};
export type Resident = {
  id: string; tank: number; species: string; collection: string; rarity: string;
  task?: string; notes?: string; minutes?: number; completed_at?: string;
};
export type Visit = { tanks: Tank[]; fish: Resident[] };

export function unwrap<T>(response: { data: T; error: { message: string } | null }): T {
  if (response.error) throw new Error(response.error.message);
  return response.data;
}
