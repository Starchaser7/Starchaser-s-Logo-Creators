
export enum AppState {
  HOME,
  GENERATING_LOGOS,
  SELECTING_LOGO,
  ANIMATION_PROMPT,
  GENERATING_VIDEO,
  VIDEO_READY,
}

export type AspectRatio = '16:9' | '9:16';

export type Tab = 'describe' | 'upload';
