import { useEffect, useRef } from 'react';
import { socket } from '../socket';

// Subscribes to a socket event; always calls the latest handler
export default function useSocketEvent(event, handler) {
  const saved = useRef(handler);

  useEffect(() => {
    saved.current = handler;
  });

  useEffect(() => {
    const listener = (...args) => saved.current(...args);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [event]);
}