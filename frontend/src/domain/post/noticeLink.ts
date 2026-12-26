const LINK_LINE = /^(.{1,30}?)\s+(?:https?:\/\/)?www\.herpfree\.co\.kr(\/[a-z0-9/-]+)$/i;

export type NoticePart = { type: 'text'; text: string } | { type: 'link'; label: string; href: string };

/**
 * 공지 본문은 글만 저장된다. ‘버튼 이름 www.herpfree.co.kr/주소’로 끝나는 줄만 버튼으로 바꾼다.
 * 우리 사이트 안의 주소만 받으므로 다른 사이트로 나가는 버튼은 만들 수 없다.
 */
export function splitNoticeLinks(content: string): NoticePart[] {
  const parts: NoticePart[] = [];
  let lines: string[] = [];
  const flush = () => {
    const text = lines.join('\n').replace(/^\n+|\n+$/g, '');
    if (text) parts.push({ type: 'text', text });
    lines = [];
  };
  for (const line of content.replace(/\r\n?/g, '\n').split('\n')) {
    const match = LINK_LINE.exec(line.trim());
    if (match && !match[2].startsWith('//')) {
      flush();
      parts.push({ type: 'link', label: match[1], href: match[2] });
    } else {
      lines.push(line);
    }
  }
  flush();
  return parts;
}
