// 최소한의 YouTube IFrame API 타입
export type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(v: number): void;
  unMute(): void;
  destroy(): void;
};
type YTNamespace = {
  Player: new (el: HTMLElement, opts: {
    width: number; height: number; videoId: string;
    playerVars?: Record<string, number | string>;
    events?: {
      onReady?: () => void;
      onStateChange?: (e: { data: number }) => void;
      onError?: (e: { data: number }) => void;
    };
  }) => YTPlayer;
  PlayerState: { PLAYING: number; PAUSED: number; ENDED: number; BUFFERING: number };
};
declare global {
  interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void }
}

let loading: Promise<YTNamespace> | null = null;
export function loadYouTube(): Promise<YTNamespace> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (loading) return loading;
  loading = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT as YTNamespace); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  });
  return loading;
}

/** youtu.be/ID, watch?v=ID, shorts/ID, embed/ID, 또는 ID 그대로 → { id, start } */
export function parseYouTube(input: string): { id: string | null; start: number | null } {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return { id: s, start: null };
  let url: URL;
  try { url = new URL(s.startsWith('http') ? s : `https://${s}`); } catch { return { id: null, start: null }; }
  let id: string | null = null;
  if (url.hostname.includes('youtu.be')) id = url.pathname.slice(1, 12);
  else if (url.searchParams.get('v')) id = url.searchParams.get('v');
  else {
    const m = url.pathname.match(/\/(shorts|embed|live)\/([\w-]{11})/);
    if (m) id = m[2];
  }
  const t = url.searchParams.get('t') ?? url.searchParams.get('start');
  return { id: id && /^[\w-]{11}$/.test(id) ? id : null, start: t ? parseTime(t) : null };
}

/** "47", "0:47", "1:02.5", "1m2s" → 초 */
export function parseTime(v: string): number | null {
  const s = v.trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  const hms = s.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/);
  if (hms && (hms[1] || hms[2] || hms[3])) return Number(hms[1] ?? 0) * 3600 + Number(hms[2] ?? 0) * 60 + Number(hms[3] ?? 0);
  const parts = s.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

export function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const r = Math.round((sec - m * 60) * 10) / 10;
  const ss = Number.isInteger(r) ? String(r).padStart(2, '0') : r.toFixed(1).padStart(4, '0');
  return `${m}:${ss}`;
}
