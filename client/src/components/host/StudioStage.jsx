import React from 'react';
import { getBossVisual } from '../../utils/bossVisuals.js';
import { phaseToLighting } from '../../utils/lighting.js';
import { isReducedMotionActive } from '../../utils/reduceFx.js';

const LIGHTING_PRESETS = {
  studio: {
    bg: 'linear-gradient(180deg, #0b1033 0%, #161d52 54%, #090d26 100%)',
    spotA: 'rgba(250, 204, 21, 0.24)',
    spotB: 'rgba(56, 189, 248, 0.22)',
    spotC: 'rgba(236, 72, 153, 0.22)'
  },
  decision: {
    bg: 'linear-gradient(180deg, #0b1033 0%, #1e1b4b 54%, #090d26 100%)',
    spotA: 'rgba(56, 189, 248, 0.28)',
    spotB: 'rgba(129, 140, 248, 0.24)',
    spotC: 'rgba(56, 189, 248, 0.14)'
  },
  warm: {
    bg: 'linear-gradient(180deg, #170e28 0%, #2e1065 52%, #090d26 100%)',
    spotA: 'rgba(245, 158, 11, 0.28)',
    spotB: 'rgba(236, 72, 153, 0.24)',
    spotC: 'rgba(250, 204, 21, 0.18)'
  },
  focus: {
    bg: 'linear-gradient(180deg, #06091b 0%, #0e1438 56%, #050714 100%)',
    spotA: 'rgba(254, 249, 195, 0.22)',
    spotB: 'rgba(56, 189, 248, 0.16)',
    spotC: 'rgba(250, 204, 21, 0.14)'
  },
  reveal: {
    bg: 'linear-gradient(180deg, #091c26 0%, #11354a 52%, #090d26 100%)',
    spotA: 'rgba(16, 185, 129, 0.28)',
    spotB: 'rgba(250, 204, 21, 0.28)',
    spotC: 'rgba(56, 189, 248, 0.18)'
  },
  backstage: {
    bg: 'linear-gradient(180deg, #1b0d26 0%, #3b1749 52%, #100c18 100%)',
    spotA: 'rgba(245, 158, 11, 0.3)',
    spotB: 'rgba(196, 166, 255, 0.22)',
    spotC: 'rgba(250, 204, 21, 0.2)'
  },
  arena: {
    bg: 'linear-gradient(180deg, #1a0f36 0%, #241759 54%, #090d26 100%)',
    spotA: 'rgba(56, 189, 248, 0.26)',
    spotB: 'rgba(236, 72, 153, 0.26)',
    spotC: 'rgba(250, 204, 21, 0.2)'
  },
  boss: {
    bg: 'linear-gradient(180deg, #2b070c 0%, #4c0a0a 54%, #160406 100%)',
    spotA: 'rgba(220, 38, 38, 0.34)',
    spotB: 'rgba(250, 204, 21, 0.24)',
    spotC: 'rgba(239, 68, 68, 0.22)'
  },
  apotheosis: {
    bg: 'linear-gradient(180deg, #1e1333 0%, #3a1f47 50%, #090d26 100%)',
    spotA: 'rgba(253, 224, 71, 0.34)',
    spotB: 'rgba(236, 72, 153, 0.26)',
    spotC: 'rgba(250, 204, 21, 0.3)'
  }
};

const CLIMATE_TEXTURES = {
  sparks:
    'radial-gradient(circle at 20% 25%, rgba(250,204,21,0.22) 0 2px, transparent 3px), radial-gradient(circle at 75% 40%, rgba(239,68,68,0.28) 0 2px, transparent 3px)',
  timer:
    'repeating-conic-gradient(from 0deg at 50% 42%, rgba(244,63,94,0.08) 0deg 8deg, transparent 8deg 30deg)',
  glitch:
    'repeating-linear-gradient(0deg, rgba(34,211,238,0.08) 0px, rgba(34,211,238,0.08) 2px, transparent 2px, transparent 8px)',
  snow:
    'radial-gradient(circle at 18% 22%, rgba(224,242,254,0.34) 0 2px, transparent 3px), radial-gradient(circle at 64% 62%, rgba(186,230,253,0.28) 0 2.5px, transparent 4px), radial-gradient(circle at 84% 28%, rgba(255,255,255,0.28) 0 1.5px, transparent 3px)',
  ledger:
    'repeating-linear-gradient(90deg, rgba(250,204,21,0.06) 0px, rgba(250,204,21,0.06) 1px, transparent 1px, transparent 48px)',
  cards:
    'repeating-linear-gradient(125deg, rgba(163,230,53,0.08) 0px, rgba(163,230,53,0.08) 3px, transparent 3px, transparent 44px)',
  spotlight:
    'radial-gradient(ellipse at 50% 18%, rgba(253,224,71,0.2) 0%, transparent 56%)',
  roulette:
    'repeating-conic-gradient(from 12deg at 50% 50%, rgba(250,204,21,0.07) 0deg 12deg, rgba(225,29,72,0.06) 12deg 24deg)',
  speech:
    'radial-gradient(ellipse at 25% 28%, rgba(192,132,252,0.18) 0%, transparent 45%), radial-gradient(ellipse at 78% 32%, rgba(249,115,22,0.16) 0%, transparent 45%)'
};

/**
 * 6-layer continuous 2.5D TV studio stage for HostView:
 * Z-0 horizon + vignette, Z-1 volumetric spotlight cones + boss climate,
 * Z-2 perspective floor (rotateX(62deg)), Z-3 podiumSlot, Z-4 children/hud, Z-5 overlaySlot.
 */
