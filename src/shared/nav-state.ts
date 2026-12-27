import type { SidePanelNavState } from '@/shared/types';

/** 侧栏导航历史上限，防止存储无限增长 */
export const MAX_NAV_HISTORY = 100;

export interface NavDerivedState {
  canGoBack: boolean;
  canGoForward: boolean;
  url: string;
  historyLength: number;
  currentIndex: number;
}

/** 创建一个只含首页的初始导航状态 */
export function createNavState(homePath: string): SidePanelNavState {
  return { history: [homePath], currentIndex: 0 };
}

/** 由导航状态派生前进/后退可用性与当前 URL */
export function deriveNavState(state: SidePanelNavState): NavDerivedState {
  const currentIndex = state.currentIndex;
  return {
    canGoBack: currentIndex > 0,
    canGoForward: currentIndex >= 0 && currentIndex < state.history.length - 1,
    url: state.history[currentIndex] ?? '',
    historyLength: state.history.length,
    currentIndex,
  };
}

/** 在当前指针后追加一条历史记录（截断前进分支），并限制最大长度（保留最新条目） */
export function pushNavHistory(
  state: SidePanelNavState,
  url: string,
  homePath: string,
  maxLength = MAX_NAV_HISTORY,
): SidePanelNavState {
  let history = [...state.history];
  let currentIndex = state.currentIndex;
  if (history.length === 0) {
    history = [homePath];
    currentIndex = 0;
  }
  if (currentIndex < history.length - 1) {
    history = history.slice(0, currentIndex + 1);
  }
  if (history[currentIndex] !== url) {
    history = [...history.slice(0, currentIndex + 1), url];
    currentIndex += 1;
  }
  if (history.length > maxLength) {
    const overflow = history.length - maxLength;
    history = history.slice(overflow);
    currentIndex = Math.max(0, currentIndex - overflow);
  }
  return { history, currentIndex };
}

/** 按方向步进历史指针，越界返回 null */
export function stepNavHistory(state: SidePanelNavState, delta: number): SidePanelNavState | null {
  const nextIndex = state.currentIndex + delta;
  if (nextIndex < 0 || nextIndex >= state.history.length) return null;
  return { history: state.history, currentIndex: nextIndex };
}
