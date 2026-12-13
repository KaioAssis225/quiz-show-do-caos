import { memo, useEffect } from 'react';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

/*
 * Estúdio de auditório 2.5D (cenário vetorial, sem imagens).
 * Camadas Z-0 → Z-5 (identidade-visual-projeto/02): parede/telão LED, anfiteatro em degraus,
 * treliças + canhões de luz, piso de palco em CSS 3D, plateia da frente e vinheta de lente.
 * Todas as camadas SVG compartilham o mesmo viewBox + "slice" para alinharem em qualquer tela.
 */

const VB = '0 0 1600 900';
const FIT = 'xMidYMax slice';
const CX = 800;
const CY = 790;

// PRNG determinístico (mulberry32): plateia idêntica a cada render, sem Math.random no JSX.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seeded(2026);
const GLOW = ['#38BDF8', '#EC4899', '#FACC15'];
const pickPose = (r) => (r < 0.13 ? 'arms' : r < 0.25 ? 'stick' : r < 0.33 ? 'phone' : 'sit');

// Degraus do anfiteatro (do mais interno ao mais externo).
const TIERS = [0, 1, 2, 3].map((k) => ({ k, rx: 600 + k * 170, ry: 270 + k * 104 }));
const INNER = { rx: 470, ry: 190 };
const halfEllipse = ({ rx, ry }) => `M ${CX - rx} ${CY} A ${rx} ${ry} 0 0 1 ${CX + rx} ${CY} Z`;
const arcLine = ({ rx, ry }) => `M ${CX - rx} ${CY} A ${rx} ${ry} 0 0 1 ${CX + rx} ${CY}`;

const TIER_CROWD = TIERS.map(({ k, rx, ry }) => {
  const n = 20 + k * 7;
  return Array.from({ length: n }, (_, i) => {
    const th = Math.PI * (0.035 + (0.93 * (i + 0.5 + (rand() - 0.5) * 0.55)) / n);
    const s = (1.02 - k * 0.13) * (1 + 0.5 * (1 - Math.sin(th)));
    return {
      id: `${k}-${i}`,
      x: CX + (rx - 46) * Math.cos(th),
      y: CY - (ry - 30) * Math.sin(th),
      s: Number(s.toFixed(3)),
      pose: pickPose(rand()),
      glow: GLOW[Math.floor(rand() * 3)],
      delay: `${(rand() * 2.4).toFixed(2)}s`
    };
  });
});

const FRONT_CROWD = [
  { y: 236, s: 1.75, step: 104, offset: 20 },
  { y: 262, s: 2.45, step: 150, offset: 70 }
].flatMap((row, r) =>
  Array.from({ length: Math.ceil(1700 / row.step) }, (_, i) => ({
    id: `f${r}-${i}`,
    x: row.offset + i * row.step + (rand() - 0.5) * 30,
    y: row.y + (rand() - 0.5) * 8,
    s: row.s,
    pose: pickPose(rand()),
    glow: GLOW[Math.floor(rand() * 3)],
    delay: `${(rand() * 2.4).toFixed(2)}s`
  }))
);

// Escadas radiais entre os degraus (corredores do anfiteatro).
const AISLES = [0.2, 0.37, 0.63, 0.8].map((f) => {
  const th = Math.PI * f;
  const a = TIERS[0];
  const b = TIERS[TIERS.length - 1];
  return {
    x1: CX + INNER.rx * Math.cos(th), y1: CY - INNER.ry * Math.sin(th),
    x2: CX + (b.rx + 40) * Math.cos(th), y2: CY - (b.ry + 40) * Math.sin(th),
    mx: CX + a.rx * Math.cos(th)
  };
});

// Treliça metálica 2.5D: dois banzos + diagonais em zigue-zague.
function trussPath([x1, y1], [x2, y2], w = 24, step = 28) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const nx = (-uy * w) / 2;
  const ny = (ux * w) / 2;
  const p = (t, side) => `${(x1 + ux * t + nx * side).toFixed(1)} ${(y1 + uy * t + ny * side).toFixed(1)}`;
  let d = `M ${p(0, -1)} L ${p(len, -1)} M ${p(0, 1)} L ${p(len, 1)} M ${p(0, -1)}`;
  for (let t = step, side = 1; t <= len; t += step, side = -side) d += ` L ${p(t, side)}`;
  return d;
}

const TRUSSES = [
  trussPath([-60, 74], [1660, 74], 26),
  trussPath([-40, 330], [540, 80], 22),
  trussPath([1640, 330], [1060, 80], 22)
];

