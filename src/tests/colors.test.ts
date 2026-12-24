import { describe, expect, it } from 'vitest';
import { adjustColor, getCachedColors, getCardGradientStyle } from '@/utils/colors';
import { validateImageFile } from '@/utils/image';

describe('colors and image utils', () => {
  it('clamps adjusted rgb values', () => {
    expect(adjustColor(250, 5, 100, 20)).toBe('255, 25, 120');
    expect(adjustColor(10, 10, 10, -40)).toBe('0, 0, 0');
  });

  it('produces gradients and tolerates empty cache', () => {
    const style = getCardGradientStyle({ primary: [10, 20, 30], secondary: [40, 50, 60] }, true);
    expect(style.background).toContain('linear-gradient');
    expect(style.background).toContain('rgba(10, 20, 30');
    expect(getCachedColors('missing')).toBeNull();
  });

  it('validates wallpaper upload files', () => {
    const textFile = new File(['hello'], 'a.txt', { type: 'text/plain' });
    expect(validateImageFile(textFile)).toBe('pleaseUploadImage');
    const tinyImage = new File(['x'], 'a.png', { type: 'image/png' });
    expect(validateImageFile(tinyImage)).toBeNull();
  });
});
