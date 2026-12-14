import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRng, rngShuffle } from './rng.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CARDS_CATALOG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/cards.json'), 'utf-8')
);
const LEGENDARY_CATALOG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/legendaryCards.json'), 'utf-8')
);

export class CardDeck {
  constructor({ allowedIds = null, allowedLegendaryIds = null, rng = null } = {}) {
    this.catalog = CARDS_CATALOG;
    this.legendaryCatalog = LEGENDARY_CATALOG;
    this.allowedIds = allowedIds ? new Set(allowedIds) : null;
    this.allowedLegendaryIds = allowedLegendaryIds ? new Set(allowedLegendaryIds) : null;
    this._rng = typeof rng === 'function' ? rng : createRng();
    this.drawPile = [];
    this.discardPile = [];
    this.limbo = [];
    this._stockSeq = 0;
    this._instanceSeq = 0;
    this.buildAndShuffle();
  }

  setRng(rng) {
    this._rng = typeof rng === 'function' ? rng : createRng();
  }

  resetSequences() {
    this._stockSeq = 0;
    this._instanceSeq = 0;
  }

  moveToLimbo(card) {
    if (!card) return;
    const alreadyInLimbo = this.limbo.some(
      c => c === card || (card.instanceId && c.instanceId === card.instanceId)
    );
    if (!alreadyInLimbo) {
      this.limbo.push(card);
    }
  }

  releaseFromLimbo(card) {
    if (!card) return;
    const idx = this.limbo.findIndex(
      c => c === card || (card.instanceId && c.instanceId === card.instanceId)
    );
    if (idx !== -1) {
      this.limbo.splice(idx, 1);
    }
    this.discard(card);
  }

  getTotalCatalogCopies() {
    return this.catalog.reduce((sum, card) => sum + (card.copies || 0), 0);
  }

  getActiveCatalog() {
    if (!this.allowedIds) return this.catalog;
    return this.catalog.filter(c => this.allowedIds.has(c.id));
  }

  getActiveLegendaryCatalog() {
    if (!this.allowedLegendaryIds) return this.legendaryCatalog;
    const filtered = this.legendaryCatalog.filter(c => this.allowedLegendaryIds.has(c.id));
    return filtered.length > 0 ? filtered : this.legendaryCatalog;
  }

  getCardDef(cardId) {
    return (
      this.catalog.find(c => c.id === cardId) ||
      this.legendaryCatalog.find(c => c.id === cardId) ||
      null
    );
  }

  buildAndShuffle(allowedIds = undefined, allowedLegendaryIds = undefined, { preserveLimbo = false } = {}) {
    if (allowedIds !== undefined) {
      this.allowedIds = allowedIds ? new Set(allowedIds) : null;
    }
    if (allowedLegendaryIds !== undefined) {
      this.allowedLegendaryIds = allowedLegendaryIds ? new Set(allowedLegendaryIds) : null;
    }
    this.drawPile = [];
    this.discardPile = [];
    if (!preserveLimbo) {
      this.limbo = [];
    }
    for (const card of this.getActiveCatalog()) {
      const copies = card.copies || 2;
      for (let i = 0; i < copies; i++) {
        this.drawPile.push(this.createInstance(card));
      }
    }
    this.shuffle(this.drawPile);
  }

  expandPool(newIds = [], newLegendaryIds = null) {
    const added = [];
    if (this.allowedIds instanceof Set) {
      for (const id of newIds || []) {
        if (this.allowedIds.has(id)) continue;
        const card = this.catalog.find(c => c.id === id);
        if (!card) continue;
        this.allowedIds.add(id);
        added.push(id);
        const copies = card.copies || 2;
        for (let i = 0; i < copies; i++) {
          this.drawPile.push(this.createInstance(card));
        }
      }
      if (added.length > 0) {
        this.shuffle(this.drawPile);
      }
    }
    if (newLegendaryIds && this.allowedLegendaryIds instanceof Set) {
      for (const legId of newLegendaryIds) {
        if (this.legendaryCatalog.some(c => c.id === legId)) {
          this.allowedLegendaryIds.add(legId);
        }
      }
    }
    return added;
  }

  createInstance(card) {
    this._instanceSeq += 1;
    const seqHex = (this._instanceSeq & 0xffffff).toString(16).padStart(6, '0');
    const randHex = Math.floor(this._rng() * 0x10000).toString(16).padStart(4, '0');
    return {
      ...card,
      instanceId: `${seqHex}${randHex}`
    };
  }

  cloneNormalCard(card) {
    if (!card || card.isLegendary) return null;
    const baseDef = this.getCardDef(card.id) || card;
    return this.createInstance(baseDef);
  }

  shuffle(arr) {
    return rngShuffle(arr, this._rng);
  }

  // Reserve every opening sabotage before drawing any additional cards.
  dealOpeningHands(count, handSize, demo = false) {
    const hands = Array.from({ length: count }, (_, i) => {
      const index = this.drawPile.findLastIndex(card =>
        card.type === 'sabotage' && (demo && i === 0 ? card.id === 'squid_ink' : card.id !== 'point_thief')
      );
      if (index < 0) throw new Error('Missing opening sabotage in active deck');
      return this.drawPile.splice(index, 1);
    });
    for (const hand of hands) hand.push(...this.draw(handSize - 1));
    return hands;
  }

  draw(count = 1) {
    const drawn = [];
    for (let i = 0; i < count; i++) {
      if (this.drawPile.length === 0) {
        if (this.discardPile.length > 0) {
          this.drawPile = this.shuffle([...this.discardPile]);
          this.discardPile = [];
        } else {
          this.buildAndShuffle(undefined, undefined, { preserveLimbo: true });
        }
      }
      drawn.push(this.drawPile.pop());
    }
    return drawn;
  }

  drawNormalCard() {
    return this.draw(1)[0] || null;
  }

  discard(card) {
    if (card && !card.isLegendary) {
      const alreadyDiscarded = this.discardPile.some(
        c => c === card || (card.instanceId && c.instanceId === card.instanceId)
      );
      if (!alreadyDiscarded) {
        this.discardPile.push(card);
      }
    }
  }

  drawLegendary() {
    const pool = this.getActiveLegendaryCatalog();
    const picked = pool[Math.floor(this._rng() * pool.length)];
    return this.createInstance(picked);
  }

  generateMerchantStock(count = 4, priceMultiplier = 1) {
    const shuffledCatalog = this.shuffle([...this.getActiveCatalog()]);
    const mult = Number.isFinite(priceMultiplier) && priceMultiplier > 0 ? priceMultiplier : 1;
    this._stockSeq += 1;
    const seq = this._stockSeq;
    return shuffledCatalog.slice(0, count).map((card, idx) => ({
      stockId: `stock_${seq}_${idx}`,
      card: this.createInstance(card),
      baseCost: card.cost,
      cost: Math.round(card.cost * mult),
      sold: false
    }));
  }
}
