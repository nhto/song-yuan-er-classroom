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

        <audio id="bgmAud" loop preload="metadata" src="/legacy/assets/body-001-367974c979d8.mp3" />
        <div className="bgm-bar" id="bgmBar">
          <span className="bgm-icon" id="bgmIcon">
            🎵
          </span>
          <div className="bgm-meta">
            <p className="bgm-title">背景音樂 ·《陽關三疊》</p>
            <p className="bgm-sub">古琴古曲，正配王維送別之意；創作贈言時輕聲相伴，可自由開關</p>
          </div>
          <label className="bgm-vol">
            音量
            <input id="bgmVol" type="range" min="0" max="100" defaultValue="35" aria-label="背景音樂音量" />
          </label>
          <button id="bgmBtn" type="button" className="bgm-btn" aria-pressed="false">
            ▶ 播放
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-5 select-none" data-student-interaction="gift_card">
          <span id="giftStep1Pill" className="px-4 py-2 rounded-full text-[18px] md:text-[20px] font-bold border transition">
            第一步 · 寫贈言
          </span>
          <span className="text-[#8a7a62] text-[20px]">→</span>
          <span id="giftStep2Pill" className="px-4 py-2 rounded-full text-[18px] md:text-[20px] font-bold border transition">
            第二步 · 選信物
          </span>
          <span className="text-[#8a7a62] text-[20px]">→</span>
          <span id="giftStep3Pill" className="px-4 py-2 rounded-full text-[18px] md:text-[20px] font-bold border transition">
            第三步 · 七言絕句
          </span>
          <span className="text-[#8a7a62] text-[20px]">→</span>
          <span id="giftStep4Pill" className="px-4 py-2 rounded-full text-[18px] md:text-[20px] font-bold border transition">
            第四步 · 完成提交
          </span>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 card p-5 md:p-6" data-student-interaction="gift_card">
            <p className="text-[21px] text-[#6d6152]">
              創設任務：現在，換你把心底的話寫給你珍重的人。
            </p>
            <p className="text-[18px] text-[#8a7a62] mt-2" id="giftStepTip">
              第一步：寫下送給誰、署名，以及一至兩句贈言。
            </p>

            <div id="giftStep1">
              <div className="mt-4 grid sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-[18px] text-[#8a7a62]">送給誰</span>
                  <input
                    id="cardTo"
                    type="text"
                    maxLength={18}
                    placeholder="例如：即將畢業的好友"
                    className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]"
                  />
                </label>
                <label className="block">
                  <span className="text-[18px] text-[#8a7a62]">署名</span>
                  <input
                    id="cardFrom"
                    type="text"
                    maxLength={14}
                    placeholder="例如：小四甲班 陳小明"
                    className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]"
                  />
                </label>
              </div>

              <label className="block mt-3.5">
                <span className="text-[18px] text-[#8a7a62]">贈言（一至兩句，可仿詩意）</span>
                <textarea
                  id="cardText"
                  rows={3}
                  maxLength={70}
                  placeholder="例如：願你一路晴好，縱無故人相伴，我心仍與你同行。"
                  className="w-full mt-1.5 px-4 py-3 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)] resize-none"
                />
              </label>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button id="btnPolish" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                  ✦ AI 潤色我的贈言
                </button>
              </div>
              <div id="polishBox" className="hidden mt-4 card-soft px-4 py-4 text-[21px] leading-relaxed" />

              <div className="mt-5 flex flex-col items-start gap-2.5">
                <button id="btnGiftStepNext1" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]" disabled>
                  寫好了，選信物 →
                </button>
                <div data-teacher-only="gift-step-skip">
                  <button id="btnGiftTeacherSkip1" type="button" className="btn btn-ghost px-5 py-2.5 text-[19px]">
                    下一步 →
                  </button>
                </div>
              </div>
            </div>

            <div id="giftStep2" className="hidden">
              <div className="relative mt-4" id="giftStep2Body">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[18px] text-[#8a7a62]">
                    先點選下面六種課堂信物，再按「選這件作為代表」；或在下方輸入名稱後按「用這個物品」。
                    輸入的名稱會由系統在預製古風水彩圖庫中智能搜尋配對；找不到合適的才用六張預設插圖。
                  </p>
                  <span className="chip px-3 py-1 text-[16px]" id="itemTally">
                    尚未選擇代表物品
                  </span>
                </div>
                <div className="mt-2 gift-grid" id="itemPick" />
                <div className="mt-3 flex flex-wrap items-end gap-2.5">
                  <label className="block flex-1 min-w-[200px]">
                    <span className="text-[18px] text-[#8a7a62]">離別信物（請輸入名稱）</span>
                    <input
                      id="itemCustom"
                      type="text"
                      maxLength={12}
                      placeholder="例如：柳、酒、圍巾、一封手寫信"
                      className="w-full mt-1.5 px-4 py-2.5 text-[22px] rounded-xl border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]"
                    />
                  </label>
                  <button id="btnItemCustom" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                    用這個物品
                  </button>
                </div>
                <div id="itemInfo" className="hidden mt-3 card-soft px-4 py-3" />
                <div
                  id="giftArtLoadingOverlay"
                  className="gift-art-overlay hidden"
                  role="status"
                  aria-live="polite"
                  aria-busy="true"
                >
                  <div className="gift-art-overlay-card">
                    <div className="gift-art-overlay-spinner" aria-hidden="true" />
                    <p id="giftArtLoadingTitle" className="gift-art-overlay-title">
                      正在配對課堂古風插圖…
                    </p>
                    <p id="giftArtLoadingSub" className="gift-art-overlay-sub">
                      載入課堂預設插圖
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-col items-start gap-2.5">
                <div className="flex flex-wrap gap-2.5">
                  <button id="btnGiftStepBack2" type="button" className="btn btn-ghost px-5 py-2.5 text-[21px]">
                    ← 上一步
                  </button>
                  <button id="btnGiftStepNext2" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]" disabled>
                    信物選好了，寫絕句 →
                  </button>
                </div>
                <div data-teacher-only="gift-step-skip">
                  <button id="btnGiftTeacherSkip2" type="button" className="btn btn-ghost px-5 py-2.5 text-[19px]">
                    下一步 →
                  </button>
                </div>
              </div>
            </div>

            <div id="giftStep3" className="hidden">
              <hr className="mt-4 gift-step-divider" />
              <p className="text-[18px] text-[#8a7a62] mt-4">
                AI 依你選定的代表物品與贈言內容，起草一首七言絕句（仿《送元二使安西》先景後情）；起草後每一句都可以自己改。
                若暫時跳過，生成卡片時也會自動起草。
              </p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                <button id="btnPoem" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                  ✦ 依物品與贈言生成七言絕句
                </button>
                <button id="btnPoemAgain" type="button" className="btn btn-ghost px-5 py-2.5 text-[21px]">
                  換一首
                </button>
              </div>
              <div id="poemSheet" className="hidden mt-3" />

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button id="btnGiftStepBack3" type="button" className="btn btn-ghost px-5 py-2.5 text-[21px]">
                  ← 上一步
                </button>
                <button id="btnGiftStepNext3" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                  下一步 · 預覽與提交 →
                </button>
              </div>
            </div>

            <div id="giftStep4" className="hidden">
              <hr className="mt-4 gift-step-divider" />
              <p className="text-[20px] text-[#6d6152] mt-4 leading-relaxed">
                先按「生成贈言卡」在右邊預覽；滿意後按「貼上共享牆」提交（本堂課每位學生僅能提交一次）。
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button id="btnCardMake" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                  生成贈言卡
                </button>
                <button id="btnCardPost" type="button" className="btn btn-ghost px-5 py-2.5 text-[21px]">
                  貼上共享牆
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button id="btnGiftStepBack4" type="button" className="btn btn-ghost px-5 py-2.5 text-[21px]">
                  ← 上一步
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <p className="text-[18px] tracking-widest text-[#8a7a62] mb-2.5">贈言卡預覽</p>
            <div
              id="cardPreview"
              className="relative overflow-hidden rounded-2xl border border-[rgba(120,96,60,.28)] min-h-[300px] flex flex-col items-center justify-center p-6 text-center"
              style={{ background: 'linear-gradient(160deg,#f6f0e2,#e8dcc4)' }}
            >
              <p className="text-[19px] text-[#8a7a62]" id="cardPreviewTip">
                完成前面步驟後，在第四步按「生成贈言卡」，預覽會顯示在這裡。
              </p>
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