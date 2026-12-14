/** 第一步 · 認識意象：HTML 大字精簡版示意圖（嵌入課堂） */
export function ImageryIntroDiagram() {
  return (
    <div className="imagery-intro-stage" id="imageryIntroStage" aria-label="甚麼是意象示意圖">
      <div className="imagery-intro-page" id="imageryIntroPage">
        <div className="imagery-intro-inner">
          <div className="imagery-intro-head">
            <h3 className="imagery-intro-title">甚麼是「意象」？</h3>
            <p className="imagery-intro-sub">
              <b>看得見的東西</b>　＋　<b>看不見的心情</b>
            </p>
          </div>

          <div className="imagery-intro-formula">
            <div className="imagery-intro-box see">
              <div className="tag">看 得 見</div>
              <div className="big">景物</div>
            </div>
            <div className="imagery-intro-op">＋</div>
            <div className="imagery-intro-box feel">
              <div className="tag">看 不 見</div>
              <div className="big">心情</div>
            </div>
            <div className="imagery-intro-op eq">＝</div>
            <div className="imagery-intro-box result">
              <div className="tag">合 起 來</div>
              <div className="big">意象</div>
            </div>
          </div>

          <div className="imagery-intro-card">
            <div className="imagery-intro-pic">
              <img
                src="/legacy/assets/imagery-intro-moon.png"
                alt="明月照窗前"
                loading="lazy"
              />
            </div>
            <div className="imagery-intro-txt">
              <div className="q">李白〈靜夜思〉</div>
              <div className="step">
                <i>看見</i>
                <span>窗外的月亮</span>
              </div>
              <div className="step feel">
                <i>心情</i>
                <span>想家了</span>
              </div>
              <div className="step">
                <i>意象</i>
                <span>
                  <b>月亮＝想念親人</b>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}