export interface ChatPhraseItem {
  id: string;
  text: string;
}

export interface ChatStickerItem {
  id: string;
  emoji: string;
  label: string;
}

export const TABLE_CHAT_PHRASES: ChatPhraseItem[] = [
  { id: 'salam', text: 'سلام' },
  { id: 'dorood', text: 'درود' },
  { id: 'khodahafez', text: 'خداحافظ' },
  { id: 'bezan_berim', text: 'بزن بریم!' },
  { id: 'damet_garm', text: 'دمت گرم یار' },
  { id: 'tak_del', text: 'تک دلمو بریدی!' },
  { id: 'kot_mobarak', text: 'کت شدنت مبارک!' },
  { id: 'hakem_kot', text: 'حاکم کتیت مبارک!' },
  { id: 'cheshm_abbas', text: 'چشم عباس آقا' },
  { id: 'ali_bood', text: 'چه دست خفنی!' },
];

export const TABLE_CHAT_STICKERS: ChatStickerItem[] = [
  { id: 'st_crown', emoji: '👑', label: 'سلطان حکم' },
  { id: 'st_fire', emoji: '🔥', label: 'آتیشی' },
  { id: 'st_clap', emoji: '👏', label: 'آفرین' },
  { id: 'st_laugh', emoji: '😂', label: 'خنده' },
  { id: 'st_cool', emoji: '😎', label: 'خونسرد' },
  { id: 'st_shock', emoji: '😱', label: 'شوک' },
  { id: 'st_tea', emoji: '☕', label: 'چای بریز' },
  { id: 'st_sword', emoji: '⚔️', label: 'بزن بریم' },
  { id: 'st_pomegranate', emoji: '🍎', label: 'یلدایی' },
];

export const BOT_REACTION_PHRASES = [
  'سلام به همگی!',
  'بزن بریم!',
  'دمت گرم!',
  'چه دستی بود!',
  'حکم منو ببین!',
  'ایول یار!',
];
