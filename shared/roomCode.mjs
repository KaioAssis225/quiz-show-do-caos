export const ROOM_CODE_LENGTH = 4;

export function normalizeRoomCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

export function isRoomCode(value) {
  return value?.length === ROOM_CODE_LENGTH && /^[A-Z0-9]+$/.test(value);
}