// Canhões de luz presos na treliça; cada um projeta um feixe volumétrico cruzado.
const SPOTS = [
  { x: 300, y: 88, aim: 330, color: 'cyan', delay: '0s', dur: '9s' },
  { x: 610, y: 88, aim: 180, color: 'gold', delay: '1.2s', dur: '11s' },
  { x: 990, y: 88, aim: -180, color: 'gold', delay: '2.4s', dur: '10s' },
  { x: 1300, y: 88, aim: -330, color: 'pink', delay: '0.6s', dur: '8.5s' },
  { x: 170, y: 270, aim: 520, color: 'pink', delay: '3s', dur: '12s' },
  { x: 1430, y: 270, aim: -520, color: 'cyan', delay: '1.8s', dur: '10.5s' }
];
const SPOT_COLOR = { cyan: '#38BDF8', gold: '#FACC15', pink: '#EC4899' };

const LED_BARS = Array.from({ length: 13 }, (_, i) => i);

const FLASH_SPOTS = [
  { left: '9%', top: '58%', delay: '0.4s' },
  { left: '21%', top: '41%', delay: '2.6s' },
  { left: '83%', top: '44%', delay: '1.3s' },
  { left: '92%', top: '61%', delay: '4.1s' },
  { left: '16%', top: '88%', delay: '3.3s' },
  { left: '71%', top: '90%', delay: '5.2s' },
  { left: '44%', top: '93%', delay: '1.9s' }
];

