import { io } from 'socket.io-client';

// Same origin: Vite (dev) and nginx (Docker) forward /socket.io to the server
export const socket = io();