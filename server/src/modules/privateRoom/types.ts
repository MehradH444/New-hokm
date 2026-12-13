import type { HakemMethod, SeatIndex, TargetHands } from '@hokm-master/shared';

export interface PrivateRoomSettings {
  isShared: boolean;
  allowChat: boolean;
  allowVoice: boolean;
  entryFeeCoins: number;
  targetHands: TargetHands;
  hakemMethod: HakemMethod;
}

export interface PrivateRoomSeat {
  seat: SeatIndex;
  userId: string;
  username: string;
  level: number;
  isVip: boolean;
  avatarId: string;
  frameId: string;
  cardBackId: string;
  isHost: boolean;
  isBot?: boolean;
}

export interface PrivateRoomSnapshot {
  code: string;
  hostUserId: string;
  hostUsername: string;
  settings: PrivateRoomSettings;
  seats: Array<PrivateRoomSeat | null>;
  playerCount: number;
  maxPlayers: 4;
  status: 'waiting' | 'in_game';
  createdAt: number;
}
