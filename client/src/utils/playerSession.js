import { isRoomCode } from '../../../shared/roomCode.mjs';

export const PLAYER_SESSION_KEY = 'quiz_caos_session_v1';

export function readPlayerSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYER_SESSION_KEY));
    return isRoomCode(saved?.code) && typeof saved?.token === 'string' && saved.token ? saved : null;
  } catch {
    return null;
  }
}
