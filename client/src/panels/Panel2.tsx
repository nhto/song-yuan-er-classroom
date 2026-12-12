/** 關卡三 · 詩題·背景 */
export function Panel2() {
  return (
    <section id="panel-2" className="panel hidden" data-student-interaction="explore">
        <div className="panel-in">
          <div className="flex flex-wrap items-center gap-3 mb-5">
            <span className="seal serif text-[18px] px-2.5 py-1.5 leading-none">叁</span>
            <h2 className="display text-[29px] md:text-[36px] font-bold">詩題·背景 · 讀題知人知地</h2>
            <span className="chip px-3 py-1 text-[16px] text-[#6d6152]">5 分鐘</span>
          </div>
    
          <div className="card p-5 md:p-7">
            <p className="text-[19px] tracking-widest text-[#8a7a62] text-center">讀題 · 題目裡藏着送別的人，也藏着遠行的路</p>
    
            <div className="tb-title" id="tbTitle">
              <span className="tb-char tb-bo">《</span><span className="tb-char">送</span><span className="tb-char tb-hot" data-hit="yuan">元</span><span className="tb-char tb-hot" data-hit="yuan">二</span><span className="tb-char">使</span><span className="tb-char tb-hot" data-hit="anxi">安</span><span className="tb-char tb-hot" data-hit="anxi">西</span><span className="tb-char tb-bo">》</span>
            </div>
    
            <p className="text-center text-[21px] text-[#6d6152] mt-4">
              按一下 <b className="tb-key" data-hit="yuan">元二</b>，看看他是誰；按一下 <b className="tb-key" data-hit="anxi">安西</b>，看看他要去多遠的地方。
            </p>
            <div className="tb-tip" id="tbTip">這首詩是王維送別好友「元二」，他要出使「安西」。先按一按題目上紅色的字吧。</div>
    
            {/* 元二介紹 */}
            <div id="tbYuan" className="hidden mt-6 tb-panel">
              <div className="grid md:grid-cols-3 gap-5 md:gap-7 items-start">
                <div className="md:col-span-1">
                  <img className="tb-photo tb-photo-half" src="https://gips2.baidu.com/it/u=1493952520,3668461243&fm=3174&app=3174&f=JPEG&wm=1,baiduai3,0,0,13,9&wmo=5,5?w=864&h=1152" alt="元二畫像" />
                  <p className="text-[16px] text-[#8a7a62] mt-2 text-center">元二畫像 · 依唐代使臣服制繪</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-[25px] font-bold">元二 <span className="text-[18px] text-[#8a7a62] font-normal">姓元，家中排行第二 · 王維的好朋友</span></p>
                  <p className="text-[21px] leading-relaxed mt-2.5">元二姓元，在家裡排行第二，是王維的好朋友。史書沒有記下他的名字，只知道他奉命去很遠的安西做事。</p>
                  <p className="text-[21px] leading-relaxed mt-2">出發前，王維在渭城請他喝酒送行。這一去，要向西走幾千里，所以詩裡既捨不得，也滿是祝福。</p>
                  <div className="mt-3 px-4 py-3 rounded-xl bg-[rgba(179,64,47,.06)] border border-[rgba(179,64,47,.25)]">
                    <p className="text-[19px] text-[#6d6152]">小提示：唐人愛用「排行」叫朋友，「元二」就是「元家二哥」，叫得親切。再按一下「元二」，這段介紹會收起來。</p>
                  </div>
                </div>
              </div>
            </div>
    
            {/* 安西 · 史料古地圖 */}
            <div id="tbAnxi" className="hidden mt-7 tb-panel">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[24px] font-bold">唐代 · 出使西域圖</p>
                <span className="chip px-3 py-1 text-[18px]">按地點看風景</span>
              </div>
              <p className="text-[19px] text-[#8a7a62] mt-1.5">依照古人地志「計里畫方」的畫法繪成，一格約百里。按地圖上的紅點，看看唐朝那裡的樣子。</p>
    
              <div className="map3d">
                <div className="map3d-plane">
                  <svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                    <text x="500" y="50" text-anchor="middle" font-family="KaiTi,STKaiti,serif" font-size="33" fill="#3a352d" opacity=".82">唐 · 出使西域圖</text>
                    <text x="500" y="76" text-anchor="middle" font-family="KaiTi,STKaiti,serif" font-size="17" fill="#8a7a62" opacity=".8">計里畫方　每方折地百里</text>
    
                    <path d="M596,308 L632,254 L662,300 L696,246 L728,294 L760,244 L792,292" fill="none" stroke="#8a7a62" stroke-width="4.5" stroke-linejoin="round" opacity=".5"/>
                    <path d="M616,326 L640,290 L668,324 L694,286 L722,322 L748,284" fill="none" stroke="#8a7a62" stroke-width="3" stroke-linejoin="round" opacity=".34"/>
                    <text x="700" y="352" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">隴山</text>
    
                    <path d="M74,246 L112,184 L144,232 L180,174 L214,226 L248,170 L282,222 L316,176 L348,226" fill="none" stroke="#7d8a7a" stroke-width="4.5" stroke-linejoin="round" opacity=".5"/>
                    <text x="150" y="152" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">天山</text>
                    <path d="M100,486 L134,440 L166,482 L200,434 L234,478 L266,432 L298,476" fill="none" stroke="#8a7a62" stroke-width="3.6" stroke-linejoin="round" opacity=".38"/>
                    <text x="170" y="520" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">昆侖山</text>
    
                    <path d="M986,236 C902,254 842,304 792,360 C742,416 662,434 598,474 C522,520 442,524 362,498" fill="none" stroke="#7f9fb0" stroke-width="7" stroke-linecap="round" opacity=".42"/>
                    <text x="900" y="212" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">黃河</text>
                    <path d="M916,320 C860,332 812,354 774,384" fill="none" stroke="#7f9fb0" stroke-width="6" stroke-linecap="round" opacity=".42"/>
                    <text x="892" y="356" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">渭水</text>
    
                    <g fill="#b59a6c" opacity=".55">
                      <circle cx="250" cy="330" r="2.4"/><circle cx="284" cy="352" r="2.4"/><circle cx="318" cy="332" r="2.4"/><circle cx="352" cy="356" r="2.4"/><circle cx="386" cy="338" r="2.4"/>
                      <circle cx="268" cy="392" r="2.4"/><circle cx="302" cy="410" r="2.4"/><circle cx="336" cy="392" r="2.4"/><circle cx="370" cy="412" r="2.4"/><circle cx="404" cy="396" r="2.4"/>
                      <circle cx="452" cy="368" r="2.4"/><circle cx="486" cy="388" r="2.4"/><circle cx="520" cy="372" r="2.4"/><circle cx="554" cy="392" r="2.4"/>
                    </g>
                    <text x="300" y="446" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".8">大漠</text>
    
                    <path d="M760,452 L690,392 C640,362 612,350 586,340 C540,322 506,310 470,300 C440,292 420,284 400,276 C356,260 336,256 318,252 C288,244 264,238 242,232 C216,224 196,214 176,206" fill="none" stroke="#b3402f" stroke-width="5" stroke-dasharray="13 9" stroke-linecap="round" opacity=".82"/>
    
                    <text x="548" y="322" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".85">涼州</text>
                    <text x="452" y="282" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".85">玉門關</text>
                    <text x="392" y="246" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".85">伊州</text>
                    <text x="300" y="232" font-family="KaiTi,STKaiti,serif" font-size="19" fill="#6d6152" opacity=".85">西州</text>
                  </svg>
                  <button className="map-dot" data-place="changan" style={{ left: '76%', top: '73%' }}><span className="map-dot-in"><i></i><b>長安</b></span></button>
                  <button className="map-dot" data-place="weicheng" style={{ left: '69%', top: '63%' }}><span className="map-dot-in"><i></i><b>渭城</b></span></button>
                  <button className="map-dot" data-place="anxi" style={{ left: '17.6%', top: '33%' }}><span className="map-dot-in"><i></i><b>安西</b></span></button>
                </div>
              </div>
    
              <div className="tb-dist">
                <h4>走了多遠？走了多久？</h4>
                <div className="tb-dist-row">
                  <b>長安 → 渭城</b><span>約四十里（今天約二十公里）</span><em>快馬半天就到，走路要走上一天</em>
                </div>
                <div className="tb-dist-row">
                  <b>長安 → 安西</b><span>約七千里（今天約三千多公里）</span><em>驛馬不停趕路，最快也要三四十天；平常的隊伍要走兩三個月</em>
                </div>
                <p className="text-[17px] text-[#8a7a62] mt-2">唐代每隔三十里設一個驛站，驛馬一站接一站地換；最急的公文才可日行三百里，送人的隊伍要慢得多。</p>
              </div>
    
              <div id="vrBox" className="hidden mt-5 tb-panel">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[25px] font-bold" id="vrName">長安</p>
                  <span className="chip px-3 py-1 text-[18px]">VR 古風寫實全景圖 · 可左右拖動環視，滾輪或 ＋ － 可拉近看出更多細節</span>
                </div>
                <div className="vr-stage" id="vrStage">
                  <div className="vr-pan" id="vrPan"></div>
                  <span className="vr-badge">唐朝 · 依史料復原繪製</span>
                  <div className="vr-hint">← 按住畫面左右拖動環視 · 滾輪或按鈕可拉近拉遠 →</div>
                  <div className="vr-zoom">
                    <button type="button" className="vz-btn" id="vrZoomIn" title="拉近">＋</button>
                    <button type="button" className="vz-btn" id="vrZoomOut" title="拉遠">－</button>
                  </div>
                </div>
                <p className="text-[21px] leading-relaxed mt-3" id="vrDesc"></p>
              </div>
            </div>
          </div>
        </div>
      </section>
  );
}
