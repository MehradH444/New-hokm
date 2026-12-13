import type {
  BracketMatch,
  BracketSlot,
  ChampionHistoryItem,
  DailyTournament,
  MedalLeaderboardEntry,
  TournamentParticipant,
} from './types.js';

const IRAN_CITIES = [
  'لنگرود', 'دیلمان', 'مهاباد', 'بیجار', 'آق‌قلا', 'بلده', 'بیستون', 'تفت',
  'سردشت', 'میانه', 'نمین', 'بهبهان', 'فریدون‌شهر', 'دلیجان', 'آستارا', 'تالش',
  'رفسنجان', 'شاهرود', 'قم', 'سیرجان', 'برازجان', 'طبس', 'میناب', 'خوانسار',
  'لاهیجان', 'نیشابور', 'کاشان', 'دامغان',
];

const BOT_POOL = [
  'رستم دستان', 'سهراب', 'تهمینه', 'گردآفرید', 'آرش کمانگیر', 'کاوه آهنگر',
  'سیاوش', 'رودابه', 'زال', 'اسفندیار', 'بابک خرمدین', 'سورنا', 'آتوسا',
  'پوراندخت', 'شاپور', 'داریوش', 'کوروش', 'فردوسی', 'امیرکبیر', 'نادرشاه',
  'بهرام گور', 'آپرانیک', 'شاه عباس', 'ناخدای لنج', 'بانوی قشقایی', 'بانوی بلوچ',
  'کاشی‌کار', 'اسب‌دار ترکمن', 'بافنده کرمان', 'چوگان‌باز', 'حکیم توس', 'پهلوان اکبر',
  'درویش شب', 'ستاره‌شناس', 'شمشیرزن', 'کماندار', 'نوازنده دف', 'شاعر شیراز',
  'وزیر اعظم', 'گارد سلطنتی', 'تک‌خال طلایی', 'شیر پارسه', 'سیمرغ', 'پادشاه یلدا',
];

const DAILY_SLOTS: Array<{
  hour: 14 | 18 | 23;
  tickets: number;
  minLevel: number;
  prizePool: number;
}> = [
  { hour: 14, tickets: 4, minLevel: 1, prizePool: 32000 },
  { hour: 18, tickets: 6, minLevel: 3, prizePool: 64000 },
  { hour: 23, tickets: 10, minLevel: 5, prizePool: 120000 },
];

export class TournamentManager {
  private tournaments: Map<string, DailyTournament> = new Map();
  private champions: ChampionHistoryItem[] = [];
  private medalStore: Map<string, Omit<MedalLeaderboardEntry, 'rank'>> = new Map();

  constructor() {
    this.seedDailyTournaments();
    this.seedChampionsAndMedals();
  }

  private seedDailyTournaments(): void {
    const now = Date.now();
    const daySeed = Math.floor(now / 86400000);

    DAILY_SLOTS.forEach((slot, idx) => {
      const city = IRAN_CITIES[(daySeed * 3 + idx) % IRAN_CITIES.length];
      const id = `cup_${daySeed}_${slot.hour}`;

      // برای قابلیت تست فوری چرخه کامل: جام اول در حالت ثبت‌نام، جام دوم در حالت ثبت حضور (Check-in)، جام سوم در حالت زنده
      const status = idx === 0 ? 'registering' : idx === 1 ? 'checkin' : 'live';
      const offsetMs =
        idx === 0 ? 45 * 60 * 1000 : idx === 1 ? 8 * 60 * 1000 : -10 * 60 * 1000;
      const scheduledAt = now + offsetMs;
      const regClosesAt = scheduledAt - 15 * 60 * 1000;
      const checkinOpensAt = scheduledAt - 15 * 60 * 1000;

      const botCount = idx === 0 ? 46 : idx === 1 ? 57 : 60;
      const participants = this.createBotParticipants(id, botCount, slot.minLevel, status !== 'registering');

      const tournament: DailyTournament = {
        id,
        cupName: `جام ${city}`,
        cityName: city,
        startHour: slot.hour,
        scheduledAt,
        regClosesAt: idx === 0 ? now + 30 * 60 * 1000 : regClosesAt,
        checkinOpensAt,
        capacity: 64,
        entryTickets: slot.tickets,
        minLevel: slot.minLevel,
        prizePoolCoins: slot.prizePool,
        status,
        participants,
        currentRound: 1,
        bracket: [],
        championName: null,
        silverName: null,
        bronzeName: null,
      };

      if (status === 'live') {
        tournament.bracket = this.buildSingleEliminationBracket(tournament.participants);
      }

      this.tournaments.set(id, tournament);
    });
  }

