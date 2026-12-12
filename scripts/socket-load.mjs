/**
 * P4 smoke load test: 1 teacher + N students connect and receive sync:state.
 * Usage: node scripts/socket-load.mjs [baseUrl] [studentCount]
 * Example (server running): node scripts/socket-load.mjs http://localhost:3001 40
 */
import { io } from 'socket.io-client';

const base = process.argv[2] || 'http://localhost:3001';
const studentCount = Number(process.argv[3] || 40);

async function json(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

const created = await json('POST', '/api/sessions', { classLabel: 'LT' });
if (created.status !== 201) {
  console.error('create session failed', created);
  process.exit(1);
}
const { sessionId, teacherToken } = created.data;
console.log('session', sessionId, 'students', studentCount);

const teacher = io(base, { path: '/socket.io', auth: { token: teacherToken } });
await new Promise((resolve, reject) => {
  teacher.on('connect', resolve);
  teacher.on('connect_error', reject);
  setTimeout(() => reject(new Error('teacher timeout')), 10000);
});

const sockets = [];
let synced = 0;
const start = Date.now();

for (let i = 0; i < studentCount; i++) {
  const j = await json('POST', `/api/sessions/${sessionId}/join`, {
    studentNo: String(i + 1),
  });
  if (j.status !== 201) {
    console.error('join failed', i, j);
    process.exit(1);
  }
  const socket = io(base, { path: '/socket.io', auth: { token: j.data.studentToken } });
  socket.on('sync:state', () => {
    synced += 1;
  });
  sockets.push(socket);
}

await new Promise((r) => setTimeout(r, 2000));

teacher.emit('teacher:patch', { panel: 3 });
await new Promise((r) => setTimeout(r, 1500));

const elapsed = Date.now() - start;
console.log(JSON.stringify({ syncedEvents: synced, studentCount, elapsedMs: elapsed }, null, 2));

for (const s of sockets) s.disconnect();
teacher.disconnect();
process.exit(synced >= studentCount ? 0 : 1);