import { describe, expect, it } from 'vitest';
import {
  appendSidePanelView,
  filterSafeUrls,
  isEmbeddableUrl,
  isSafeNavigationUrl,
} from '@/shared/url-safety';

describe('url-safety', () => {
  it('allows navigable protocols', () => {
    expect(isSafeNavigationUrl('https://example.com')).toBe(true);
    expect(isSafeNavigationUrl('http://example.com')).toBe(true);
    expect(isSafeNavigationUrl('chrome://history')).toBe(true);
    expect(isSafeNavigationUrl('chrome-extension://abc/page.html')).toBe(true);
    expect(isSafeNavigationUrl('edge://settings')).toBe(true);
    expect(isSafeNavigationUrl('about:blank')).toBe(true);
    expect(isSafeNavigationUrl('file:///C:/tmp/a.html')).toBe(true);
  });

  it('blocks script-bearing and dangerous protocols', () => {
    expect(isSafeNavigationUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('JavaScript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeNavigationUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeNavigationUrl('blob:https://example.com/uuid')).toBe(false);
  });

  it('blocks whitespace/control-char obfuscation', () => {
    expect(isSafeNavigationUrl('  javascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('jav\tascript:alert(1)')).toBe(false);
    expect(isSafeNavigationUrl('java\nscript:alert(1)')).toBe(false);
  });

  it('rejects empty/relative/invalid input', () => {
    expect(isSafeNavigationUrl('')).toBe(false);
    expect(isSafeNavigationUrl('   ')).toBe(false);
    expect(isSafeNavigationUrl('example.com')).toBe(false);
    expect(isSafeNavigationUrl('/relative/path')).toBe(false);
  });

  it('embeddable only allows http/https', () => {
    expect(isEmbeddableUrl('https://example.com')).toBe(true);
    expect(isEmbeddableUrl('http://example.com')).toBe(true);
    expect(isEmbeddableUrl('chrome://history')).toBe(false);
    expect(isEmbeddableUrl('javascript:alert(1)')).toBe(false);
    expect(isEmbeddableUrl('file:///C:/a.html')).toBe(false);
  });

  it('filterSafeUrls keeps order and drops unsafe', () => {
    const input = ['https://a.com', 'javascript:alert(1)', 'http://b.com', 'data:text/html,x'];
    expect(filterSafeUrls(input)).toEqual(['https://a.com', 'http://b.com']);
  });

  it('appendSidePanelView appends the view flag idempotently for embeddable urls only', () => {
    expect(appendSidePanelView('https://example.com/a')).toBe('https://example.com/a?sidepanel_view=true');
    expect(appendSidePanelView('https://example.com/a?x=1')).toBe('https://example.com/a?x=1&sidepanel_view=true');
    expect(appendSidePanelView('https://example.com/a?sidepanel_view=true')).toBe(
      'https://example.com/a?sidepanel_view=true',
    );
    expect(appendSidePanelView('chrome://history')).toBe('chrome://history');
    expect(appendSidePanelView('javascript:alert(1)')).toBe('javascript:alert(1)');
    expect(appendSidePanelView('not a url')).toBe('not a url');
  });
});