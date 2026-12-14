import { Server } from 'socket.io';
import {
  addStudentResponse,
  addStudentScore,
  getStudentScoreSnapshot,
  listResponses,
  listWallResponsesWithLikes,
  toggleWallResponseLike,
  withWallLikeMeta,
  patchSessionState,
  endLesson,
  resolveToken,
  serializeScores,
  serializeState,
} from './sessionStore.js';

/** @type {import('socket.io').Server | null} */
let sessionIo = null;

export function getSessionIo() {
  return sessionIo;
}

export function emitGiftCardsRevoked(sessionId, displayIds) {
  if (!sessionIo || !displayIds?.length) return;
  sessionIo.to(`session:${sessionId}`).emit('gift_card:revoked', { displayIds });
}

export function emitSessionScores(sessionId, scores) {
  if (!sessionIo) return;
  sessionIo.to(`session:${sessionId}`).emit('sync:scores', scores);
}

export function attachSessionHub(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: '/socket.io',
  });
  sessionIo = io;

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
      socket.emit(
        'sync:responses',
        listResponses(session).map((r) => withWallLikeMeta(session, r, null)),
      );
      socket.emit('sync:scores', serializeScores(session));
      socket.emit('session:student_joined', { studentCount: session.students.size });
    }
    if (role === 'student' && student) {
      socket.emit('sync:responses', listWallResponsesWithLikes(session, student.studentKey));
      socket.emit('sync:scores', getStudentScoreSnapshot(session, student.studentKey));
    }

    if (role === 'teacher') {
      socket.on('teacher:patch', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        const nextState = patchSessionState(session, payload);
        io.to(room).emit('sync:state', serializeState(nextState));
      });
      socket.on('teacher:end_lesson', async () => {
        const result = endLesson(session);
        if (result.error) return;
        const payload = {
          message:
            '恭喜你順利完成《送元二使安西》互動課堂！讀—解—品—創，你已走完整條學習路徑，做得很好！',
        };
        io.to(room).emit('session:ended', payload);
        try {
          const sockets = await io.in(room).fetchSockets();
          for (const peer of sockets) {
            if (peer.data.role === 'student') peer.disconnect(true);
          }
        } catch {
          /* ignore */
        }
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
        io.to(room).emit(
          'response:new',
          withWallLikeMeta(session, result.response, null),
        );
      });
      socket.on('student:wall_like', (payload) => {
        const responseId = payload?.responseId;
        const result = toggleWallResponseLike(session, student, responseId);
        if (result.error) {
          socket.emit('wall_like:error', { error: result.error, responseId });
          return;
        }
        io.to(room).emit('wall_like:updated', result);
      });
      socket.on('student:score_delta', (payload) => {
        if (!student) return;
        const delta = Number(payload?.delta);
        if (!Number.isFinite(delta) || delta === 0) return;
        const total = addStudentScore(session, student.studentKey, delta);
        socket.emit('sync:scores', { total, displayId: student.displayId });
        io.to(room).emit('score:updated', {
          displayId: student.displayId,
          studentKey: student.studentKey,
          total,
          delta,
        });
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