  private createBotParticipants(
    cupId: string,
    count: number,
    minLevel: number,
    markCheckedIn: boolean
  ): TournamentParticipant[] {
    const list: TournamentParticipant[] = [];
    for (let i = 0; i < count; i++) {
      const baseName = BOT_POOL[i % BOT_POOL.length];
      const suffix = i >= BOT_POOL.length ? ` ${i - BOT_POOL.length + 2}` : '';
      list.push({
        userId: `tbot_${cupId}_${i}`,
        username: `${baseName}${suffix}`,
        level: minLevel + (i % 18),
        isVip: i % 4 === 0,
        avatarId: i % 3 === 0 ? 'rostam' : i % 3 === 1 ? 'tahmineh' : 'kaveh',
        isBot: true,
        // ۹۰٪ ربات‌ها ثبت حضور می‌کنند و ۱۰٪ غایب می‌شوند (برای نمایش واقعی صعود با غیبت حریف)
        checkedIn: markCheckedIn ? i % 10 !== 9 : false,
      });
    }
    return list;
  }

  private seedChampionsAndMedals(): void {
    this.champions = [
      {
        id: 'hist_1',
        cupName: 'جام لنگرود',
        startHour: 23,
        jalaliDate: '۱۴۰۵/۰۹/۲۱',
        totalPrizeCoins: 120000,
        playerCount: 64,
        goldWinner: 'کاوه آهنگر',
        silverWinner: 'گردآفرید',
        bronzeWinner: 'رستم دستان',
      },
      {
        id: 'hist_2',
        cupName: 'جام دیلمان',
        startHour: 18,
        jalaliDate: '۱۴۰۵/۰۹/۲۱',
        totalPrizeCoins: 64000,
        playerCount: 64,
        goldWinner: 'آرش کمانگیر',
        silverWinner: 'تهمینه',
        bronzeWinner: 'سیاوش',
      },
      {
        id: 'hist_3',
        cupName: 'جام مهاباد',
        startHour: 14,
        jalaliDate: '۱۴۰۵/۰۹/۲۱',
        totalPrizeCoins: 32000,
        playerCount: 58,
        goldWinner: 'زال دستان',
        silverWinner: 'سهراب',
        bronzeWinner: 'آتوسا',
      },
      {
        id: 'hist_4',
        cupName: 'جام بیستون',
        startHour: 23,
        jalaliDate: '۱۴۰۵/۰۹/۲۰',
        totalPrizeCoins: 120000,
        playerCount: 64,
        goldWinner: 'کاوه آهنگر',
        silverWinner: 'بابک خرمدین',
        bronzeWinner: 'سورنا',
      },
      {
        id: 'hist_5',
        cupName: 'جام تفت',
        startHour: 18,
        jalaliDate: '۱۴۰۵/۰۹/۲۰',
        totalPrizeCoins: 64000,
        playerCount: 62,
        goldWinner: 'گردآفرید',
        silverWinner: 'رستم دستان',
        bronzeWinner: 'پوراندخت',
      },
      {
        id: 'hist_6',
        cupName: 'جام آستارا',
        startHour: 14,
        jalaliDate: '۱۴۰۵/۰۹/۱۹',
        totalPrizeCoins: 32000,
        playerCount: 64,
        goldWinner: 'آرش کمانگیر',
        silverWinner: 'کاوه آهنگر',
        bronzeWinner: 'شاپور',
      },
    ];

    const initialMedalists: Array<Omit<MedalLeaderboardEntry, 'rank'>> = [
      { userId: 'm_1', username: 'کاوه آهنگر', level: 24, isVip: true, avatarId: 'kaveh', gold: 9, silver: 4, bronze: 3 },
      { userId: 'm_2', username: 'آرش کمانگیر', level: 21, isVip: true, avatarId: 'rostam', gold: 7, silver: 5, bronze: 2 },
      { userId: 'm_3', username: 'گردآفرید', level: 19, isVip: true, avatarId: 'gordafarid', gold: 7, silver: 5, bronze: 2 },
      { userId: 'm_4', username: 'زال دستان', level: 22, isVip: true, avatarId: 'hakem', gold: 6, silver: 3, bronze: 6 },
      { userId: 'm_5', username: 'رستم دستان', level: 18, isVip: true, avatarId: 'rostam', gold: 5, silver: 6, bronze: 4 },
      { userId: 'm_6', username: 'تهمینه', level: 15, isVip: false, avatarId: 'tahmineh', gold: 4, silver: 4, bronze: 5 },
      { userId: 'm_7', username: 'بابک خرمدین', level: 17, isVip: true, avatarId: 'kaveh', gold: 4, silver: 2, bronze: 3 },
      { userId: 'm_8', username: 'سیاوش', level: 13, isVip: false, avatarId: 'siavash', gold: 3, silver: 3, bronze: 4 },
      { userId: 'm_9', username: 'سهراب', level: 12, isVip: false, avatarId: 'sohrab', gold: 2, silver: 4, bronze: 2 },
      { userId: 'm_10', username: 'آتوسا', level: 14, isVip: false, avatarId: 'gordafarid', gold: 2, silver: 1, bronze: 5 },
    ];

    for (const m of initialMedalists) {
      this.medalStore.set(m.userId, m);
    }
  }

