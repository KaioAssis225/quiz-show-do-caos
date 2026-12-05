export const CHARACTERS = [
  { id: 'craque_filho', label: 'Craque Filho', emoji: '⚽', color: 'from-orange-400 to-red-700', botArchetype: 'apostador' },
  { id: 'betao', label: 'Betão', emoji: '⌚', color: 'from-amber-400 to-red-800', botArchetype: 'caotico' },
  { id: 'lulu', label: 'Lulu', emoji: '🛁', color: 'from-sky-400 to-blue-800', botArchetype: 'cranio' },
  { id: 'serginho_caridoso', label: 'Serginho Caridoso', emoji: '🚪', color: 'from-fuchsia-500 to-cyan-700', botArchetype: 'defensor' },
  { id: 'xuxu', label: 'Xuxu', emoji: '⭐', color: 'from-pink-400 to-fuchsia-800', botArchetype: 'cranio' },
  { id: 'menina_sandalia', label: 'Menina da Sandália', emoji: '👡', color: 'from-violet-400 to-purple-800', botArchetype: 'defensor' },
  { id: 'gravida_itu', label: 'Grávida de Itu', emoji: '🤰', color: 'from-lime-400 to-pink-700', botArchetype: 'defensor' },
  { id: 'mana_aria', label: 'Mana Aria', emoji: '🦜', color: 'from-teal-400 to-emerald-800', botArchetype: 'cranio' },
  { id: 'sorrisao', label: 'Sorrisão', emoji: '🛹', color: 'from-amber-400 to-orange-800', botArchetype: 'apostador' },
  { id: 'cachorro_orelha', label: 'Cachorro Orelha', emoji: '🐶', color: 'from-yellow-400 to-amber-800', botArchetype: 'apostador' },
  { id: 'davi_britto', label: 'Davi Britto', emoji: '🗣️', color: 'from-cyan-400 to-blue-800', botArchetype: 'caotico' },
  { id: 'chorao', label: 'Chorão', emoji: '🎤', color: 'from-red-600 to-neutral-950', botArchetype: 'caotico' },
  { id: 'supla', label: 'Supla', emoji: '⚡', color: 'from-yellow-400 to-rose-700', botArchetype: 'caotico' }
];

export const CHARACTERS_BY_ID = new Map(CHARACTERS.map(character => [character.id, character]));
