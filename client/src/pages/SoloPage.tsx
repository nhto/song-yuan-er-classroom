import { Link } from 'react-router-dom';
import { ClassroomApp } from '../classroom/ClassroomApp';

export function SoloPage() {
  return (
    <>
      <div className="session-status-bar session-status-bar--solo" role="status">
        <span>單機預覽 · 不會與其他裝置同步</span>
        <Link to="/" className="underline ml-4 text-[15px]">
          返回
        </Link>
      </div>
      <ClassroomApp />
    </>
  );
}