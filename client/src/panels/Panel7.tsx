/** 關卡八 · 全詩總結 */
export function Panel7() {
  return (
    <section id="panel-7" className="panel hidden">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">捌</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">全詩總結 · 一樹讀盡</h2>
            <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">3.5 分鐘</span>
          </div>
    
          <div className="card mm-card p-5 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[24px] font-bold">師生共建 · 全詩結構圖</p>
                <p className="text-[21px] text-[#6d6152] mt-0.5">先按中央詩題長出四個分支卡（作者與背景、詩文結構、情感與主旨、藝術特色），再按一下分支卡，才會展開它後面的要點分支與配圖。</p>
              </div>
              <span className="chip px-3 py-1 text-[18px]" id="mapHint">按一下中央詩題，開始長分支</span>
            </div>
    
            <div className="treewrap mt-8 mb-1" id="branchBox"></div>
    
            <div id="treeDone" className="hidden mt-5 px-5 py-4 rounded-xl text-center" style={{ background: 'linear-gradient(160deg,#b3402f,#8e2c1e)' }}>
              <p className="display text-[26px] md:text-[29px] font-bold" style={{ color: '#fff6ef' }}>全詩結構圖 · 完整呈現</p>
              <p className="text-[21px] mt-1.5" style={{ color: '#fff6ef', opacity: '.94' }}>作者背景、詩文結構、情感主旨、藝術特色四條分支一圖讀盡——由景入情，景中含情。</p>
            </div>
    
            <div className="mm-detail" id="mmDetail"></div>
    
            <div className="mt-5 px-4 py-4 rounded-xl border border-[rgba(179,64,47,.3)] bg-[rgba(179,64,47,.05)]">
              <p className="text-[18px] text-[#8a7a62]">填空 · 寫出主旨</p>
              <p className="text-[22px] mt-1.5">
                以
                <input id="gap1" type="text" maxLength="6" placeholder="?"
                       className="w-[74px] px-2 py-1 text-center text-[22px] rounded-lg border border-[rgba(120,96,60,.35)] bg-white focus:outline-none focus:border-[rgba(179,64,47,.7)]" />
                襯
                <input id="gap2" type="text" maxLength="6" placeholder="?"
                       className="w-[74px] px-2 py-1 text-center text-[22px] rounded-lg border border-[rgba(120,96,60,.35)] bg-white focus:outline-none focus:border-[rgba(179,64,47,.7)]" />
                之情。
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button id="btnGapCheck" className="btn btn-primary px-5 py-2 text-[19px]">對答案</button>
                <button id="btnGapClear" className="btn btn-ghost px-5 py-2 text-[19px]">清空</button>
              </div>
              <div id="gapFb" className="hidden mt-3 text-[21px] leading-relaxed"></div>
            </div>
          </div>
    
          <div className="mt-6">
            <div className="card p-5 md:p-6">
              <p className="text-[18px] tracking-widest text-[#8a7a62]">本課所得</p>
              <p className="text-[21px] leading-relaxed mt-2">掌握了「讀—解—品—創」的古詩學習路徑：讀準字音節奏，解通重點字詞，品出景中之情，創出心中的贈言。</p>
              <div className="mt-3.5 flex items-center gap-3">
                <span className="text-[18px] text-[#8a7a62]">課堂總分</span>
                <span className="display text-[29px] font-bold text-[#b3402f]" id="scoreBig2">0 ★</span>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
