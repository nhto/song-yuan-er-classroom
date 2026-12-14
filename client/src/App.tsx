import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { TeacherLobbyPage } from './pages/TeacherLobbyPage';
import { TeacherClassroomPage } from './pages/TeacherClassroomPage';
import { JoinPage } from './pages/JoinPage';
import { StudentClassroomPage } from './pages/StudentClassroomPage';
import { SoloPage } from './pages/SoloPage';
import { AdminPage } from './pages/AdminPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/teacher" element={<TeacherLobbyPage />} />
        <Route path="/teacher/classroom" element={<TeacherClassroomPage />} />
        <Route path="/join/:sessionId" element={<JoinPage />} />
        <Route path="/student" element={<StudentClassroomPage />} />
        <Route path="/solo" element={<SoloPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </BrowserRouter>
  );
}