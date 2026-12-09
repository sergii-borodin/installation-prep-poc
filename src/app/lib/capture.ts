import type { PhotoShape } from "./data";

export type FrameRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** object-fit: cover. scale and offsets map stage pixels onto the video frame. */
export function coverMap(
  containerW: number,
  containerH: number,
  videoW: number,
  videoH: number,
) {
  const scale = Math.max(containerW / videoW, containerH / videoH);
  const offsetX = (containerW - videoW * scale) / 2;
  const offsetY = (containerH - videoH * scale) / 2;
  return { scale, offsetX, offsetY };
}

/**
 * Region of the preview that is saved.
 * Wide + portrait: 16:9, inset 16px, centred vertically.
 * Wide + landscape: largest centred 16:9, drawn without a dim.
 * Standard: the whole preview.
 */
export function captureWindow(
  containerW: number,
  containerH: number,
  shape: PhotoShape,
  landscape: boolean,
): FrameRect {
  if (shape === "standard" || containerW <= 0 || containerH <= 0) {
    return { x: 0, y: 0, width: Math.max(0, containerW), height: Math.max(0, containerH) };
  }

  if (!landscape) {
    let width = Math.max(0, containerW - 32);
    let height = (width * 9) / 16;
    if (height > containerH) {
      height = containerH;
      width = (height * 16) / 9;
    }
    return {
      x: (containerW - width) / 2,
      y: (containerH - height) / 2,
      width,
      height,
    };
  }

  const target = 16 / 9;
  let width = containerW;
  let height = width / target;
  if (height > containerH) {
    height = containerH;
    width = height * target;
  }
  return {
    x: (containerW - width) / 2,
    y: (containerH - height) / 2,
    width,
    height,
  };
}

/** Stage window → video pixels, using the cover mapping above. */
export function sourceRect(
  windowRect: FrameRect,
  containerW: number,
  containerH: number,
  videoW: number,
  videoH: number,
): FrameRect {
  const { scale, offsetX, offsetY } = coverMap(containerW, containerH, videoW, videoH);
  let sx = (windowRect.x - offsetX) / scale;
  let sy = (windowRect.y - offsetY) / scale;
  let sw = windowRect.width / scale;
  let sh = windowRect.height / scale;

  if (sx < 0) {
    sw += sx;
    sx = 0;
  }
  if (sy < 0) {
    sh += sy;
    sy = 0;
  }
  if (sx + sw > videoW) sw = videoW - sx;
  if (sy + sh > videoH) sh = videoH - sy;

  return {
    x: sx,
    y: sy,
    width: Math.max(1, sw),
    height: Math.max(1, sh),
  };
}

/** Longest edge of the saved JPEG is 1920px. */
export function outputSize(sourceW: number, sourceH: number) {
  const width = Math.max(1, Math.min(1920, Math.round(sourceW)));
  const height = Math.max(1, Math.round(width * (sourceH / sourceW)));
  return { width, height };
}
