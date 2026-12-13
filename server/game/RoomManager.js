import { GameRoom } from './GameRoom.js';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000; // 30 minutos inativa
const ORPHAN_HOST_TTL_MS = 5 * 60 * 1000; // 5 minutos sem Host conectado

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
    this.cleanupInterval = setInterval(() => this.cleanupRooms(), 60 * 1000);
    if (this.cleanupInterval.unref) this.cleanupInterval.unref();
  }

  generateCode() {
    let code = '';
    do {
      code = Array.from({ length: 4 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
    } while (this.rooms.has(code));
    return code;
  }

  createRoom(hostSocketId) {
    const code = this.generateCode();
    const room = new GameRoom(code, hostSocketId, this.io);
    this.rooms.set(code, room);
    return room;
  }

  getRoom(code) {
    if (!code) return null;
    return this.rooms.get(String(code).trim().toUpperCase()) || null;
  }

  rejoinHost(code, hostToken, newSocketId) {
    const room = this.getRoom(code);
    if (!room) return { error: 'Sala não encontrada ou expirada.' };
    if (!hostToken || room.hostToken !== hostToken) {
      return { error: 'Token de Host inválido.' };
    }
    const oldHostSocketId = room.hostSocketId;
    room.hostSocketId = newSocketId;
    room.hostDisconnectedAt = null;
    room.touch();

    // Se o próprio Host também era jogador no mesmo socket, re-vincula o jogador!
    let hostPlayer = null;
    for (const p of room.players.values()) {
      if (!p.isBot && p.socketId === oldHostSocketId) {
        p.socketId = newSocketId;
        p.connected = true;
        hostPlayer = p;
        break;
      }
    }

    if (hostPlayer) room.reconcilePlayerActivity();
    else room.broadcastState();
    return {
      ok: true,
      room,
      hostPlayer
    };
  }

  destroyRoom(code, reason = 'manual') {
    const room = this.rooms.get(code);
    if (!room) return;
    room.destroy(reason);
    this.rooms.delete(code);
  }

  cleanupRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const idleTooLong = now - room.lastActivityAt > ROOM_IDLE_TTL_MS;
      const hostOrphaned = room.hostDisconnectedAt && now - room.hostDisconnectedAt > ORPHAN_HOST_TTL_MS;
      if (idleTooLong || hostOrphaned) {
        const reason = hostOrphaned ? 'orphan_host' : 'idle_ttl';
        this.destroyRoom(code, reason);
      }
    }
  }

  cleanIdleRooms() {
    return this.cleanupRooms();
  }

  handleDisconnect(socketId) {
    for (const room of this.rooms.values()) {
      if (room.hostSocketId === socketId) {
        room.hostDisconnectedAt = Date.now();
      }
      room.handleDisconnect(socketId);
    }
  }
}
