export interface MissionItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
  category: 'daily' | 'weekly' | 'career';
}

export const INITIAL_MISSIONS: MissionItem[] = [
  {
    id: 'dast_chin',
    title: 'دست‌چین',
    description: '۲۰ تریک در بازی‌های حکم برنده شو',
    current: 6,
    target: 20,
    rewardCoins: 1000,
    rewardXp: 80,
    claimed: false,
    category: 'daily',
  },
  {
    id: 'dast_be_dast',
    title: 'دست به دست',
    description: '۱۰ دست کامل بازی حکم را به پایان برسان',
    current: 3,
    target: 10,
    rewardCoins: 1500,
    rewardXp: 120,
    claimed: false,
    category: 'daily',
  },
  {
    id: 'hokm_dorost',
    title: 'حکم درست',
    description: '۲ دست را در نقش حاکم برنده شو',
    current: 2,
    target: 2,
    rewardCoins: 800,
    rewardXp: 60,
    claimed: false,
    category: 'daily',
  },
  {
    id: 'kot_master',
    title: 'کُت‌کننده قهار',
    description: 'حریف را یک‌بار با نتیجه ۷-۰ کُت کن',
    current: 0,
    target: 1,
    rewardCoins: 2500,
    rewardXp: 200,
    claimed: false,
    category: 'weekly',
  },
  {
    id: 'tournament_player',
    title: 'قهرمان جام',
    description: 'در ۳ تورنمنت روزانه شرکت کن',
    current: 1,
    target: 3,
    rewardCoins: 3500,
    rewardXp: 250,
    claimed: false,
    category: 'weekly',
  },
  {
    id: 'social_friend',
    title: 'هم‌میز صمیمی',
    description: 'یک بازی در اتاق خصوصی با دوستانت انجام بده',
    current: 0,
    target: 1,
    rewardCoins: 1200,
    rewardXp: 100,
    claimed: false,
    category: 'daily',
  },
];

export interface FeaturedBanner {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  gradientFrom: string;
  gradientTo: string;
  accentColor: string;
  actionRoute: 'market' | 'leaderboard' | 'tournaments' | 'home';
  ctaLabel: string;
}

export const FEATURED_BANNERS: FeaturedBanner[] = [
  {
    id: 'yalda_season',
    badge: 'فصل ۷',
    title: 'فصل جدید آغاز شد: فصل یلدا',
    subtitle: 'آیتم‌های انحصاری یلدا، قاب فانوس و میز انار در بازار منتظر توست',
    gradientFrom: '#4C1D3D',
    gradientTo: '#1A1332',
    accentColor: '#F43F5E',
    actionRoute: 'market',
    ctaLabel: 'مشاهده ویژه‌های یلدا',
  },
  {
    id: 'leaderboard_prizes',
    badge: 'جایزه هفتگی',
    title: 'جدول امتیازات حالا جایزه میده!',
    subtitle: 'به جمع ۱۰۰ بازیکن برتر فصل و هفته برس و سکه و نشان افتخار بگیر',
    gradientFrom: '#1E3A5F',
    gradientTo: '#111B33',
    accentColor: '#F6CF5D',
    actionRoute: 'leaderboard',
    ctaLabel: 'دیدن رتبه‌ها',
  },
  {
    id: 'cross_platform',
    badge: 'همه‌جا بازی کن',
    title: 'حکم مستر حالا روی آیفون و وب',
    subtitle: 'با ثبت شماره موبایل، حسابت روی اندروید، آیفون و وب همگام می‌ماند',
    gradientFrom: '#134E4A',
    gradientTo: '#0F1C2E',
    accentColor: '#10B981',
    actionRoute: 'home',
    ctaLabel: 'نصب نسخه وب (PWA)',
  },
  {
    id: 'daily_tournaments',
    badge: '۳ جام در روز',
    title: 'هر روز سه تورنمنت ساعت ۱۴، ۱۸ و ۲۳',
    subtitle: 'جام ۶۴ نفره تک‌حذفی شهرهای ایران با مدال طلا، نقره و برنز',
    gradientFrom: '#3B1D5E',
    gradientTo: '#141933',
    accentColor: '#A855F7',
    actionRoute: 'tournaments',
    ctaLabel: 'ثبت‌نام در جام',
  },
];

export interface UpcomingTournamentPreview {
  cupName: string;
  startHour: 14 | 18 | 23;
  entryTickets: number;
  minLevel: number;
  capacity: number;
  registeredCount: number;
  prizePoolCoins: number;
  secondsUntilRegistrationClose: number;
}

const TOURNAMENT_CITIES = [
  'لنگرود',
  'دیلمان',
  'مهاباد',
  'بیجار',
  'آق‌قلا',
  'بلده',
  'بیستون',
  'تفت',
  'سردشت',
  'میانه',
  'نمین',
  'بهبهان',
  'آستارا',
  'تالش',
  'رفسنجان',
  'شاهرود',
  'سیرجان',
  'طبس',
];

export function getNextTournamentPreview(now = new Date()): UpcomingTournamentPreview {
  const slots: Array<{ hour: 14 | 18 | 23; tickets: number; minLevel: number; prize: number }> = [
    { hour: 14, tickets: 4, minLevel: 1, prize: 32000 },
    { hour: 18, tickets: 6, minLevel: 3, prize: 64000 },
    { hour: 23, tickets: 10, minLevel: 5, prize: 120000 },
  ];

  const currentSecOfDay = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  let chosen = slots[0];
  let secondsUntilStart = 0;

  const upcoming = slots.find((s) => s.hour * 3600 - 900 > currentSecOfDay);
  if (upcoming) {
    chosen = upcoming;
    secondsUntilStart = upcoming.hour * 3600 - 900 - currentSecOfDay;
  } else {
    chosen = slots[0];
    secondsUntilStart = 24 * 3600 - currentSecOfDay + (chosen.hour * 3600 - 900);
  }

  const cityIndex = (now.getDate() + chosen.hour) % TOURNAMENT_CITIES.length;

  return {
    cupName: `جام ${TOURNAMENT_CITIES[cityIndex]}`,
    startHour: chosen.hour,
    entryTickets: chosen.tickets,
    minLevel: chosen.minLevel,
    capacity: 64,
    registeredCount: 41 + (now.getMinutes() % 19),
    prizePoolCoins: chosen.prize,
    secondsUntilRegistrationClose: Math.max(60, secondsUntilStart),
  };
}
