// The rooms and the house's noises in words, for the TV's cards and the phones' alike.
import type { Room } from './house';
export const COL = ['#ff7f73', '#7fd4ff', '#ffd05e', '#7de0a0', '#ff9fd6', '#c3a6ff', '#ffb070', '#c5ec6a'];
export interface Info { name: string; /** what there is to be afraid of */ fear: string; how: [string, string][]; /** the one thing to know, on the phone */ tip: string }
export const INFO: Record<Room, Info> = {
  cellar: { name: 'The Cellar', fear: 'Nobody has changed the batteries down here.', how: [['🔦', 'Drag your torch. Rest it on something and keep still to take it'], ['🔋', 'The torch dies if you never let go. Lift your thumb to rest it'], ['🚪', 'Get out before the door slams']], tip: 'Lift your thumb to let the torch recover' },
  nursery: { name: 'The Nursery', fear: 'The dolls are facing the wall. For now.', how: [['🎵', 'Listen to the music box'], ['✋', 'When it stops, lift your thumb. They are turning round'], ['👁️', 'If they see your torch, they keep some of your money']], tip: 'When the music stops, lift your thumb!' },
  pantry: { name: 'The Pantry', fear: 'Something in here is still alive.', how: [['🫙', 'Rest your light on a jar to put your hand in'], ['💰', 'The longer you leave it there, the more you get'], ['🐍', 'If it hisses, pull out. Fast']], tip: 'Slide away or lift your thumb to pull your hand out' },
  lift: { name: 'The Lift', fear: 'It goes down. It only goes down.', how: [['🔦', 'Rest your torch on things to take them'], ['🧱', 'The walls close in with everything anybody takes'], ['🚪', 'Greed makes the door slam sooner']], tip: 'Everything anyone takes moves the walls' },
  gallery: { name: 'The Gallery', fear: 'The pictures have been talking about you.', how: [['🔦', 'Rest your torch on things to take them'], ['👂', 'The house whispers to your phone. Only yours'], ['🤥', 'One whisper in three is a lie']], tip: 'One whisper in three is a lie' },
};
/** what everybody reads when a noise is made. The same whoever made it */
export const NOISE: [string, string][] = [['👣', 'A floorboard creaks'], ['🌬️', 'Something breathes out'], ['💡', 'The lights dip'], ['💓', 'A heart is beating. Is it yours?']];
/** the buttons that make them */
export const FRIGHT = ['Creak', 'Breath', 'Lights', 'Heartbeat'];
export const TREASURE = ['goblet', 'crown', 'skull'];
export const money = (n: number) => (n < 0 ? '−£' : '£') + Math.abs(n);