  /** ساخت جدول کامل ۶۴ نفره تک‌حذفی (۳۲ مسابقه دور اول + پشتیبانی از Bye و غیبت حریف) */
  public buildSingleEliminationBracket(participants: TournamentParticipant[]): BracketMatch[] {
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    // اگر کاربر واقعی وجود دارد، در مسابقه اول قرارش می‌دهیم تا پیدا کردنش در جدول بسیار ساده باشد
    const humanIdx = shuffled.findIndex((p) => !p.isBot);
    if (humanIdx > 0) {
      const [human] = shuffled.splice(humanIdx, 1);
      shuffled.unshift(human);
    }

    const padded: Array<BracketSlot | null> = Array.from({ length: 64 }, (_, i) => {
      const p = shuffled[i];
      if (!p) return null;
      return {
        userId: p.userId,
        username: p.username,
        level: p.level,
        isBot: p.isBot,
        checkedIn: p.checkedIn,
      };
    });

    const matches: BracketMatch[] = [];

    // دور ۱: ۳۲ مسابقه (۶۴ نفر)
    for (let i = 0; i < 32; i++) {
      const a = padded[i * 2];
      const b = padded[i * 2 + 1];
      let isBye = false;
      let winnerSide: 'A' | 'B' | null = null;
      let winReason: BracketMatch['winReason'];
      let status: BracketMatch['status'] = 'ready';

      if (a && !b) {
        isBye = true;
        winnerSide = 'A';
        winReason = 'bye';
        status = 'finished';
      } else if (!a && b) {
        isBye = true;
        winnerSide = 'B';
        winReason = 'bye';
        status = 'finished';
      } else if (!a && !b) {
        isBye = true;
        status = 'finished';
      } else if (a && b) {
        // بررسی غیبت حریف (Check-in نکردن)
        if (a.checkedIn && !b.checkedIn) {
          winnerSide = 'A';
          winReason = 'forfeit';
          status = 'finished';
        } else if (!a.checkedIn && b.checkedIn) {
          winnerSide = 'B';
          winReason = 'forfeit';
          status = 'finished';
        } else {
          status = 'live';
        }
      }

      matches.push({
        id: `r1_m${i}`,
        round: 1,
        matchIndex: i,
        playerA: a,
        playerB: b,
        isBye,
        winnerSide,
        winReason,
        scoreA: winnerSide === 'A' ? 3 : 0,
        scoreB: winnerSide === 'B' ? 3 : 0,
        status,
      });
    }

    // دور ۲ تا ۶ (۱۶، ۸، ۴، ۲ و ۱ فینال)
    const roundSizes: Array<{ round: 2 | 3 | 4 | 5 | 6; count: number }> = [
      { round: 2, count: 16 },
      { round: 3, count: 8 },
      { round: 4, count: 4 },
      { round: 5, count: 2 },
      { round: 6, count: 1 },
    ];

    for (const rs of roundSizes) {
      for (let i = 0; i < rs.count; i++) {
        matches.push({
          id: `r${rs.round}_m${i}`,
          round: rs.round,
          matchIndex: i,
          playerA: null,
          playerB: null,
          isBye: false,
          winnerSide: null,
          scoreA: 0,
          scoreB: 0,
          status: 'pending',
        });
      }
    }

    // انتقال برندگان Bye و Forfeit دور ۱ به جایگاه دور ۲
    this.propagateFinishedToNextRound(matches, 1);
    return matches;
  }

