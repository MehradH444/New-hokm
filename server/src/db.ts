import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

export async function ensureUserRecord(params: {
  userId: string;
  username: string;
  level?: number;
  isVip?: boolean;
  avatarId?: string;
  frameId?: string;
  cardBackId?: string;
}) {
  const existing = await prisma.user.findUnique({
    where: { id: params.userId },
  });
  if (existing) {
    return existing;
  }

  const randomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  const safeUsername = `${params.username}_${Math.floor(100 + Math.random() * 899)}`;

  try {
    return await prisma.user.create({
      data: {
        id: params.userId,
        username: params.username,
        level: params.level ?? 1,
        isVip: params.isVip ?? false,
        avatarId: params.avatarId ?? 'hakem',
        frameId: params.frameId ?? 'gold',
        cardBackId: params.cardBackId ?? 'perspolis',
        inviteCode: randomCode,
      },
    });
  } catch {
    return await prisma.user.create({
      data: {
        id: params.userId,
        username: safeUsername,
        level: params.level ?? 1,
        isVip: params.isVip ?? false,
        avatarId: params.avatarId ?? 'hakem',
        frameId: params.frameId ?? 'gold',
        cardBackId: params.cardBackId ?? 'perspolis',
        inviteCode: `${randomCode.slice(0, 4)}${Math.floor(10 + Math.random() * 89)}`,
      },
    });
  }
}

export async function recordWalletTransaction(params: {
  userId: string;
  currency: 'coins' | 'diamonds';
  amount: number;
  reason: string;
}) {
  const user = await prisma.user.findUnique({ where: { id: params.userId } });
  if (!user) return null;

  const nextBalance =
    params.currency === 'coins'
      ? Math.max(0, user.coins + params.amount)
      : Math.max(0, user.diamonds + params.amount);

  await prisma.user.update({
    where: { id: params.userId },
    data:
      params.currency === 'coins'
        ? { coins: nextBalance }
        : { diamonds: nextBalance },
  });

  return prisma.walletTransaction.create({
    data: {
      userId: params.userId,
      currency: params.currency,
      amount: params.amount,
      balanceAfter: nextBalance,
      reason: params.reason,
    },
  });
}
