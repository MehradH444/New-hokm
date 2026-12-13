import type { SeatIndex } from '@hokm-master/shared';
import { getRealtimeSocket } from '../../../services/socket';

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

class VoiceChatService {
  private localStream: MediaStream | null = null;
  private peers: Map<string, RTCPeerConnection> = new Map();
  private activeMatchId: string | null = null;
  private isListening = false;

  public async joinVoiceRoom(matchId: string, seat: SeatIndex): Promise<boolean> {
    this.leaveVoiceRoom();
    this.activeMatchId = matchId;

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      return false;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      this.bindSignaling();

      const socket = getRealtimeSocket();
      if (socket.connected) {
        const peer = this.createPeerConnection('room_broadcast', matchId);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit('voice:signal', {
          matchId,
          signalType: 'offer',
          data: offer,
        });
        socket.emit('voice:mute_state', { matchId, seat, muted: false });
      }
      return true;
    } catch {
      this.leaveVoiceRoom();
      return false;
    }
  }

  public setMuted(muted: boolean, matchId: string | null, seat: SeatIndex): void {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !muted;
      });
    }
    const socket = getRealtimeSocket();
    if (matchId && socket.connected) {
      socket.emit('voice:mute_state', { matchId, seat, muted });
    }
  }

  public leaveVoiceRoom(): void {
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    for (const pc of this.peers.values()) {
      pc.close();
    }
    this.peers.clear();
    this.activeMatchId = null;
  }

  private bindSignaling(): void {
    if (this.isListening) return;
    this.isListening = true;
    const socket = getRealtimeSocket();

    socket.on(
      'voice:signal',
      async (payload: {
        fromSocketId: string;
        signalType: 'offer' | 'answer' | 'ice';
        data: RTCSessionDescriptionInit | RTCIceCandidateInit;
      }) => {
        if (!this.activeMatchId || !this.localStream) return;

        try {
          const pc =
            this.peers.get(payload.fromSocketId) ??
            this.createPeerConnection(payload.fromSocketId, this.activeMatchId);

          if (payload.signalType === 'offer') {
            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.data as RTCSessionDescriptionInit)
            );
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit('voice:signal', {
              matchId: this.activeMatchId,
              toSocketId: payload.fromSocketId,
              signalType: 'answer',
              data: answer,
            });
          } else if (payload.signalType === 'answer') {
            await pc.setRemoteDescription(
              new RTCSessionDescription(payload.data as RTCSessionDescriptionInit)
            );
          } else if (payload.signalType === 'ice') {
            await pc.addIceCandidate(new RTCIceCandidate(payload.data as RTCIceCandidateInit));
          }
        } catch {
          // خطای سیگنالینگ موقت نادیده گرفته می‌شود
        }
      }
    );
  }

  private createPeerConnection(peerId: string, matchId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(ICE_CONFIG);
    this.peers.set(peerId, pc);

    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        getRealtimeSocket().emit('voice:signal', {
          matchId,
          toSocketId: peerId === 'room_broadcast' ? undefined : peerId,
          signalType: 'ice',
          data: event.candidate.toJSON(),
        });
      }
    };

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream && typeof Audio !== 'undefined') {
        const audio = new Audio();
        audio.srcObject = remoteStream;
        audio.play().catch(() => {});
      }
    };

    return pc;
  }
}

export const voiceChatService = new VoiceChatService();
