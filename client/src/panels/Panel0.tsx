/** 關卡一 · 情境導入 · AI 數字人 */
export function Panel0() {
  return (
    <section id="panel-0" className="panel">
      <div className="panel-in">
        <div className="flex items-center gap-3 mb-5">
          <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">壹</span>
          <h2 className="display text-[29px] md:text-[36px] font-bold">
            情境導入 · AI 數字人「王維」跨時空登場
          </h2>
          <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">2.5 分鐘</span>
        </div>

        <div className="grid lg:grid-cols-5 gap-6">
          <div className="lg:col-span-5 card p-5 md:p-6">
            <div className="grid md:grid-cols-2 gap-5 items-start" data-teacher-only="avatar-intro">
              <div className="shrink-0 md:w-[300px] md:justify-self-center w-full">
                <div className="avatar-glow rounded-2xl overflow-hidden border-2 border-[rgba(63,122,99,.35)] shadow-sm bg-[#f6f1e6] relative">
                  <video
                    id="avatarVideo"
                    className="w-full h-auto block transition-opacity duration-300"
                    poster="https://gips1.baidu.com/it/u=2599555422,3855011018&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=768&h=1024"
                    preload="metadata"
                    playsInline
                    controlsList="nodownload"
                    src="https://skillagent.bj.bcebos.com/sandbox_exports/20261210/2b5fa11_287787936_video_1796881969907.mp4"
                  />
                  <video
                    id="avatarVideo2"
                    className="absolute inset-0 w-full h-full object-cover opacity-0 pointer-events-none transition-opacity duration-300"
                    preload="metadata"
                    playsInline
                    controlsList="nodownload"
                    src="https://skillagent.bj.bcebos.com/sandbox_exports/20261210/6f41a2b_287813586_video_1796887420920.mp4"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <p className="text-[22px] font-bold">
                    王維 <span className="text-[18px] text-[#8a7a62] font-normal">字摩詰 · 唐 · 詩佛</span>
                  </p>
                  <span className="chip px-2.5 py-0.5 text-[16px] chip-sel">AI 數字人 · 3D</span>
                </div>
              </div>

              <div className="min-w-0">
                <div className="talk-bubble px-4 py-3.5 min-h-[128px]">
                  <p id="avatarSay" className="text-[22px] leading-relaxed text-[#3a352d]" />
                </div>
                <div id="avatarStoryWrap" className="hidden mt-3.5">
                  <button id="btnAvatarStory" type="button" className="btn btn-primary px-6 py-2.5 text-[21px]">
                    想聽聽你們的故事
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button id="btnAvatarTalk" type="button" className="btn btn-primary px-5 py-2.5 text-[21px]">
                    ▶ 聆聽王維講述
                  </button>
                  <button id="btnAvatarReplay" type="button" className="btn btn-ghost px-4 py-2.5 text-[21px]">
                    重播一次
                  </button>
                  <button id="btnAvatarVoice" type="button" className="btn btn-ghost px-4 py-2.5 text-[21px]">
                    顯示全段台詞
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 card-soft px-4 py-4" data-student-interaction="ask">
              <p className="text-[18px] text-[#8a7a62]">想一想</p>
              <p className="text-[22px] font-semibold mt-3">
                「你有沒有送過親人、朋友離開？當時你的心情是怎樣的？」
              </p>
              <p className="text-[19px] text-[#8a7a62] mt-1">
                請用一個情緒詞形容你當時的心情，例如：不捨、難過、牽掛、祝福。
              </p>
              <div
                className="mt-4 flex flex-col sm:flex-row flex-wrap gap-2.5"
                data-student-only="ask-primer"
              >
                <button
                  id="btnStudentListenAsk"
                  type="button"
                  className="btn btn-ghost px-5 py-2.5 text-[20px]"
                >
                  ▶ 聆聽王維提問（音訊）
                </button>
                <button
                  id="btnStudentUnlockAsk"
                  type="button"
                  className="btn btn-primary px-5 py-2.5 text-[20px]"
                  disabled
                >
                  我聽完了，可以回答
                </button>
              </div>
              <p className="mt-2 text-[16px] text-[#8a7a62] hidden" data-student-only="ask-primer-hint">
                請先播放音訊，再按「我聽完了，可以回答」，才能填寫並投上大屏。
              </p>
              <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
                <input
                  id="askInput"
                  type="text"
                  maxLength={60}
                  placeholder="寫下一個情緒詞，或說說你的經歷……"
                  className="flex-1 px-4 py-2.5 text-[22px] rounded-full border border-[rgba(120,96,60,.3)] bg-[rgba(255,253,248,.95)] focus:outline-none focus:border-[rgba(179,64,47,.7)]"
                />
                <button id="btnAsk" type="button" className="btn btn-primary px-6 py-2.5 text-[21px]">
                  投上大屏
                </button>
              </div>
              <p className="mt-2 text-[16px] text-[#8a7a62]">提交後會即時出現在頁尾的「班級共享牆」。</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}