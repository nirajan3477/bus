const { Server } = require('socket.io');

function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: [
        process.env.FRONTEND_ORIGIN || 'http://localhost:5173'
      ],
      methods: ['GET','POST'],
      credentials: false,
    }
  });

  io.on('connection', (socket) => {
    // basic heartbeat log
    // console.log('socket connected', socket.id);

    socket.on('join', ({ tripId }) => {
      if (tripId) socket.join(`trip:${tripId}`);
    });

    socket.on('disconnect', () => {
      // console.log('socket disconnected', socket.id);
    });
  });

  return io;
}

module.exports = { createSocketServer };
