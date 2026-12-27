import type { MessageRequest, MessageResponse } from './types';

export function sendMessage<T = MessageResponse>(message: MessageRequest): Promise<T | undefined> {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      resolve(undefined);
      return;
    }
    try {
      chrome.runtime.sendMessage(message, (response: unknown) => {
        if (chrome.runtime.lastError) {
          console.warn('[messaging]', chrome.runtime.lastError.message);
          resolve(undefined);
          return;
        }
        resolve(response as T);
      });
    } catch (error) {
      console.warn('[messaging] Failed to send message:', error);
      resolve(undefined);
    }
  });
}

export function sendTabMessage<T = MessageResponse>(
  tabId: number,
  message: MessageRequest,
): Promise<T | undefined> {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.tabs?.sendMessage) {
      resolve(undefined);
      return;
    }
    try {
      chrome.tabs.sendMessage(tabId, message, (response: unknown) => {
        if (chrome.runtime.lastError) {
          resolve(undefined);
          return;
        }
        resolve(response as T);
      });
    } catch {
      resolve(undefined);
    }
  });
}

export function onMessage(
  handler: (request: MessageRequest, sender: chrome.runtime.MessageSender) => unknown,
): void {
  if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return;
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (!request || typeof request !== 'object') return false;
    try {
      const result = handler(request as MessageRequest, sender);
      if (result === undefined) return false;
      if (result instanceof Promise) {
        result
          .then((value) => sendResponse(value))
          .catch((error: unknown) =>
            sendResponse({ success: false, error: error instanceof Error ? error.message : String(error) }),
          );
        return true;
      }
      // 同步结果也需调用 sendResponse，否则调用方收不到响应
      sendResponse(result);
      return false;
    } catch (error) {
      sendResponse({ success: false, error: error instanceof Error ? error.message : String(error) });
      return false;
    }
  });
}
