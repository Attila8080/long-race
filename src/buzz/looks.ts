// Who the giants are: simple cartoons round a table. Change a look, bake again (see README.md), and the room has different company.
import type { Mat } from './model';
export interface Look {
  skin: number; cheek: number; lips: number; hair: number; brows: number; iris: number; lid: number; shoe: number;
  cut: 'long' | 'bob' | 'short' | 'curls'; top: Mat; sleeve?: Mat; /** below the elbow */ fore?: Mat; legs: Mat; vest?: Mat; scarf?: Mat; collar?: number; cuff?: number; glasses?: number;
  /** 1 is ordinary */ wide: number; nose: number; /** how far the eyebrows go up, in metres */ brow: number; belly?: boolean; chest?: boolean; skirt?: boolean; laugh?: boolean; hat?: boolean;
}
export const LOOKS: Look[] = [
  // at the head of the table: silver hair, navy body warmer over a snowflake jumper
  { skin: 0xeab598, cheek: 0xe59b82, lips: 0xb0645a, hair: 0xb9b4ac, brows: 0xa7a098, iris: 0x5a7fa0, lid: 0xdca386, shoe: 0x2a2624, cut: 'short', top: { c: 0xf0ece4, pat: 'knit' }, sleeve: { c: 0xf0ece4, pat: 'nordic' }, fore: { c: 0x3a4254, pat: 'fleck' }, legs: { c: 0x20242e }, vest: { c: 0x26305a, pat: 'quilt', gloss: 0.4 }, collar: 0xf0ece4, glasses: 0xb5763c, wide: 1.1, nose: 1.3, brow: 0.0, belly: true },
  // long brown hair, dusty pink top, black skirt with flowers
  { skin: 0xf3c9ac, cheek: 0xeea994, lips: 0xb85a5a, hair: 0x7a5233, brows: 0x5d3d26, iris: 0x6a5a3a, lid: 0xe6b698, shoe: 0xf0c4a6, cut: 'long', top: { c: 0xc994a4 }, legs: { c: 0x1d1c22, pat: 'flowers' }, wide: 0.9, nose: 0.95, brow: 0.006, chest: true, skirt: true, cuff: 0x2a2a30 },
  // blonde bob, dark glasses, stripes and a scarf
  { skin: 0xf1c6a8, cheek: 0xeaa48c, lips: 0xb8565a, hair: 0xdcb873, brows: 0xb08d58, iris: 0x4f7c94, lid: 0xe0b092, shoe: 0x22222a, cut: 'bob', top: { c: 0xf6f3ec, pat: 'stripes' }, legs: { c: 0x20222c }, glasses: 0x23262e, scarf: { c: 0x26262c, pat: 'fleck' }, cuff: 0xd9a441, wide: 1.0, nose: 1.0, brow: 0.008, chest: true },
  // short brown hair and a robin jumper, laughing
  { skin: 0xeebd9c, cheek: 0xe8a088, lips: 0xb8505a, hair: 0x4a3024, brows: 0x3a261c, iris: 0x5a4630, lid: 0xdda888, shoe: 0x4a4648, cut: 'bob', top: { c: 0xf3ecdc, pat: 'robins' }, sleeve: { c: 0xf3ecdc, pat: 'knit' }, fore: { c: 0xc8202a, pat: 'knit' }, legs: { c: 0x263250 }, collar: 0xf3ecdc, wide: 0.98, nose: 1.0, brow: 0.012, chest: true, laugh: true },
];
