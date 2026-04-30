import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './prisma';
import authRoutes from './routes/auth.routes';
import boardRoutes from './routes/board.routes';
import uploadRoutes from './routes/upload.routes';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // In production, replace with your client URL
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api/upload', uploadRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Socket.io Real-time logic
io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  socket.on('join-board', (boardId) => {
    socket.join(boardId);
    console.log(`User ${socket.id} joined board ${boardId}`);
  });

  socket.on('cursor-move', ({ boardId, position, userId, userName }) => {
    socket.to(boardId).emit('cursor-update', { userId, position, userName });
  });

  socket.on('element-update', async ({ boardId, elements }) => {
    socket.to(boardId).emit('elements-sync', elements);
    
    // Efficiently save to DB (debounced logic should be on client, but we can also do basic periodic save here)
    try {
      await prisma.board.update({
        where: { id: boardId },
        data: { elements: elements }
      });
    } catch (err) {
      console.error('Error auto-saving board:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export { io, prisma };

