import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';

const day = 86400000;
const ratio = (num, den) => den ? Math.round(num / den * 1000) / 1000 : null;

export function aggregate(events, environment = 'production', now = Date.now()) {
  const rooms = new Set(), played = new Set(), starts = new Set(), finishes = new Set();
  const hosts = new Map();
  const totals = { waitMs:0, waits:0, readyMs:0, readyCount:0, cards:0, reactions:0, revealMs:0, reveals:0 };
  const phases = { preparation:0, reading:0, question:0 };
  let rounds = 0, rematches = 0, seconds = 0, teams = 0, finals = 0, ready = 0;
  for (const e of events) {
    if (e?.environment !== environment || !e.room_id) continue;
    const time = Date.parse(e.ts);
    if (!Number.isFinite(time) || time > now) continue;
    const key = e.room_id + '/' + e.match_index;
    if (e.event === 'room_created') rooms.add(e.room_id);
    if (e.event === 'match_started' && !starts.has(key)) {
      starts.add(key);
      played.add(e.room_id);
      if (e.rematch) rematches++;
      if (e.host_device_hash) {
        const days = hosts.get(e.host_device_hash) || new Set();
        days.add(Math.floor(time / day));
        hosts.set(e.host_device_hash, days);
      }
    }
    if (e.event === 'round_completed' && e.phase_durations_ms) {
      rounds++;
      if (e.ended_by_ready) ready++;
      for (const k in phases) phases[k] += e.phase_durations_ms[k] || 0;
    }
    if (e.event === 'match_over' && !finishes.has(key)) {
      finishes.add(key);
      seconds += e.duration_s || 0;
      if (e.experience?.teams) teams++;
      if (e.experience?.final) finals++;
      for (const k in totals) totals[k] += e.experience?.[k] || 0;
    }
  }
  let eligible = 0, returns = 0;
  for (const days of hosts.values()) {
    const first = Math.min(...days);
    if (Math.floor(now / day) <= first + 7) continue;
    eligible++;
    if ([...days].some(d => d > first && d <= first + 7)) returns++;
  }
  return {
    ambiente: environment, salasCriadas: rooms.size, salasComPartida: played.size,
    iniciadas: starts.size, concluidas: finishes.size, revanchesIniciadas: rematches,
    equipesConcluidas: teams, finaisDisputadas: finals,
    duracaoMediaSegundos: ratio(seconds,finishes.size), rodadasRegulares: rounds,
    encerradasPorPronto: ready,
    mediasSegundos: {
      preparacao: ratio(phases.preparation,1000*rounds), leitura: ratio(phases.reading,1000*rounds),
      resposta: ratio(phases.question,1000*rounds), revelacao: ratio(totals.revealMs,1000*totals.reveals),
      atePronto: ratio(totals.readyMs,1000*totals.readyCount),
      esperaAposResponder: ratio(totals.waitMs,1000*totals.waits)
    },
    respostasMedidas: totals.waits, cartasHumanas: totals.cards, reacoes: totals.reactions,
    anfitrioesElegiveis: eligible, voltaramD1aD7: returns, proporcaoRetorno: ratio(returns,eligible)
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.env.TELEMETRY_DIR || fileURLToPath(new URL('../server/telemetry/',import.meta.url));
  const events = [];
  let invalid = 0;
  for (const file of (fs.existsSync(dir) ? fs.readdirSync(dir) : []).sort()) {
    if (!/^events-\d{4}-\d{2}-\d{2}\.jsonl$/.test(file)) continue;
    const input = fs.createReadStream(path.join(dir,file), 'utf8');
    for await (const line of createInterface({ input, crlfDelay:Infinity })) {
      try {
        const event = JSON.parse(line);
        if (['room_created','match_started','round_completed','match_over'].includes(event?.event)) events.push(event);
      } catch { invalid++; }
    }
  }
  console.log(JSON.stringify({ ...aggregate(events, process.argv.includes('--local') ? 'local' : 'production'),
    linhasInvalidas: invalid },null,2));
}
