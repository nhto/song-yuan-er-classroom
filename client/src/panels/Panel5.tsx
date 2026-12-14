/** 關卡六 · 品析詩情 */
export function Panel5() {
  return (
    <section id="panel-5" className="panel hidden" data-teacher-only-interaction="analysis">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">陸</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">品析詩情 · 意象探秘</h2>
          </div>
    
          {/* 分步指示：認識意象 → 景與情 → 那一杯酒 → 詩情結構圖 */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6 select-none">
            <span id="imgStep1Pill" className="px-4 py-2 rounded-full text-[20px] font-bold border transition">第一步 · 認識意象</span>
            <span className="text-[#8a7a62] text-[20px]">→</span>
            <span id="imgStep2Pill" className="px-4 py-2 rounded-full text-[20px] font-bold border transition">第二步 · 景與情</span>
            <span className="text-[#8a7a62] text-[20px]">→</span>
            <span id="imgStep3Pill" className="px-4 py-2 rounded-full text-[20px] font-bold border transition">第三步 · 那一杯酒</span>
            <span className="text-[#8a7a62] text-[20px]">→</span>
            <span id="imgStep4Pill" className="px-4 py-2 rounded-full text-[20px] font-bold border transition">第四步 · 詩情結構圖</span>
          </div>
    
          {/* 第一步：認識意象（柳與酒 · 關係圖） */}
          <div id="imgTeachStage">
            <div className="card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <p className="text-[22px] font-bold">第一步 · 認識意象：柳與酒</p>
                <span className="chip px-3 py-1 text-[18px]">按一下展開</span>
              </div>
              <figure className="imagery-intro-fig">
                <img
                  src="/legacy/assets/imagery-intro.jpg"
                  alt="甚麼是意象：看得見的景物加看不見的心情合起來成為意象，並以李白〈靜夜思〉為例說明"
                  className="imagery-intro-img"
                  loading="lazy"
                />
              </figure>
              <p className="text-[21px] text-[#6d6152] mt-4">
                先看看「柳」和「酒」，按一下它們，展開後面藏着的心意（<span id="teachTally">0 / 2</span>）。
              </p>
              <div className="idea-map" id="teachMap"></div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button id="btnGoGame" className="btn btn-primary px-5 py-2.5 text-[21px]" disabled>柳和酒都看完，進入第二步 · 景與情 →</button>
              </div>
            </div>
          </div>
    
          {/* 第二步：景與情（點景卡，看藏着的心情） */}
          <div id="imgMoodStage" className="hidden">
            <div className="card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[22px] font-bold">第二步 · 景與情：看景，猜心情</p>
                  <p className="text-[21px] text-[#6d6152] mt-0.5" id="moodTipLine">點一張詩句卡，看看景裡藏着的心情（0 / 2）。</p>
                </div>
                <span className="chip px-3 py-1 text-[18px]">點卡即見</span>
              </div>
              <div className="mood-grid" id="moodGrid"></div>
              <div className="mood-sum" id="moodSum">
                <p className="text-[21px] font-bold text-[#b3402f]">景中含情：寫景，就是寫情</p>
                <p className="text-[20px] text-[#6d6152] mt-1">眼睛看到的是「景」，心裡藏着的是「情」。前兩句寫雨、寫柳，都是為了寫捨不得。</p>
                <div className="flex flex-wrap items-center gap-2.5 mt-3 text-[20px] font-bold">
                  <span className="px-3 py-1.5 rounded-xl bg-[rgba(63,122,99,.12)] border border-[rgba(63,122,99,.45)] text-[#22523f]">景：朝雨 · 柳色</span>
                  <span className="text-[#8a7a62]">→ 襯出 →</span>
                  <span className="px-3 py-1.5 rounded-xl bg-[rgba(179,64,47,.1)] border border-[rgba(179,64,47,.4)] text-[#b3402f]">情：不捨 · 挽留</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button id="btnGoMood" className="btn btn-primary px-5 py-2.5 text-[21px]" disabled>景卡全部看完，進入第三步 →</button>
              </div>
            </div>
          </div>
    
          {/* 第三步：那一杯酒（逐層分析「勸君更盡一杯酒」） */}
          <div id="imgCupStage" className="hidden">
            <div className="card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[22px] font-bold">第三步 · 那一杯酒：含義與背後原因</p>
                  <p className="text-[21px] text-[#6d6152] mt-0.5" id="cupTipLine">看「勸君更盡一杯酒」，一層一層往下看（0 / 4）。</p>
                </div>
                <span className="chip px-3 py-1 text-[18px]">一層一層看</span>
              </div>
              <div className="cup-stack" id="cupStack"></div>
              <div className="mood-sum" id="cupSum">
                <p className="text-[21px] font-bold text-[#b3402f]">這一杯酒，裝的是「情」</p>
                <p className="text-[20px] text-[#6d6152] mt-1">前兩句寫「景」，這一句寫「情」：先景後情，情就更深。把不捨與祝福，都放進這杯酒裡。</p>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button id="btnCupNext" className="btn btn-ghost px-5 py-2.5 text-[21px]">再喝一杯 · 看下一層 →</button>
                <button id="btnGoStruct" className="btn btn-primary px-5 py-2.5 text-[21px] hidden">這一杯酒看懂了，進入第四步 · 詩情結構圖 →</button>
              </div>
            </div>
          </div>
    
          {/* 第四步：詩情結構圖（三層詩句，匯成一個「情」） */}
          <div id="imgStructStage" className="hidden">
            <div className="card p-5 md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[22px] font-bold">第四步 · 詩情結構圖：三層詩句，匯成一個「情」</p>
                  <p className="text-[21px] text-[#6d6152] mt-0.5" id="structTipLine">把整首詩拆成三層，逐層看看它們指向哪裡（0 / 3）。</p>
                </div>
                <span className="chip px-3 py-1 text-[18px]">逐層點亮</span>
              </div>
              <div className="struct-wrap" id="structWrap"></div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button id="btnGoNext" className="btn btn-primary px-5 py-2.5 text-[21px]" disabled>把三層都點亮（0 / 3），才能進下一關</button>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
