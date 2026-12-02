'use strict';
/* Mannequin stylisé avec hijab : chaque zone prend la couleur de la pièce choisie.
   Utilise cols(), hexOf(), cat() et roleOf() définis dans app.js. */

let MQ_N = 0;
const MQ_EMPTY = '#ebe4da', MQ_LINE = 'rgba(60,40,30,.22)', MQ_SKIN = '#e6cbb3';

/** Remplissage SVG d'une pièce : uni, rayures (plusieurs couleurs) ou pois (imprimé). */
function mqFill(it, defs) {
  const c = cols(it).map(id => hexOf(it, id));
  const id = 'mq' + (++MQ_N);
  if (c.length > 1) {
    const w = 7;
    defs.push(`<pattern id="${id}" width="${w * c.length}" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">${
      c.map((h, i) => `<rect x="${i * w}" width="${w}" height="10" fill="${h}"/>`).join('')}</pattern>`);
    return `url(#${id})`;
  }
  if (it.motif === 'imprime') {
    const dot = textOn(c[0]) === '#fff' ? 'rgba(255,255,255,.75)' : 'rgba(0,0,0,.35)';
    defs.push(`<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${c[0]}"/><circle cx="2.5" cy="2.5" r="1.6" fill="${dot}"/><circle cx="7" cy="7" r="1.6" fill="${dot}"/></pattern>`);
    return `url(#${id})`;
  }
  return c[0];
}

const MQ = {
  // silhouette de base (zones vides)
  torso: 'M66 95 L134 95 L140 130 L127 185 L131 236 L69 236 L73 185 L60 130 Z',
  armL: 'M66 96 L55 102 L43 228 L57 231 L70 132 Z',
  armR: 'M134 96 L145 102 L157 228 L143 231 L130 132 Z',
  legs: 'M70 230 L130 230 L127 384 L104 384 L100 262 L96 384 L73 384 Z',
  // vêtements
  top: 'M65 94 L135 94 L142 130 L128 185 L133 246 L67 246 L72 185 L58 130 Z',
  sleeveL: 'M65 95 L53 101 L41 230 L58 233 L71 133 Z',
  sleeveR: 'M135 95 L147 101 L159 230 L142 233 L129 133 Z',
  pull: 'M63 93 L137 93 L144 130 L131 185 L135 236 L65 236 L69 185 L56 130 Z',
  pullSL: 'M63 94 L51 101 L39 226 L58 230 L70 133 Z',
  pullSR: 'M137 94 L149 101 L161 226 L142 230 L130 133 Z',
  pants: 'M69 228 L131 228 L130 252 L127 386 L103 386 L100 268 L97 386 L73 386 L70 252 Z',
  skirt: 'M72 228 L128 228 L146 382 L54 382 Z',
  dress: 'M65 94 L135 94 L142 130 L127 186 L150 380 L50 380 L73 186 L58 130 Z',
  djellaba: 'M63 93 L137 93 L147 140 L144 388 L56 388 L53 140 Z',
  djSL: 'M64 95 L46 104 L32 230 L62 234 L68 142 Z',
  djSR: 'M136 95 L154 104 L168 230 L138 234 L132 142 Z',
  vestL: 'M61 92 L97 100 L97 268 L58 268 L55 140 Z',
  vestR: 'M139 92 L103 100 L103 268 L142 268 L145 140 Z',
  vestSL: 'M61 93 L49 100 L37 226 L57 230 L69 134 Z',
  vestSR: 'M139 93 L151 100 L163 226 L143 230 L131 134 Z',
  hijab: 'M100 22 C127 22 134 42 134 63 C134 80 130 88 141 103 C148 118 137 142 100 148 C63 142 52 118 59 103 C70 88 66 80 66 63 C66 42 73 22 100 22 Z',
  shoeL: 'M74 386 L97 386 L99 397 L70 397 Q70 389 74 386 Z',
  shoeR: 'M103 386 L126 386 Q130 389 130 397 L101 397 Z',
  bag: 'M150 214 L180 214 L183 250 L147 250 Z',
  bagHandle: 'M156 214 Q165 196 174 214',
  belt: 'M73 181 L127 181 L127 189 L73 189 Z',
};

