/** 關卡二 · 全詩朗讀 */
export function Panel1() {
  return (
    <section id="panel-1" className="panel hidden mt-0" data-teacher-led-recite="true">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">貳</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">全詩朗讀 · 讀準字音，讀出節奏</h2>
          </div>

          <div className="yt-recite card mb-6 overflow-hidden">
            <div className="relative w-full aspect-video">
              <iframe
                className="absolute inset-0 h-full w-full"
                width={560}
                height={315}
                src="https://www.youtube.com/embed/7N0oYgLEqdg?si=qsYGLyKCZ1zL0-uT"
                title="YouTube video player"
                frameBorder={0}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
    
          <div className="grid lg:grid-cols-5 gap-6">
            <div className="lg:col-span-2 card p-5 md:p-6">
              <div className="flex items-center gap-2">
                <span className="seal serif text-[16px] px-2 py-1 leading-none">王</span>
                <p className="text-[19px] tracking-widest text-[#8a7a62]">AI 數字人 · 王維</p>
              </div>
              <div className="dm-stage mt-3" id="dmStage">
                <video id="dmVideo" className="dm-video" playsInline preload="metadata" poster="https://gips1.baidu.com/it/u=2599555422,3855011018&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=768&h=1024"></video>
                <span className="dm-idle" id="dmIdle">AI 數字人 · 王維</span>
              </div>
              <p className="dm-now mt-3" id="dmNow">按右邊的詩句，聽王維為你讀那一句</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button id="btnReadAll" className="btn btn-primary px-3.5 py-2 text-[18px]">▶ 全詩範讀</button>
                <button id="btnStopRead" className="btn btn-ghost px-3.5 py-2 text-[18px]">■ 停止</button>
              </div>
              <p className="text-[17px] text-[#8a7a62] mt-3 leading-relaxed">一句一讀：點哪一句，王維就讀哪一句。整首詩由同一位王維一氣誦讀、按句切分，形象、機位與音色都承接情境導入，讀出抑揚與感情。</p>
            </div>
            <div className="lg:col-span-3 card p-6 md:p-8">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <p className="text-[19px] tracking-widest text-[#8a7a62]">點擊詩句，聽 AI 數字人王維逐句有感情地朗讀（拼音依課本標註）</p>
                <span className="chip px-3 py-1 chip-08 text-[#6d6152]">一句一讀 · 讀出感情</span>
              </div>
              <p className="student-recite-screen-hint hidden mt-2 text-[17px] text-[#8a7a62] leading-relaxed">
                同步課堂中，請看大屏幕：全詩朗讀由老師示範，你的畫面僅供跟讀觀看。
              </p>
    
              <div className="mt-5">
                            <div className="pinyin py-title"><span className="py"><span className="p">sòng</span><span className="h">送</span></span><span className="py"><span className="p">yuán</span><span className="h">元</span></span><span className="py"><span className="p">èr</span><span className="h">二</span></span><span className="py"><span className="p">shǐ</span><span className="h">使</span></span><span className="py"><span className="p">ān</span><span className="h">安</span></span><span className="py"><span className="p">xī</span><span className="h">西</span></span></div>
                <div className="pinyin py-author"><span className="py punc"><span className="p">·</span><span className="h">（</span></span><span className="py"><span className="p">táng</span><span className="h">唐</span></span><span className="py punc"><span className="p">·</span><span className="h">）</span></span><span className="py"><span className="p">wáng</span><span className="h">王</span></span><span className="py"><span className="p">wéi</span><span className="h">維</span></span></div>
                <div className="mt-5 space-y-3" id="poemBox">
                  <div className="poem-line px-4 py-4 cursor-pointer" data-line="0"><div className="pinyin"><span className="kwrow"><span className="py"><span className="p">wèi</span><span className="h">渭</span></span><span className="py"><span className="p">chéng</span><span className="h">城</span></span></span><span className="py"><span className="p">zhāo</span><span className="h">朝</span></span><span className="py"><span className="p">yǔ</span><span className="h">雨</span></span><span className="py"><span className="p">yì</span><span className="h">裛</span></span><span className="py"><span className="p">qīng</span><span className="h">輕</span></span><span className="py"><span className="p">chén</span><span className="h">塵</span></span><span className="py punc comma"><span className="p">·</span><span className="h">，</span></span></div></div>
                  <div className="poem-line px-4 py-4 cursor-pointer" data-line="1"><div className="pinyin"><span className="py"><span className="p">kè</span><span className="h">客</span></span><span className="py"><span className="p">shè</span><span className="h">舍</span></span><span className="py"><span className="p">qīng</span><span className="h">青</span></span><span className="py"><span className="p">qīng</span><span className="h">青</span></span><span className="py"><span className="p">liǔ</span><span className="h">柳</span></span><span className="py"><span className="p">sè</span><span className="h">色</span></span><span className="py"><span className="p">xīn</span><span className="h">新</span></span><span className="py punc"><span className="p">·</span><span className="h">。</span></span></div></div>
                  <div className="poem-line px-4 py-4 cursor-pointer" data-line="2"><div className="pinyin"><span className="py"><span className="p">quàn</span><span className="h">勸</span></span><span className="py"><span className="p">jūn</span><span className="h">君</span></span><span className="py"><span className="p">gèng</span><span className="h">更</span></span><span className="py"><span className="p">jìn</span><span className="h">盡</span></span><span className="py"><span className="p">yì</span><span className="h">一</span></span><span className="py"><span className="p">bēi</span><span className="h">杯</span></span><span className="py"><span className="p">jiǔ</span><span className="h">酒</span></span><span className="py punc comma"><span className="p">·</span><span className="h">，</span></span></div></div>
                  <div className="poem-line px-4 py-4 cursor-pointer" data-line="3"><div className="pinyin"><span className="py"><span className="p">xī</span><span className="h">西</span></span><span className="py"><span className="p">chū</span><span className="h">出</span></span><span className="kwrow"><span className="py"><span className="p">yáng</span><span className="h">陽</span></span><span className="py"><span className="p">guān</span><span className="h">關</span></span></span><span className="py"><span className="p">wú</span><span className="h">無</span></span><span className="py"><span className="p">gù</span><span className="h">故</span></span><span className="py"><span className="p">rén</span><span className="h">人</span></span><span className="py punc"><span className="p">·</span><span className="h">。</span></span></div></div>
                </div>
              </div>
    
              <div className="mt-5 card-soft px-4 py-4">
                <p className="jm-t text-[#8a7a62]">七言節奏（朗讀停頓）</p>
                <p className="display jm-line tracking-[.08em] mt-1.5 leading-loose">
                  渭城／朝雨／裛輕塵<br />
                  客舍／青青／柳色新<br />
                  勸君／更盡／一杯酒<br />
                  西出／陽關／無故人
                </p>
                <p className="jm-n text-[#6d6152] mt-2">每句四頓（二·二·三），後三字一氣呵成，讀來徐緩而不斷。</p>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
