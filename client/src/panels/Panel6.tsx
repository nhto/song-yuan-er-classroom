/** 關卡七 · 贈言創作 */
export function Panel6() {
  return (
    <section id="panel-6" className="panel hidden">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">柒</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">延伸創作 · 離別贈言卡</h2>
            <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">4.5 分鐘</span>
          </div>
    
          {/* 背景音樂：古曲《陽關三疊》（古琴版），只在此關播放，可隨時開關、調音量 */}
          <audio id="bgmAud" loop preload="metadata" src="/legacy/assets/body-001-367974c979d8.mp3"></audio>
          <div className="bgm-bar" id="bgmBar">
            <span className="bgm-icon" id="bgmIcon">🎵</span>
            <div className="bgm-meta">
              <p className="bgm-title">背景音樂 ·《陽關三疊》</p>
              <p className="bgm-sub">古琴古曲，正配王維送別之意；創作贈言時輕聲相伴，可自由開關</p>
            </div>
            <label className="bgm-vol">音量
              <input id="bgmVol" type="range" min="0" max="100" value="35" aria-label="背景音樂音量" />
            </label>
            <button id="bgmBtn" type="button" className="bgm-btn" aria-pressed="false">▶ 播放</button>
          </div>
    
          <div className="grid lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3 card p-5 md:p-6" data-student-interaction="gift_card">
              <p className="text-[21px] text-[#6d6152]">創設任務：如果元二有手機，王維會發一條甚麼訊息給他？現在，換你把心底的話寫給你珍重的人。</p>
    
              <div className="mt-4 grid sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-[18px] text-[#8a7a62]">送給誰</span>
                  <input id="cardTo" type="text" maxLength="18" placeholder="例如：即將畢業的好友"
                         className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]" />
                </label>
                <label className="block">
                  <span className="text-[18px] text-[#8a7a62]">署名</span>
                  <input id="cardFrom" type="text" maxLength="14" placeholder="例如：小四甲班 陳小明"
                         className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]" />
                </label>
              </div>
    
              <label className="block mt-3.5">
                <span className="text-[18px] text-[#8a7a62]">贈言（一至兩句，可仿詩意）</span>
                <textarea id="cardText" rows="3" maxLength="70" placeholder="例如：願你一路晴好，縱無故人相伴，我心仍與你同行。"
                          className="w-full mt-1.5 px-4 py-3 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)] resize-none"></textarea>
              </label>
    
              {/* 離別信物 */}
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[18px] text-[#8a7a62]">選一件代表離別的物品（點卡片可看解釋；選定後，AI 會依它生成同款古風水彩插圖，作為卡片底紋與插圖）</p>
                  <span className="chip px-3 py-1 text-[16px]" id="itemTally">尚未選擇代表物品</span>
                </div>
                <div className="mt-2 gift-grid" id="itemPick"></div>
                <div id="itemInfo" className="hidden mt-3 card-soft px-4 py-3"></div>
                <div className="mt-3 flex flex-wrap items-end gap-2.5">
                  <label className="block flex-1 min-w-[200px]">
                    <span className="text-[18px] text-[#8a7a62]">或自訂物品（例如：一封手寫信、一條圍巾）</span>
                    <input id="itemCustom" type="text" maxLength="12" placeholder="輸入物品，AI 會依它畫一張古風水彩插圖"
                           className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]" />
                  </label>
                  <button id="btnItemCustom" className="btn btn-ghost px-5 py-2.5 text-[21px]">用這個物品</button>
                </div>
              </div>
    
              {/* 七言絕句 */}
              <div className="mt-4">
                <p className="text-[18px] text-[#8a7a62]">AI 依你選定的代表物品與贈言內容，起草一首七言絕句（仿《送元二使安西》先景後情，用詞淺白）；起草後每一句都可以自己改。</p>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  <button id="btnPoem" className="btn btn-primary px-5 py-2.5 text-[21px]">✦ 依物品與贈言生成七言絕句</button>
                  <button id="btnPoemAgain" className="btn btn-ghost px-5 py-2.5 text-[21px]">換一首</button>
                </div>
                <div id="poemSheet" className="hidden mt-3"></div>
              </div>
    
              <div className="mt-5 flex flex-wrap gap-2.5">
                <button id="btnPolish" className="btn btn-primary px-5 py-2.5 text-[21px]">✦ AI 潤色我的贈言</button>
                <button id="btnCardMake" className="btn btn-ghost px-5 py-2.5 text-[21px]">生成贈言卡</button>
                <button id="btnCardPost" className="btn btn-ghost px-5 py-2.5 text-[21px]">貼上共享牆</button>
              </div>
              <div id="polishBox" className="hidden mt-4 card-soft px-4 py-4 text-[21px] leading-relaxed"></div>
            </div>
    
            <div className="lg:col-span-2">
              <p className="text-[18px] tracking-widest text-[#8a7a62] mb-2.5">贈言卡預覽</p>
              <div id="cardPreview" className="relative overflow-hidden rounded-2xl border border-[rgba(120,96,60,.28)] min-h-[300px] flex flex-col items-center justify-center p-6 text-center"
                   style={{ background: 'linear-gradient(160deg,#f6f0e2,#e8dcc4)' }}>
                <p className="text-[19px] text-[#8a7a62]" id="cardPreviewTip">填寫贈言後按「生成贈言卡」，你的卡片會顯示在這裡。</p>
              </div>
              <div className="mt-3 card-soft px-4 py-3">
                <p className="text-[18px] text-[#8a7a62]">評價量表（每項 1–5★）</p>
                <p className="text-[21px] mt-1">情感真摯 · 語言得體 · 創意美觀</p>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
