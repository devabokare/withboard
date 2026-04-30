import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const useSocket = (boardId: string | undefined) => {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!boardId) return;

    const token = localStorage.getItem('token');
    socketRef.current = io(SOCKET_URL, {
      auth: { token }
    });

    socketRef.current.emit('join-board', boardId);

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [boardId]);

  return socketRef.current;
};
