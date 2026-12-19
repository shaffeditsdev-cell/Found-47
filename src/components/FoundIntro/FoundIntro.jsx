import { useEffect, useState, useCallback } from 'react';
import './FoundIntro.css';
import logo from './assets/logo.png';
import f from './assets/f.png';
import o from './assets/o.png';
import u from './assets/u.png';
import n from './assets/n.png';
import d from './assets/d.png';
import mark from './assets/mark.png';
import create from './assets/create.png';
import connect from './assets/connect.png';
import curate from './assets/curate.png';

// Positions are percentages of the full logo canvas (936x276).
const PIECES = [
  { img: f, kind: 'l', i: 0, l: 1.603, t: 11.594, w: 9.295, h: 57.246 },
  { img: o, kind: 'l', i: 1, l: 11.004, t: 11.594, w: 17.094, h: 57.246 },
  { img: u, kind: 'l', i: 2, l: 28.739, t: 11.594, w: 13.889, h: 57.246 },
  { img: n, kind: 'l', i: 3, l: 43.162, t: 11.594, w: 17.201, h: 57.246 },
  { img: d, kind: 'l', i: 4, l: 61.111, t: 11.594, w: 13.034, h: 57.246 },
  { img: mark, kind: 'm', i: 0, l: 76.068, t: 2.536, w: 22.329, h: 96.377 },
  { img: create, kind: 't', i: 0, l: 1.603, t: 73.188, w: 19.551, h: 14.855 },
  { img: connect, kind: 't', i: 1, l: 25.427, t: 73.188, w: 24.573, h: 14.855 },
  { img: curate, kind: 't', i: 2, l: 54.38, t: 73.188, w: 19.765, h: 14.855 },
];

const ORBS = [
  [12, 20, 220, 22, 0, 0.14, '232,211,168'], [30, 78, 150, 18, 6, 0.10, '201,169,158'],
  [48, 12, 260, 26, 3, 0.10, '246,241,231'], [66, 62, 120, 15, 9, 0.18, '232,211,168'],
  [78, 24, 240, 24, 12, 0.14, '246,241,231'], [90, 80, 170, 19, 2, 0.10, '201,169,158'],
  [20, 50, 100, 16, 14, 0.18, '246,241,231'], [58, 90, 200, 21, 8, 0.10, '232,211,168'],
  [86, 46, 130, 17, 5, 0.14, '201,169,158'],
];

const DURATION = 7600; // ms before auto-exit
const EXIT_MS = 1200;

// onExit fires as the fade-out begins, so the page can start its own entrance underneath
export default function FoundIntro({ onDone, onExit, oncePerSession = true, showSkip = true }) {
  const [phase, setPhase] = useState(() =>
    oncePerSession && typeof sessionStorage !== 'undefined' && sessionStorage.getItem('found47-intro')
      ? 'gone' : 'play'
  );

  const exit = useCallback(() => setPhase((p) => (p === 'play' ? 'out' : p)), []);

  useEffect(() => {
    if (phase !== 'play') return;
    const t = setTimeout(exit, DURATION);
    return () => clearTimeout(t);
  }, [phase, exit]);

  useEffect(() => {
    if (phase === 'out') {
      onExit && onExit();
      try { sessionStorage.setItem('found47-intro', '1'); } catch (e) {}
      const t = setTimeout(() => { setPhase('gone'); onDone && onDone(); }, EXIT_MS);
      return () => clearTimeout(t);
    }
    if (phase === 'gone') onDone && onDone();
  }, [phase, onDone, onExit]);

  // lock page scroll while the intro is on screen
  useEffect(() => {
    if (phase === 'gone') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div className={`fi ${phase === 'out' ? 'fi--out' : 'fi--play'}`} aria-label="Found47">
      <div className="fi__orbs" aria-hidden="true">
        {ORBS.map(([x, y, s, d, dl, o, c], k) => (
          <i key={k} style={{ left: x + '%', top: y + '%', '--s': s + 'px', '--d': d + 's', '--dl': '-' + dl + 's', '--o': o, '--c': c }} />
        ))}
      </div>
      <div className="fi__logo" role="img" aria-label="Found 47 – Create. Connect. Curate." style={{ '--logo': `url(${logo})` }}>
        {PIECES.map((p) => (
          <div key={p.img} className={`fi__g fi__g--${p.kind}`}
            style={{ left: p.l + '%', top: p.t + '%', width: p.w + '%', height: p.h + '%', '--i': p.i }}>
            <img src={p.img} alt="" />
          </div>
        ))}
        <div className="fi__shine" />
      </div>
      {showSkip && <button className="fi__skip" onClick={exit}>Skip</button>}
    </div>
  );
}
