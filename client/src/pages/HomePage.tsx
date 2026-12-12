import { Link } from 'react-router-dom';

export function HomePage() {
  return (
    <div className="min-h-screen bg-canvas paper-tex flex items-center justify-center px-4">
      <div className="card max-w-lg w-full p-8 md:p-10 text-center">
        <p className="text-[16px] tracking-widest text-[#8a7a62]">Tang Poetry · AI Classroom</p>
        <h1 className="display text-[36px] md:text-[44px] font-bold mt-2">送元二使安西</h1>
        <p className="text-[20px] text-[#6d6152] mt-4 leading-relaxed">
          選擇身份進入課堂：老師建立課堂並同步關卡；學生掃描 QR 後輸入班別與學號。
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/teacher" className="btn btn-primary px-6 py-3 text-[20px]">
            我是老師
          </Link>
          <Link to="/solo" className="btn btn-ghost px-6 py-3 text-[20px]">
            單機預覽（不同步）
          </Link>
        </div>
      </div>
    </div>
  );
}