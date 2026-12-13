import { io, type Socket } from 'socket.io-client';

let socketInstance: Socket | null = null;

export function getRealtimeSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io('/', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
      timeout: 3500,
    });
  }
  return socketInstance;
}

export function isSocketConnected(): boolean {
  return Boolean(socketInstance && socketInstance.connected);
}

export function measureServerPing(onResult: (ms: number) => void): void {
  const socket = getRealtimeSocket();
  if (!socket.connected) return;
  const start = Date.now();
  socket.emit('ping:check', start, () => {
    const rtt = Math.max(8, Date.now() - start);
    onResult(rtt);
  });
}
