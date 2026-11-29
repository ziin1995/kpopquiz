'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadYouTube, type YTPlayer } from '@/lib/youtube';

/**
 * 유튜브 영상의 [start, start+clip] 구간만 재생하는 숨김 플레이어.
 * 영상 제목이 노출되면 정답이 보이므로 화면 밖에 둔다.
 * play()는 반드시 클릭 핸들러 안에서 호출해야 모바일(iOS)에서도 소리가 난다.
 */
export function useClip(videoId: string | null, start: number, clip: number) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingStop = useRef(false);
  const startRef = useRef(start);
  const clipRef = useRef(clip);
  startRef.current = start;
  clipRef.current = clip;
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<number | null>(null);

  useEffect(() => {
    if (!videoId || !host.current) return;
    let destroyed = false;
    setReady(false); setError(null); setPlaying(false);
    const el = document.createElement('div');
    host.current.appendChild(el);
    loadYouTube().then((YT) => {
      if (destroyed) return;
      player.current = new YT.Player(el, {
        width: 200, height: 200, videoId,
        playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3, start: Math.floor(startRef.current) },
        events: {
          onReady: () => { if (!destroyed) { player.current?.setVolume(100); setReady(true); } },
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.PLAYING) {
              setPlaying(true);
              if (pendingStop.current) {
                pendingStop.current = false;
                if (stopTimer.current) clearTimeout(stopTimer.current);
                stopTimer.current = setTimeout(() => { player.current?.pauseVideo(); setPlaying(false); }, clipRef.current * 1000);
              }
            } else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
              setPlaying(false);
            }
          },
          onError: (e) => setError(e.data),
        },
      });
    });
    return () => {
      destroyed = true;
      if (stopTimer.current) clearTimeout(stopTimer.current);
      try { player.current?.destroy(); } catch { /* ignore */ }
      player.current = null;
      if (host.current) host.current.innerHTML = '';
    };
  }, [videoId]);

  const play = useCallback(() => {
    const p = player.current;
    if (!p) return;
    if (stopTimer.current) clearTimeout(stopTimer.current);
    pendingStop.current = true;
    p.unMute();
    p.seekTo(startRef.current, true);
    p.playVideo();
  }, []);

  const Host = <div ref={host} className="yt-host" aria-hidden="true" />;
  return { Host, play, ready, playing, error };
}