function mqIsSkirt(c) { return c.id === 'jupes' || /jupe/i.test(c.name); }
function mqIsDjellaba(c) { return c.id === 'djellabas' || /djellaba|caftan|abaya|kimono|takchita/i.test(c.name); }

/** Dessine le mannequin pour une liste de pièces. */
function mannequin(items) {
  const by = {}; items.filter(Boolean).forEach(it => { by[roleOf(it)] = it; });
  const defs = [], out = [];
  const P = (d, fill, extra = '') => out.push(`<path d="${d}" fill="${fill}" stroke="${MQ_LINE}" stroke-width="1.2" stroke-linejoin="round" ${extra}/>`);
  const E = (d, extra = '') => P(d, MQ_EMPTY, `stroke-dasharray="3 3" ${extra}`);

  // base : mains, silhouette vide
  out.push(`<circle cx="50" cy="236" r="6" fill="${MQ_SKIN}"/><circle cx="150" cy="236" r="6" fill="${MQ_SKIN}"/>`);
  E(MQ.armL); E(MQ.armR); E(MQ.legs); E(MQ.torso);

  if (by.complet) {
    const f = mqFill(by.complet, defs);
    if (mqIsDjellaba(cat(by.complet.cat))) {
      P(MQ.djSL, f); P(MQ.djSR, f); P(MQ.djellaba, f);
      out.push(`<path d="M100 118 L100 386" stroke="rgba(0,0,0,.25)" stroke-width="1.5" stroke-dasharray="2 3"/>`);
    } else { P(MQ.sleeveL, f); P(MQ.sleeveR, f); P(MQ.dress, f); }
  } else {
    if (by.bas) { const f = mqFill(by.bas, defs); P(mqIsSkirt(cat(by.bas.cat)) ? MQ.skirt : MQ.pants, f); }
    if (by.haut) { const f = mqFill(by.haut, defs); P(MQ.sleeveL, f); P(MQ.sleeveR, f); P(MQ.top, f); }
  }
  if (by.couche) { const f = mqFill(by.couche, defs); P(MQ.pullSL, f); P(MQ.pullSR, f); P(MQ.pull, f); }
  if (by.accessoire) P(MQ.belt, mqFill(by.accessoire, defs));
  if (by.veste) { const f = mqFill(by.veste, defs); P(MQ.vestSL, f); P(MQ.vestSR, f); P(MQ.vestL, f); P(MQ.vestR, f); }

  // chaussures
  if (by.chaussures) { const f = mqFill(by.chaussures, defs); P(MQ.shoeL, f); P(MQ.shoeR, f); }
  else { E(MQ.shoeL); E(MQ.shoeR); }

  // hijab puis visage
  if (by.foulard) P(MQ.hijab, mqFill(by.foulard, defs)); else E(MQ.hijab);
  out.push(`<ellipse cx="100" cy="60" rx="15.5" ry="19.5" fill="${MQ_SKIN}"/>`);
  if (by.foulard) out.push(`<path d="M84.5 58 Q86 38 100 38 Q114 38 115.5 58" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/>`);

  // sac
  if (by.sac) {
    const f = mqFill(by.sac, defs);
    out.push(`<path d="${MQ.bagHandle}" fill="none" stroke="${hexOf(by.sac, cols(by.sac)[0])}" stroke-width="3.5" stroke-linecap="round"/>`);
    P(MQ.bag, f);
  }
  return `<svg viewBox="28 14 160 392" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Aperçu de la tenue"><defs>${defs.join('')}</defs>${out.join('')}</svg>`;
}