export function StudioStage({
  lighting,
  phase,
  isBossRound = false,
  bossId = null,
  podiumSlot = null,
  overlaySlot = null,
  className = '',
  children
}) {
  const activeLighting = lighting || phaseToLighting(phase, isBossRound);
  const preset = LIGHTING_PRESETS[activeLighting] || LIGHTING_PRESETS.studio;
  const isBossLighting = activeLighting === 'boss';
  const bossVisual = isBossLighting && bossId ? getBossVisual(bossId) : null;
  const reduceMotion = isReducedMotionActive();

  const stageStyle = {
    '--stage-bg': bossVisual ? bossVisual.bgTint : preset.bg,
    '--spot-a': bossVisual ? bossVisual.spotA : preset.spotA,
    '--spot-b': bossVisual ? bossVisual.spotB : preset.spotB,
    '--spot-c': preset.spotC
  };

  return (
    <div
      data-lighting={activeLighting}
      data-boss={isBossLighting && bossId ? bossId : undefined}
      style={stageStyle}
      className={`studio-stage relative min-h-screen overflow-hidden flex flex-col text-white ${className}`}
    >
      {/* Z-0: Studio Horizon Gradient + Lens Vignette */}
      <div
        data-stage-layer="z0"
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-0 ${
          reduceMotion ? '' : 'transition-[background] duration-500 ease-in-out'
        }`}
        style={{ background: 'var(--stage-bg)' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 48%, rgba(4, 6, 18, 0.72) 100%)'
          }}
        />
      </div>

      {/* Z-1: 3 Volumetric Spotlight Cones (mix-blend-mode: screen) + Active Boss Climate */}
      <div
        data-stage-layer="z1"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
      >
        {/* Left Spotlight Cone */}
        <div
          className={`absolute -top-12 left-[6%] h-[92vh] w-[42vw] origin-top opacity-75 ${
            reduceMotion ? '' : 'transition-all duration-500 ease-in-out'
          }`}
          style={{
            mixBlendMode: 'screen',
            background:
              'conic-gradient(from 162deg at 50% 0%, transparent 0deg, var(--spot-a) 18deg, transparent 38deg)',
            transform: 'rotate(-8deg)'
          }}
        />
        {/* Center Overhead Spotlight Cone */}
        <div
          className={`absolute -top-12 left-1/2 h-[95vh] w-[52vw] -translate-x-1/2 origin-top opacity-80 ${
            reduceMotion ? '' : 'transition-all duration-500 ease-in-out'
          }`}
          style={{
            mixBlendMode: 'screen',
            background:
              'conic-gradient(from 165deg at 50% 0%, transparent 0deg, var(--spot-c) 16deg, transparent 34deg)'
          }}
        />
        {/* Right Spotlight Cone */}
        <div
          className={`absolute -top-12 right-[6%] h-[92vh] w-[42vw] origin-top opacity-75 ${
            reduceMotion ? '' : 'transition-all duration-500 ease-in-out'
          }`}
          style={{
            mixBlendMode: 'screen',
            background:
              'conic-gradient(from 162deg at 50% 0%, transparent 0deg, var(--spot-b) 18deg, transparent 38deg)',
            transform: 'rotate(8deg)'
          }}
        />

        {/* Boss CSS Climate Layer (active only when lighting === 'boss' && bossId) */}
        {bossVisual && (
          <div
            data-boss-climate={bossVisual.climate}
            className={`absolute inset-0 ${reduceMotion ? 'opacity-35' : 'opacity-70 transition-opacity duration-500'}`}
            style={{
              backgroundImage: CLIMATE_TEXTURES[bossVisual.climate] || CLIMATE_TEXTURES.sparks,
              backgroundSize: bossVisual.climate === 'snow' ? '140px 140px' : '100% 100%'
            }}
          />
        )}
      </div>

      {/* Z-2: Perspective Reflective Studio Floor (perspective 1100px + rotateX 62deg) */}
      <div
        data-stage-layer="z2"
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[2] h-[42vh] overflow-hidden"
        style={{ perspective: '1100px' }}
      >
        <div
          className={`mx-auto h-full w-[140%] -ml-[20%] origin-bottom ${
            reduceMotion ? '' : 'transition-all duration-500 ease-in-out'
          }`}
          style={{
            transform: 'rotateX(62deg)',
            backgroundImage: `
              radial-gradient(ellipse at 50% 25%, var(--spot-a), transparent 58%),
              radial-gradient(ellipse at 50% 80%, rgba(250, 204, 21, 0.12), transparent 60%),
              repeating-linear-gradient(90deg, rgba(255,255,255,0.045) 0px, rgba(255,255,255,0.045) 1px, transparent 1px, transparent 64px),
              repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 44px)
            `,
            borderTop: '2px solid rgba(250, 204, 21, 0.22)'
          }}
        />
      </div>

      {/* Z-3: Foreground Podiums / Benches Slot */}
      {podiumSlot && (
        <div data-stage-layer="z3" className="relative z-[3]">
          {podiumSlot}
        </div>
      )}

      {/* Z-4: Main Stage HUD & Phase Content */}
      <div
        data-stage-layer="z4"
        className={`relative z-[4] flex-1 flex flex-col ${
          !reduceMotion && activeLighting === 'studio' ? 'stage-breathing' : ''
        }`}
      >
        {children}
      </div>

      {/* Z-5: Stage Overlays (CardCutIn, Stamps, Confetti) */}
      {overlaySlot && (
        <div data-stage-layer="z5" className="pointer-events-none fixed inset-0 z-[5]">
          {overlaySlot}
        </div>
      )}
    </div>
  );
}
