// Thumbs on a touch screen: the left half of the screen steers left, the right half right, both together slide, and a pedal in each
// bottom corner brakes (one per hand, so there is always a free thumb to steer). Pure: main.js gives the places.
/** side: 1 left, -1 right, 0 = a thumb that came down on a pedal and never steered. pad: 0 left pedal, 1 right pedal, -1 none. */
export class Thumbs {
  constructor() { this.all = new Map(); this.last = 0; }
  get size() { return this.all.size; }
  clear() { this.all.clear(); }
  /** A thumb lands. On a pedal it only brakes. */
  down(id, side, pad = -1) { const steers = this.steering(); if (pad < 0 && !steers.length) this.last = side; this.all.set(id, { side: pad < 0 ? side : 0, pad }); }
  /** A thumb slides; true when that changes something. From steering onto a pedal it brakes and keeps its side, so nobody loses the corner; off the pedal it steers again. */
  move(id, side, pad = -1) { const t = this.all.get(id); if (!t) return false; const old = t.side * 10 + t.pad; t.pad = pad; if (pad < 0) t.side = side; this.settle(); return old !== t.side * 10 + t.pad; }
  up(id) { const had = this.all.delete(id); if (had) this.settle(); return had; }
  steering() { return [...this.all.values()].filter((t) => t.pad < 0); }
  settle() { const l = this.steering(); if (l.length === 1) this.last = l[0].side; }
  /** { steer, gas, brake, hand }: the pedal is the down arrow of the keyboard: no gas, full brake, backwards once the car stands still. */
  read() {
    const pure = this.steering(), pads = [...this.all.values()].filter((t) => t.pad >= 0), from = pure.length ? pure : pads, l = from.some((t) => t.side === 1), r = from.some((t) => t.side === -1), slide = pure.length > 1 && l && r;
    return { left: l, right: r, pads: [0, 1].map((n) => pads.some((t) => t.pad === n)), steer: slide ? this.last * 0.85 : (l ? 1 : 0) - (r ? 1 : 0), gas: pads.length ? 0 : 1, brake: pads.length ? 1 : slide ? 0.35 : 0, hand: slide };
  }
}
