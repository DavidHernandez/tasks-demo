import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

function render(text: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = renderMarkdown(text);
  return container;
}

describe('renderMarkdown', () => {
  it('shows raw HTML as text without creating elements', () => {
    const html = render('<img src=x onerror=alert(1)>\n\n<script>alert(1)</script>');
    expect(html.querySelector('img')).toBeNull();
    expect(html.querySelector('script')).toBeNull();
    expect(html.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(html.textContent).toContain('<script>alert(1)</script>');
  });

  it('creates no link for javascript: or data: targets', () => {
    const html = render('[x](javascript:alert(1)) and [y](data:text/html,<b>hi</b>)');
    expect(html.querySelectorAll('a')).toHaveLength(0);
    expect(html.innerHTML).not.toContain('href="javascript:');
    expect(html.innerHTML).not.toContain('href="data:');
  });

  it('renders the HTML-and-javascript content of the spec scenario as text', () => {
    const html = render('<img src=x onerror=alert(1)>\n[x](javascript:alert(1))');
    expect(html.querySelector('img')).toBeNull();
    expect(html.querySelector('a')).toBeNull();
    expect(html.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('renders an image as its alt text', () => {
    const html = render('![a chart](https://x/y.png)');
    expect(html.querySelector('img')).toBeNull();
    expect(html.textContent?.trim()).toBe('a chart');
  });

  it('opens links in a new tab without the opener or referrer', () => {
    const link = render('[site](https://example.com)').querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://example.com');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('keeps http and mailto links', () => {
    const links = [...render('[a](http://a.test) [b](mailto:b@c.test)').querySelectorAll('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['http://a.test', 'mailto:b@c.test']);
  });

  it('linkifies a bare URL', () => {
    const link = render('See https://example.com/page for more').querySelector('a')!;
    expect(link.getAttribute('href')).toBe('https://example.com/page');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('renders ordinary Markdown', () => {
    const html = render('# Hello\n\n**bold**');
    expect(html.querySelector('h1')?.textContent).toBe('Hello');
    expect(html.querySelector('strong')?.textContent).toBe('bold');
  });
});
