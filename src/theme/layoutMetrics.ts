export const PAGE_HORIZONTAL_PADDING = 14;
export const PAGE_BOTTOM_PADDING = 24;

export const STICKY_TOP_GAP = 4;
export const STICKY_CONTROL_HEIGHT = 44;
export const STICKY_BOTTOM_GAP = 10;
export const STICKY_CONTENT_GAP = 15;

export function getStickyBlockHeight(topInset: number): number {
  return topInset + STICKY_TOP_GAP + STICKY_CONTROL_HEIGHT + STICKY_BOTTOM_GAP;
}
