/** 關卡四 · 字詞·詩句 */
export function Panel3() {
  return (
    <section id="panel-3" className="panel hidden" data-student-interaction="quiz">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">肆</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">重點字詞解釋 · 闖關競答</h2>
            <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">5.5 分鐘</span>
          </div>
    
          {/* 分步指示：先字詞解釋，再字詞問答 */}
          <div className="flex items-center justify-center gap-3 mb-6 select-none">
            <span id="stepWordPill" className="px-5 py-2 rounded-full text-[22px] font-bold border transition">第一步 · 重點字詞解釋</span>
            <span className="text-[#8a7a62] text-[22px]">→</span>
            <span id="stepQuizPill" className="px-5 py-2 rounded-full text-[22px] font-bold border transition">第二步 · 字詞問答</span>
          </div>
    
          {/* 階段一：字詞解釋（獨立界面） */}
          <div id="wordStage">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-5 md:p-6">
                <p className="text-[18px] tracking-widest text-[#8a7a62]">重點字詞解釋</p>
                <p className="text-[21px] text-[#6d6152] mt-1.5">點一點詩句裡帶下線的字詞，就會在右邊顯示解釋與圖畫。字形以《常用字字形表》為準，字詞參照《香港小學學習字詞表》。</p>
                <div id="poemWords" className="mt-4"></div>
              </div>
              <div className="card p-5 md:p-6 flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[22px] font-bold">字詞解釋卡</p>
                  <span className="chip px-3 py-1 text-[18px]" id="wordTally">已查看 0 / 11 個字詞</span>
                </div>
                <div id="wordCard" className="word-card hidden mt-3.5 flex-1"></div>
                <div id="wordPlaceholder" className="flex-1 min-h-[300px] mt-3.5 rounded-2xl border-2 border-dashed border-[rgba(120,96,60,.3)] flex flex-col items-center justify-center text-center px-6">
                  <p className="text-[44px] leading-none">📖</p>
                  <p className="text-[23px] font-bold mt-3 text-[#6d6152]">點左邊詩句中帶下線的字詞</p>
                  <p className="text-[20px] text-[#8a7a62] mt-2">解釋與圖畫會顯示在這裡，逐一看完 11 個字詞，才能進入問答題。</p>
                </div>
                <div className="mt-4 flex items-center gap-3">
                  <div className="h-[10px] flex-1 rounded-full bg-[rgba(120,96,60,.18)] overflow-hidden">
                    <div id="lockFill" className="h-full rounded-full bg-[rgb(var(--brand-rgb))] transition-[width] duration-300" style={{ width: '0%' }}></div>
                  </div>
                  <span className="text-[20px] text-[#6d6152] shrink-0" id="lockText">0 / 11</span>
                </div>
                <button id="btnGoQuiz" className="btn btn-primary w-full mt-4 px-5 py-3 text-[23px] disabled:opacity-40 disabled:cursor-not-allowed" disabled>看完全部字詞，進入字詞問答 →</button>
                <button
                  id="btnTeacherStartQuiz"
                  type="button"
                  data-teacher-only="start-quiz"
                  className="btn btn-primary w-full mt-3 px-5 py-3 text-[23px] hidden"
                >
                  開始字詞問答（同步全班）
                </button>
              </div>
            </div>
          </div>
    
          {/* 階段二：字詞問答（獨立界面） */}
          <div id="quizStage" className="hidden">
            <div className="card p-5 md:p-7 max-w-4xl mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[24px] font-bold">字詞問答 · 闖關競答</p>
                  <p className="text-[19px] text-[#8a7a62] mt-0.5">剛才的字詞都看懂了嗎？試試下面的題目。</p>
                </div>
                <span className="chip px-3 py-1 text-[18px]">得分 <b id="quizScore" className="text-[#b3402f]">0</b> / <span id="quizTotal">5</span></span>
              </div>
    
              <div className="flex flex-wrap items-center justify-between gap-3 mt-5">
                <div className="flex flex-wrap gap-2" id="gateTabs"></div>
                <button id="btnBackWords" className="btn btn-ghost px-4 py-2 text-[19px]">← 返回字詞解釋</button>
              </div>
    
              <p className="mt-4 text-[21px] text-[#6d6152]" id="quizTip"></p>
              <div className="mt-3">
                <p className="display text-[28px] md:text-[33px] font-bold leading-snug" id="quizQ"></p>
              </div>
              <div className="mt-4 space-y-2.5" id="quizOpts"></div>
    
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="chip px-3 py-1.5 text-[18px]" id="quizStep">第 1 / 12 題</span>
                <button id="btnQuizNext" className="btn btn-primary px-5 py-2.5 text-[21px]">下一題 →</button>
                <button id="btnQuizRetry" className="btn btn-ghost px-5 py-2.5 text-[21px]">錯題重做</button>
                <span id="quizLockTip" className="hidden text-[19px] text-[#22523f] font-bold"></span>
              </div>
              <div id="quizFb" className="hidden mt-4 px-4 py-3.5 rounded-xl text-[21px] leading-relaxed"></div>
              <div id="quizSummary" className="hidden mt-6"></div>
            </div>
          </div>
        </div>
      </section>
  );
}