  private propagateFinishedToNextRound(matches: BracketMatch[], round: 1 | 2 | 3 | 4 | 5): void {
    const nextRound = (round + 1) as 2 | 3 | 4 | 5 | 6;
    const currentMatches = matches.filter((m) => m.round === round);

    for (const m of currentMatches) {
      if (m.status !== 'finished' || !m.winnerSide) continue;
      const winner = m.winnerSide === 'A' ? m.playerA : m.playerB;
      if (!winner) continue;

      const targetIndex = Math.floor(m.matchIndex / 2);
      const targetMatch = matches.find(
        (nm) => nm.round === nextRound && nm.matchIndex === targetIndex
      );
      if (!targetMatch) continue;

      if (m.matchIndex % 2 === 0) {
        targetMatch.playerA = winner;
      } else {
        targetMatch.playerB = winner;
      }

      if (targetMatch.playerA && targetMatch.playerB && targetMatch.status === 'pending') {
        targetMatch.status = 'ready';
      }
    }
  }

  public listTournaments(): DailyTournament[] {
    return Array.from(this.tournaments.values()).sort((a, b) => a.startHour - b.startHour);
  }

  public getTournament(id: string): DailyTournament | null {
    return this.tournaments.get(id) ?? null;
  }

  public registerUser(
    tournamentId: string,
    user: { userId: string; username: string; level: number; isVip: boolean; avatarId: string }
  ): { ok: boolean; error?: string; tournament?: DailyTournament } {
    const t = this.tournaments.get(tournamentId);
    if (!t) return { ok: false, error: 'تورنمنت پیدا نشد.' };

    if (t.status === 'finished') {
      return { ok: false, error: 'این تورنمنت به پایان رسیده است.' };
    }
    if (user.level < t.minLevel) {
      return { ok: false, error: `حداقل سطح مجاز برای این جام، سطح ${t.minLevel} است.` };
    }
    if (t.participants.some((p) => p.userId === user.userId)) {
      return { ok: true, tournament: t };
    }
    if (t.participants.length >= t.capacity) {
      return { ok: false, error: 'ظرفیت ۶۴ نفره این تورنمنت تکمیل شده است.' };
    }

    t.participants.push({
      userId: user.userId,
      username: user.username,
      level: user.level,
      isVip: user.isVip,
      avatarId: user.avatarId,
      isBot: false,
      checkedIn: false,
    });

    return { ok: true, tournament: t };
  }

