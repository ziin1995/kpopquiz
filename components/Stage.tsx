'use client';
import { FACES } from '@/lib/faces';

export type Mood = 'idle' | 'play' | 'happy' | 'sad';

/** 로고의 다섯 캐릭터. 노래가 나오면 춤추고, 맞히면 뛰고, 틀리면 처진다 */
export function Faces({ mood = 'idle' }: { mood?: Mood }) {
  return (
    <div className={`faces ${mood}`} aria-hidden="true">
      {FACES.map((f, i) => (
        <svg key={i} viewBox={`0 0 14 ${f.h}`} width={56} height={f.h * 4} shapeRendering="crispEdges" style={{ animationDelay: `${(i % 3) * -0.16}s` }}>
          {f.p.map(([c, d]) => <path key={c} fill={c} d={d} />)}
        </svg>
      ))}
    </div>
  );
}

/** 캐릭터가 위에서 내다보는 큰 재생 버튼 */
export function ClipButton({ playing, disabled, label, sub, onClick, mood }: {
  playing: boolean; disabled?: boolean; label: string; sub?: string; onClick: () => void; mood?: Mood;
}) {
  return (
    <div className="clipbtn">
      <Faces mood={mood ?? (playing ? 'play' : 'idle')} />
      <button type="button" className="btn block big" onClick={onClick} disabled={disabled}>
        <span className="ico" aria-hidden="true">{playing ? <i className="eq"><b /><b /><b /><b /></i> : <i className="tri" />}</span>
        <span>{label}</span>
      </button>
      {sub && <div className="disc-hint">{sub}</div>}
    </div>
  );
}
