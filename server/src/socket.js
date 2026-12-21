const { Server } = require('socket.io');

let io = null;

const init = (httpServer) => {
  io = new Server(httpServer);
  return io;
};

// Does nothing until init() has run, so tests and scripts can import it safely
const emit = (event, payload) => {
  if (io) io.emit(event, payload);
};

module.exports = { init, emit };