import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { LinkedText } from './LinkedText';

it('links only web URLs and leaves HTML, line breaks and punctuation literal', () => {
  const text = '출처 (https://example.org/a(b)?q=1&x=2).\nhttp://example.org/#part! <a href="https://bad.test">x</a> <img onerror=alert(1)> javascript:alert(1) ftp://example.org https://';
  const { container } = render(<LinkedText text={text} />);
  expect(container.textContent).toBe(text);
  expect(container.querySelector('img')).toBeNull();
  const links = Array.from(container.querySelectorAll('a'));
  expect(links.map(a => a.getAttribute('href'))).toEqual(['https://example.org/a(b)?q=1&x=2', 'http://example.org/#part']);
  for (const a of links) {
    expect(a.target).toBe('_blank');
    expect(a.rel).toBe('noopener noreferrer nofollow ugc');
  }
});

it('normalizes the destination without changing the visible address', () => {
  const text = 'HTTPS://EXAMPLE.ORG https://user@example.org javascript:alert(1)';
  const { container } = render(<LinkedText text={text} />);
  expect(container.textContent).toBe(text);
  expect(container.querySelectorAll('a')).toHaveLength(1);
  expect(container.querySelector('a')?.getAttribute('href')).toBe('https://example.org/');
});
