/**
 * Thematic visual presets and stage climates for all 9 bosses in server/data/bosses.json.
 * Pure module (Node ESM safe — zero DOM/browser access).
 */
export const BOSS_VISUALS = Object.freeze({
  inflation_dragon: {
    spotA: '#EF4444',
    spotB: '#FACC15',
    border: '#F59E0B',
    accent: '#22C55E',
    bgTint: 'linear-gradient(135deg, rgba(127, 29, 29, 0.92) 0%, rgba(180, 83, 9, 0.88) 55%, rgba(43, 7, 12, 0.96) 100%)',
    climate: 'sparks',
    label: 'Chuva de Boletos em Chamas'
  },
  deadline_octopus: {
    spotA: '#9333EA',
    spotB: '#EF4444',
    border: '#F43F5E',
    accent: '#F8FAFC',
    bgTint: 'linear-gradient(135deg, rgba(59, 7, 100, 0.94) 0%, rgba(153, 27, 27, 0.88) 58%, rgba(23, 7, 36, 0.96) 100%)',
    climate: 'timer',
    label: 'Relógios Derretendo'
  },
  wifi_hydra: {
    spotA: '#22D3EE',
    spotB: '#EC4899',
    border: '#38BDF8',
    accent: '#E879F9',
    bgTint: 'linear-gradient(135deg, rgba(8, 47, 73, 0.94) 0%, rgba(88, 28, 135, 0.88) 55%, rgba(9, 13, 38, 0.96) 100%)',
    climate: 'glitch',
    label: 'Interferência Sem Sinal'
  },
  yeti_freeze: {
    spotA: '#38BDF8',
    spotB: '#E0F2FE',
    border: '#7DD3FC',
    accent: '#BAE6FD',
    bgTint: 'linear-gradient(135deg, rgba(12, 74, 110, 0.94) 0%, rgba(3, 105, 161, 0.88) 52%, rgba(8, 28, 56, 0.96) 100%)',
    climate: 'snow',
    label: 'Nevasca Glacial'
  },
  tax_lion: {
    spotA: '#FACC15',
    spotB: '#DC2626',
    border: '#FDE047',
    accent: '#10B981',
    bgTint: 'linear-gradient(135deg, rgba(120, 53, 15, 0.92) 0%, rgba(153, 27, 27, 0.86) 55%, rgba(28, 16, 8, 0.96) 100%)',
    climate: 'ledger',
    label: 'Malha Fina & Carimbos'
  },
  chaos_joker: {
    spotA: '#A855F7',
    spotB: '#A3E635',
    border: '#C084FC',
    accent: '#FACC15',
    bgTint: 'linear-gradient(135deg, rgba(88, 28, 135, 0.94) 0%, rgba(63, 98, 18, 0.84) 55%, rgba(24, 10, 48, 0.96) 100%)',
    climate: 'cards',
    label: 'Ciclone de Cartas'
  },
  sudden_judge: {
    spotA: '#1D4ED8',
    spotB: '#FACC15',
    border: '#FDE047',
    accent: '#EF4444',
    bgTint: 'linear-gradient(135deg, rgba(23, 37, 84, 0.95) 0%, rgba(127, 29, 29, 0.86) 58%, rgba(9, 13, 38, 0.96) 100%)',
    climate: 'spotlight',
    label: 'Tribunal do Cronômetro'
  },
  casino_tycoon: {
    spotA: '#E11D48',
    spotB: '#FDE047',
    border: '#FACC15',
    accent: '#FB7185',
    bgTint: 'linear-gradient(135deg, rgba(136, 19, 55, 0.94) 0%, rgba(146, 64, 14, 0.88) 55%, rgba(36, 7, 18, 0.96) 100%)',
    climate: 'roulette',
    label: 'Mesa VIP de Las Vegas'
  },
  purple_owl: {
    spotA: '#9333EA',
    spotB: '#F97316',
    border: '#C084FC',
    accent: '#FDE047',
    bgTint: 'linear-gradient(135deg, rgba(76, 29, 149, 0.94) 0%, rgba(154, 52, 18, 0.88) 58%, rgba(24, 9, 45, 0.96) 100%)',
    climate: 'speech',
    label: 'Ofensiva Multilíngue'
  }
});

const DEFAULT_BOSS_VISUAL = Object.freeze({
  spotA: '#DC2626',
  spotB: '#FACC15',
  border: '#FDE047',
  accent: '#F97316',
  bgTint: 'linear-gradient(135deg, rgba(127, 29, 29, 0.92) 0%, rgba(154, 52, 18, 0.88) 55%, rgba(43, 7, 12, 0.96) 100%)',
  climate: 'sparks',
  label: 'Invasão do Chefão'
});

/**
 * Returns the visual theme preset for a boss ID, with a safe fallback.
 * @param {string} bossId
 */
export function getBossVisual(bossId) {
  if (bossId && Object.hasOwn(BOSS_VISUALS, bossId)) {
    return BOSS_VISUALS[bossId];
  }
  return DEFAULT_BOSS_VISUAL;
}
