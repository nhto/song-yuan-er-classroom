type HtmlPanelProps = {
  html: string;
};

/** Renders legacy panel markup verbatim so existing app.js selectors keep working. */
export function HtmlPanel({ html }: HtmlPanelProps) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}