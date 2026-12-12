/** 關卡五 · 看圖配詩 */
export function Panel4() {
  return (
    <section id="panel-4" className="panel hidden">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">伍</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">看圖配詩 · 初識詩歌內容</h2>
            <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">4 分鐘</span>
          </div>
    
          <div>
            {/* 看圖配詩 */}
            <div className="card p-5 md:p-6" data-student-interaction="match">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[22px] font-bold">看圖配詩</p>
                  <p className="text-[21px] text-[#6d6152] mt-0.5">先點一句詩，再點對應的畫面；圖片下方不再提示，靠圖意判斷。四組配對完成後，四幅畫面會排出四格漫畫。</p>
                </div>
                <span className="chip px-3 py-1 text-[18px]" id="matchHint">配對 0 / 4</span>
              </div>
    
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3" id="sceneGrid"></div>
    
              <div className="mt-4 space-y-2.5" id="matchLines"></div>
    
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button id="btnMatchReset" className="btn btn-ghost px-5 py-2.5 text-[21px]">重新配對</button>
              </div>
              <div id="matchFb" className="hidden mt-4 card-soft px-4 py-4 text-[21px] leading-relaxed"></div>
    
              {/* 四格漫畫：四組配對完成後，四幅畫面依詩句順序排成 2×2 田字格，圖下對句 */}
              <div id="comicWrap" className="hidden mt-5">
                <div className="card-soft px-4 py-4">
                  <p className="text-[22px] font-bold">四格漫畫 · 詩中有畫</p>
                  <p className="text-[19px] text-[#6d6152] mt-0.5">四幅畫面已依詩句順序排列，看圖讀詩，圖下對句。</p>
                  <div className="comic-grid" id="comicGrid"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
