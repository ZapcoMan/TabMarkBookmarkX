import { describe, expect, it } from 'vitest';
import {
  createNavState,
  deriveNavState,
  pushNavHistory,
  stepNavHistory,
} from '@/shared/nav-state';

const HOME = 'src/sidepanel/index.html';

describe('nav-state', () => {
  it('creates an initial state containing only the home page', () => {
    const state = createNavState(HOME);
    expect(state).toEqual({ history: [HOME], currentIndex: 0 });
    expect(deriveNavState(state)).toMatchObject({
      canGoBack: false,
      canGoForward: false,
      url: HOME,
      historyLength: 1,
      currentIndex: 0,
    });
  });

  it('pushes new entries and skips consecutive duplicates', () => {
    let state = createNavState(HOME);
    state = pushNavHistory(state, 'https://a.com', HOME);
    state = pushNavHistory(state, 'https://a.com', HOME);
    state = pushNavHistory(state, 'https://b.com', HOME);
    expect(state.history).toEqual([HOME, 'https://a.com', 'https://b.com']);
    expect(state.currentIndex).toBe(2);
    expect(deriveNavState(state)).toMatchObject({
      canGoBack: true,
      canGoForward: false,
      url: 'https://b.com',
    });
  });

  it('truncates the forward branch when pushing after going back', () => {
    let state = createNavState(HOME);
    state = pushNavHistory(state, 'https://a.com', HOME);
    state = pushNavHistory(state, 'https://b.com', HOME);
    state = stepNavHistory(state, -1) ?? state;
    expect(deriveNavState(state).canGoForward).toBe(true);
    state = pushNavHistory(state, 'https://c.com', HOME);
    expect(state.history).toEqual([HOME, 'https://a.com', 'https://c.com']);
    expect(state.currentIndex).toBe(2);
  });

  it('recovers an empty history by seeding the home page', () => {
    const state = pushNavHistory({ history: [], currentIndex: -1 }, 'https://a.com', HOME);
    expect(state).toEqual({ history: [HOME, 'https://a.com'], currentIndex: 1 });
  });

  it('drops the oldest entries beyond the max length and keeps the pointer valid', () => {
    let state = createNavState(HOME);
    for (let i = 0; i < 5; i += 1) {
      state = pushNavHistory(state, `https://site-${i}.com`, HOME, 3);
    }
    expect(state.history).toEqual(['https://site-2.com', 'https://site-3.com', 'https://site-4.com']);
    expect(state.currentIndex).toBe(2);
    expect(deriveNavState(state).url).toBe('https://site-4.com');
  });

  it('steps within bounds and returns null when out of range', () => {
    let state = createNavState(HOME);
    state = pushNavHistory(state, 'https://a.com', HOME);
    expect(stepNavHistory(state, 1)).toBeNull();
    const back = stepNavHistory(state, -1);
    expect(back).toEqual({ history: state.history, currentIndex: 0 });
    expect(stepNavHistory(back ?? state, -1)).toBeNull();
    expect(stepNavHistory(state, 2)).toBeNull();
  });
});