function Person({ p }) {
  return (
    <g transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s})`}>
      <g className={`caos-aud-person is-${p.pose}`} style={{ animationDelay: p.delay }}>
        {p.pose === 'arms' && <path className="caos-aud-arm" d="M-10 -23 L-19 -54 M10 -23 L19 -54" />}
        {(p.pose === 'stick' || p.pose === 'phone') && <path className="caos-aud-arm" d="M10 -23 L17 -52" />}
        <circle cy="-38" r="9.5" />
        <path d="M-16 4 C-16 -18 -10 -28 0 -28 C10 -28 16 -18 16 4 Z" />
        {p.pose === 'stick' && (
          <g className="caos-aud-stick" style={{ animationDelay: p.delay }}>
            <line x1="17" y1="-52" x2="22" y2="-80" stroke={p.glow} strokeWidth="9" opacity="0.3" />
            <line x1="17" y1="-52" x2="22" y2="-80" stroke={p.glow} strokeWidth="3.5" />
          </g>
        )}
        {p.pose === 'phone' && (
          <>
            <circle cx="17" cy="-60" r="11" fill="#E0F2FE" opacity="0.16" />
            <rect x="12" y="-67" width="10" height="14" rx="2" fill="#E0F2FE" />
          </>
        )}
      </g>
    </g>
  );
}

/** Atualiza --px/--py (−1…1) no elemento raiz via requestAnimationFrame; desligado com movimento reduzido. */
function useStageParallax(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || isReducedMotionActive()) return undefined;
    if (window.matchMedia && !window.matchMedia('(pointer: fine)').matches) return undefined;

    let frame = 0;
    let x = 0;
    let y = 0;
    const onMove = (event) => {
      x = (event.clientX / window.innerWidth) * 2 - 1;
      y = (event.clientY / window.innerHeight) * 2 - 1;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        el.style.setProperty('--px', x.toFixed(3));
        el.style.setProperty('--py', y.toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref]);
}

export default memo(function AuditoriumStage25D({ menuRef }) {
  useStageParallax(menuRef);
  return (
    <div className="caos-auditorium" aria-hidden="true">
      {/* Z-0/Z-2 — parede do fundo + telão LED + anfiteatro em degraus */}
      <svg className="caos-aud-layer caos-aud-tiers" viewBox={VB} preserveAspectRatio={FIT}>
        <defs>
          <linearGradient id="caosTierFace" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#161D52" />
            <stop offset="1" stopColor="#0B1033" />
          </linearGradient>
          <pattern id="caosLedPixels" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#070a1f" />
            <circle cx="4" cy="4" r="1.7" fill="#1E296B" />
          </pattern>
          <radialGradient id="caosLedGlow" cx="0.5" cy="0.62" r="0.6">
            <stop offset="0" stopColor="#EC4899" stopOpacity="0.5" />
            <stop offset="0.55" stopColor="#38BDF8" stopOpacity="0.18" />
            <stop offset="1" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {[...TIERS].reverse().map((tier) => (
          <g key={tier.k} className={`caos-aud-tier is-k${tier.k}`}>
            <path d={halfEllipse(tier)} fill="url(#caosTierFace)" />
            <path d={arcLine(tier)} className="caos-aud-rail" />
            <path d={arcLine({ rx: tier.rx - 6, ry: tier.ry - 6 })} className="caos-aud-aislelights" />
            <g className="caos-aud-row">
              {TIER_CROWD[tier.k].map((p) => <Person key={p.id} p={p} />)}
            </g>
          </g>
        ))}

        {AISLES.map((a) => (
          <line key={a.mx} x1={a.x1} y1={a.y1} x2={a.x2} y2={a.y2} className="caos-aud-aisle" />
        ))}

        {/* Fosso do palco + telão LED com arcos de neon */}
        <path d={halfEllipse(INNER)} fill="#090D26" />
        <g className="caos-aud-ledwall">
          <rect x="560" y="610" width="480" height="180" rx="10" fill="url(#caosLedPixels)" />
          <rect x="560" y="610" width="480" height="180" rx="10" fill="url(#caosLedGlow)" />
          {LED_BARS.map((i) => (
            <rect
              key={i}
              className="caos-aud-eq"
              x={590 + i * 34}
              y="650"
              width="22"
              height="130"
              fill={i % 3 === 0 ? '#FACC15' : i % 3 === 1 ? '#38BDF8' : '#EC4899'}
              style={{ animationDelay: `${(i % 5) * 0.27}s` }}
            />
          ))}
          <path d={arcLine({ rx: 300, ry: 170 })} className="caos-aud-neon is-pink" />
          <path d={arcLine({ rx: 340, ry: 205 })} className="caos-aud-neon is-cyan" />
        </g>
      </svg>

      {/* Z-1 — treliças diagonais, canhões de luz e feixes volumétricos cruzados */}
      <svg className="caos-aud-layer caos-aud-rig" viewBox={VB} preserveAspectRatio="xMidYMin slice">
        <defs>
          {Object.entries(SPOT_COLOR).map(([name, color]) => (
            <linearGradient key={name} id={`caosBeam-${name}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.55" />
              <stop offset="0.45" stopColor={color} stopOpacity="0.16" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        <g className="caos-aud-beams">
          {SPOTS.map((s) => (
            <polygon
              key={`${s.x}-${s.y}`}
              className="caos-aud-beam"
              points={`${s.x - 7},${s.y + 30} ${s.x + 7},${s.y + 30} ${s.x + s.aim + 150},880 ${s.x + s.aim - 150},880`}
              fill={`url(#caosBeam-${s.color})`}
              style={{ transformOrigin: `${s.x}px ${s.y + 26}px`, animationDelay: s.delay, animationDuration: s.dur }}
            />
          ))}
        </g>

        {TRUSSES.map((d) => (
          <g key={d} className="caos-aud-truss">
            <path d={d} className="caos-aud-truss-shadow" />
            <path d={d} className="caos-aud-truss-metal" />
          </g>
        ))}

        {SPOTS.map((s) => (
          <g key={`can-${s.x}-${s.y}`} transform={`translate(${s.x} ${s.y}) rotate(${(-s.aim / 22).toFixed(1)})`}>
            <rect x="-4" y="-12" width="8" height="12" fill="#0b1033" />
            <rect x="-13" y="0" width="26" height="28" rx="5" className="caos-aud-can" />
            <ellipse cy="29" rx="11" ry="4.5" fill={SPOT_COLOR[s.color]} />
            <ellipse cy="29" rx="22" ry="9" fill={SPOT_COLOR[s.color]} opacity="0.25" />
          </g>
        ))}
      </svg>

      {/* Z-3 — piso de palco em perspectiva real (CSS 3D) + borda chanfrada com lâmpadas */}
      <div className="caos-aud-layer caos-aud-floorwrap">
        <div className="caos-aud-floor">
          <span className="caos-aud-floor-sheen" />
        </div>
        <div className="caos-aud-apron"><span className="caos-aud-apron-bulbs" /></div>
        <div className="caos-aud-steps" />
      </div>

      {/* Z-5 — plateia da frente (silhuetas perto da lente) */}
      <svg className="caos-aud-layer caos-aud-front" viewBox="0 0 1600 260" preserveAspectRatio={FIT}>
        {FRONT_CROWD.map((p) => <Person key={p.id} p={p} />)}
      </svg>

      {FLASH_SPOTS.map((spot) => (
        <span key={spot.left} className="caos-aud-flash" style={{ left: spot.left, top: spot.top, animationDelay: spot.delay }} />
      ))}

      <div className="caos-aud-vignette" />
    </div>
  );
});
