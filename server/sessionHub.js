import { Server } from 'socket.io';
import {
  addStudentResponse,
  listResponses,
  patchSessionState,
  resolveToken,
  serializeState,
} from './sessionStore.js';

export function attachSessionHub(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    const ctx = resolveToken(typeof token === 'string' ? token : '');
    if (!ctx) {
      next(new Error('unauthorized'));
      return;
    }
    socket.data.role = ctx.role;
    socket.data.session = ctx.session;
    socket.data.student = ctx.student;
    next();
  });

  io.on('connection', (socket) => {
    const { session, role, student } = socket.data;
    const room = `session:${session.id}`;
    socket.join(room);

    socket.emit('sync:state', serializeState(session.state));
    if (role === 'teacher') {
      socket.emit('sync:responses', listResponses(session));
    }

    if (role === 'teacher') {
      socket.on('teacher:patch', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        const nextState = patchSessionState(session, payload);
        io.to(room).emit('sync:state', serializeState(nextState));
      });
    }

    if (role === 'student') {
      socket.on('student:submit', (body) => {
        if (!student) return;
        const result = addStudentResponse(session, student, body);
        if (result.error) {
          socket.emit('submit:error', { error: result.error });
          return;
        }
        io.to(room).emit('response:new', result.response);
      });
    }

    if (role === 'student' && student) {
      io.to(room).emit('session:student_joined', {
        displayId: student.displayId,
        studentCount: session.students.size,
      });
    }

    socket.on('disconnect', () => {
      /* P0: in-memory only */
    });
  });

  return io;
}