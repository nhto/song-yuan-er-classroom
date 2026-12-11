import panelHtml from './markup/panel-1.html?raw';
import { HtmlPanel } from './HtmlPanel';

/** 關卡二 · 全詩朗讀 */
export function Panel1() {
  return <HtmlPanel html={panelHtml} />;
}