  public checkInUser(
    tournamentId: string,
    userId: string
  ): { ok: boolean; error?: string; tournament?: DailyTournament } {
    const t = this.tournaments.get(tournamentId);
    if (!t) return { ok: false, error: 'تورنمنت پیدا نشد.' };

    const participant = t.participants.find((p) => p.userId === userId);
    if (!participant) {
      return { ok: false, error: 'ابتدا باید در این تورنمنت ثبت‌نام کنید.' };
    }

    participant.checkedIn = true;
    // اگر براکت ساخته نشده، با ثبت حضور به مرحله قرعه‌کشی و شروع زنده می‌رود
    if (t.bracket.length === 0) {
      for (const p of t.participants) {
        if (p.isBot) p.checkedIn = Math.random() > 0.1;
      }
      t.status = 'live';
      t.currentRound = 1;
      t.bracket = this.buildSingleEliminationBracket(t.participants);
    }

    return { ok: true, tournament: t };
  }

  /** ثبت نتیجه بازی کاربر در تورنمنت و پیشبرد سایر بازی‌های هم‌دور */
  public resolveUserRound(
    tournamentId: string,
    userId: string,
    userWon: boolean
  ): { ok: boolean; error?: string; tournament?: DailyTournament; medalAwarded?: 'gold' | 'silver' | 'bronze' } {
    const t = this.tournaments.get(tournamentId);
    if (!t) return { ok: false, error: 'تورنمنت پیدا نشد.' };
    if (t.bracket.length === 0) {
      t.bracket = this.buildSingleEliminationBracket(t.participants);
      t.status = 'live';
    }

    const round = t.currentRound;
    const roundMatches = t.bracket.filter((m) => m.round === round);
    let medalAwarded: 'gold' | 'silver' | 'bronze' | undefined;

    for (const m of roundMatches) {
      if (m.status === 'finished') continue;

      const isUserA = m.playerA?.userId === userId;
      const isUserB = m.playerB?.userId === userId;

      if (isUserA || isUserB) {
        const winnerSide: 'A' | 'B' = isUserA
          ? userWon
            ? 'A'
            : 'B'
          : userWon
          ? 'B'
          : 'A';
        m.winnerSide = winnerSide;
        m.winReason = 'played';
        m.scoreA = winnerSide === 'A' ? 3 : 1;
        m.scoreB = winnerSide === 'B' ? 3 : 1;
        m.status = 'finished';

        if (round === 6) {
          medalAwarded = userWon ? 'gold' : 'silver';
        } else if (round === 5 && !userWon) {
          medalAwarded = 'bronze';
        }
      } else if (m.playerA && m.playerB) {
        const winnerSide: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
        m.winnerSide = winnerSide;
        m.winReason = 'played';
        m.scoreA = winnerSide === 'A' ? 3 : Math.floor(Math.random() * 3);
        m.scoreB = winnerSide === 'B' ? 3 : Math.floor(Math.random() * 3);
        m.status = 'finished';
      } else if (m.playerA) {
        m.winnerSide = 'A';
        m.winReason = 'bye';
        m.status = 'finished';
      } else if (m.playerB) {
        m.winnerSide = 'B';
        m.winReason = 'bye';
        m.status = 'finished';
      }
    }

    if (round < 6) {
      this.propagateFinishedToNextRound(t.bracket, round as 1 | 2 | 3 | 4 | 5);
      t.currentRound = (round + 1) as 2 | 3 | 4 | 5 | 6;
      for (const nm of t.bracket.filter((m) => m.round === t.currentRound)) {
        if (nm.playerA && nm.playerB) {
          nm.status = 'live';
        } else if (nm.playerA && !nm.playerB) {
          nm.isBye = true;
          nm.winnerSide = 'A';
          nm.winReason = 'bye';
          nm.status = 'finished';
        } else if (!nm.playerA && nm.playerB) {
          nm.isBye = true;
          nm.winnerSide = 'B';
          nm.winReason = 'bye';
          nm.status = 'finished';
        }
      }
    } else {
      const finalMatch = t.bracket.find((m) => m.round === 6);
      const winnerSlot =
        finalMatch?.winnerSide === 'A' ? finalMatch.playerA : finalMatch?.playerB;
      const runnerUpSlot =
        finalMatch?.winnerSide === 'A' ? finalMatch.playerB : finalMatch?.playerA;

      const semiLoser = t.bracket
        .filter((m) => m.round === 5)
        .map((m) => (m.winnerSide === 'A' ? m.playerB : m.playerA))
        .find(Boolean);

      t.status = 'finished';
      t.championName = winnerSlot?.username ?? 'قهرمان';
      t.silverName = runnerUpSlot?.username ?? 'نایب‌قهرمان';
      t.bronzeName = semiLoser?.username ?? 'نفر سوم';

      this.champions.unshift({
        id: `hist_${t.id}`,
        cupName: t.cupName,
        startHour: t.startHour,
        jalaliDate: '۱۴۰۵/۰۹/۲۲',
        totalPrizeCoins: t.prizePoolCoins,
        playerCount: t.participants.length,
        goldWinner: t.championName,
        silverWinner: t.silverName,
        bronzeWinner: t.bronzeName,
      });

      if (winnerSlot) this.addMedal(winnerSlot, 'gold');
      if (runnerUpSlot) this.addMedal(runnerUpSlot, 'silver');
      if (semiLoser) this.addMedal(semiLoser, 'bronze');
    }

    return { ok: true, tournament: t, medalAwarded };
  }

