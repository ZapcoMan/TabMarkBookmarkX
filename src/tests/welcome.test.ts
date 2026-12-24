import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WELCOME_USER_NAME,
  formatWelcomeTemplate,
  resolveWelcomeMessage,
  resolveWelcomeUserName,
} from '@/utils/welcome';

describe('welcome message helpers', () => {
  it('prefers the custom user name, then the legacy value, then the default', () => {
    expect(resolveWelcomeUserName('  Alice  ', 'Legacy')).toBe('Alice');
    expect(resolveWelcomeUserName('', 'Legacy')).toBe('Legacy');
    expect(resolveWelcomeUserName('   ', '   ')).toBe(DEFAULT_WELCOME_USER_NAME);
    expect(resolveWelcomeUserName(undefined, null)).toBe(DEFAULT_WELCOME_USER_NAME);
  });

  it('replaces greeting and name placeholders in custom templates', () => {
    expect(formatWelcomeTemplate('{greeting}, {name}!', { greeting: '早上好', name: '小明' })).toBe(
      '早上好, 小明!',
    );
    expect(
      formatWelcomeTemplate('{greeting}！{name}，欢迎回来 {name}', {
        greeting: '晚上好',
        name: 'A$&B',
      }),
    ).toBe('晚上好！A$&B，欢迎回来 A$&B');
  });

  it('falls back to the default greeting when custom welcome is disabled or empty', () => {
    expect(
      resolveWelcomeMessage({
        enabled: false,
        template: '自定义欢迎语',
        greeting: '早上好',
        userName: 'Sowhale',
      }),
    ).toBe('早上好, Sowhale!');
    expect(
      resolveWelcomeMessage({
        enabled: true,
        template: '   ',
        greeting: '下午好',
        userName: '小明',
      }),
    ).toBe('下午好, 小明!');
  });

  it('renders the trimmed custom template when enabled', () => {
    expect(
      resolveWelcomeMessage({
        enabled: true,
        template: '  {greeting}，{name} 欢迎回来！ ',
        greeting: '晚上好',
        userName: '小明',
      }),
    ).toBe('晚上好，小明 欢迎回来！');
  });

  it('clamps the user name length to 24 characters', () => {
    expect(resolveWelcomeUserName(' 123456789012345678901234567890 ', '')).toHaveLength(24);
  });
});
