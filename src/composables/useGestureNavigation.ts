import { onBeforeUnmount, onMounted } from 'vue';

export function useGestureNavigation(onNavigateParent: () => void | Promise<void>) {
  let lastTrigger = 0;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;

  function canTrigger(): boolean {
    const now = Date.now();
    if (now - lastTrigger < 500) return false;
    lastTrigger = now;
    return true;
  }

  function handleWheel(event: WheelEvent): void {
    if (event.deltaMode !== 0) return;
    const horizontal = Math.abs(event.deltaX);
    const vertical = Math.abs(event.deltaY);
    if (horizontal > 220 && horizontal > vertical * 1.5 && canTrigger()) {
      void onNavigateParent();
    }
  }

  function handleTouchStart(event: TouchEvent): void {
    if (event.touches.length < 2) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
    touchStartTime = Date.now();
  }

  function handleTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length < 2) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    const duration = Date.now() - touchStartTime;
    if (dx > 200 && Math.abs(dx) > Math.abs(dy) * 1.5 && duration >= 150 && duration <= 1000 && canTrigger()) {
      void onNavigateParent();
    }
  }

  onMounted(() => {
    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
  });

  onBeforeUnmount(() => {
    window.removeEventListener('wheel', handleWheel);
    window.removeEventListener('touchstart', handleTouchStart);
    window.removeEventListener('touchend', handleTouchEnd);
  });
}