  private addMedal(slot: BracketSlot, medal: 'gold' | 'silver' | 'bronze'): void {
    const existing = this.medalStore.get(slot.userId) ?? {
      userId: slot.userId,
      username: slot.username,
      level: slot.level,
      isVip: false,
      avatarId: 'hakem',
      gold: 0,
      silver: 0,
      bronze: 0,
    };
    existing[medal] += 1;
    this.medalStore.set(slot.userId, existing);
  }

  public listChampions(): ChampionHistoryItem[] {
    return [...this.champions];
  }

  /** رتبه‌بندی مدال‌آوران: اول طلا، بعد نقره، بعد برنز با هم‌رتبگی دقیق در تساوی */
  public getMedalLeaderboard(currentUser?: {
    userId: string;
    username: string;
    level: number;
    isVip: boolean;
    avatarId: string;
    gold: number;
    silver: number;
    bronze: number;
  }): { entries: MedalLeaderboardEntry[]; userEntry: MedalLeaderboardEntry | null } {
    const raw = Array.from(this.medalStore.values());
    if (currentUser && !raw.some((r) => r.userId === currentUser.userId)) {
      raw.push({
        userId: currentUser.userId,
        username: currentUser.username,
        level: currentUser.level,
        isVip: currentUser.isVip,
        avatarId: currentUser.avatarId,
        gold: currentUser.gold,
        silver: currentUser.silver,
        bronze: currentUser.bronze,
      });
    }

    raw.sort((a, b) => {
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return b.level - a.level;
    });

    const entries: MedalLeaderboardEntry[] = [];
    for (let i = 0; i < raw.length; i++) {
      const curr = raw[i];
      const prev = entries[i - 1];
      const isTied =
        prev &&
        prev.gold === curr.gold &&
        prev.silver === curr.silver &&
        prev.bronze === curr.bronze;

      entries.push({
        ...curr,
        rank: isTied ? prev.rank : i + 1,
      });
    }

    const userEntry = currentUser
      ? entries.find((e) => e.userId === currentUser.userId) ?? null
      : null;

    return { entries, userEntry };
  }
}
