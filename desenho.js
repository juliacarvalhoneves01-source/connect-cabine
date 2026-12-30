// Tudo que é desenhado a caneta: cabine, molduras, setas e objetos. A linha treme um pouco, sempre do mesmo jeito.
import { WORDMARK, WORDMARK_BOX } from './marca.js';
import { tela } from './efeitos.js';
export const TINTA = '#171514', LARANJA = '#ee6a3c', PAPEL = '#f8f8f7';
const acaso = s => { s = (s * 7919 + 17) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; }, f1 = n => n.toFixed(1);
let semente = 1;
/** Linha à mão passando pelos pontos. Entre um ponto e outro ela ondula de leve. */
export function linha(pts, { treme = 1.6, passo = 58, fecha = false, s = semente++ } = {}) {
  const r = acaso(s), P = pts.map(([x, y]) => [x + (r() - 0.5) * treme * 1.6, y + (r() - 0.5) * treme * 1.6]); if (fecha) P.push(P[0]); let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], l = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(1, Math.round(l / passo)), nx = -(y1 - y0) / l, ny = (x1 - x0) / l; let ax = x0, ay = y0, v = 0;
    for (let k = 1; k <= n; k++) { const t = k / n, w = k === n ? 0 : (r() - 0.5) * 2 * treme, bx = x0 + (x1 - x0) * t + nx * w, by = y0 + (y1 - y0) * t + ny * w, m = (v + w) / 2 + (r() - 0.5) * treme; d += `Q${f1((ax + bx) / 2 + nx * (m - (v + w) / 2))} ${f1((ay + by) / 2 + ny * (m - (v + w) / 2))} ${f1(bx)} ${f1(by)}`; ax = bx; ay = by; v = w; } }
  return d + (fecha ? 'Z' : '');
}
export const caixa = (x, y, w, h, o = {}) => linha([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { fecha: true, ...o });
/** Curva macia pelos pontos, para cortina, setas e objetos. */
export function curva(p, fecha) { const g = i => p[fecha ? (i + p.length) % p.length : Math.max(0, Math.min(p.length - 1, i))]; let d = `M${p[0]}`; for (let i = 0; i < p.length - (fecha ? 0 : 1); i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${f1(b[0] + (c[0] - a[0]) / 6)} ${f1(b[1] + (c[1] - a[1]) / 6)} ${f1(c[0] - (e[0] - b[0]) / 6)} ${f1(c[1] - (e[1] - b[1]) / 6)} ${f1(c[0])} ${f1(c[1])}`; } return d + (fecha ? 'Z' : ''); }
export const t = (d, a = '') => `<path d="${d}" ${a}/>`;
export const cheio = (d, cor = PAPEL) => t(d, `fill="${cor}"`);
const mancha = (d, cor) => t(d, `fill="${cor}" stroke="none"`);
export const roda = (x, y, a, b = a, s = 3) => { const r = acaso(s), n = 9; return curva(Array.from({ length: n }, (_, i) => { const g = i / n * 6.283, k = 1 + (r() - 0.5) * 0.05; return [x + Math.cos(g) * a * k, y + Math.sin(g) * b * k]; }), true); };
export const logo = (x, y, w, cor = TINTA) => { const [bx, by, bw] = WORDMARK_BOX.split(' ').map(Number), k = w / bw; return `<path d="${WORDMARK}" fill="${cor}" fill-rule="evenodd" stroke="none" transform="translate(${x} ${y}) scale(${k}) translate(${-bx} ${-by})"/>`; };
export const mao = (txt, x, y, z, g = 0, cor = TINTA, lado = 'middle') => txt.split('|').map((l, i) => `<text x="${x}" y="${y + i * z * 0.86}" font-family="Caneta" font-size="${z}" text-anchor="${lado}" fill="${cor}" stroke="none"${g ? ` transform="rotate(${g} ${x} ${y})"` : ''}>${l}</text>`).join('');
export const svg = (w, h, dentro, a = '', e = 3) => `<svg viewBox="0 0 ${w} ${h}" fill="none" stroke="${TINTA}" stroke-width="${e}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${a}>${dentro}</svg>`;

/** Mostruário: onde ficam as tirinhas de verdade, em % do desenho. */
export function cabine(larga) {
  semente = 11; const W = larga ? 1090 : 740, H = 980, x0 = 34, xf = W - 34, pa = larga ? 500 : 376, pb = larga ? 830 : xf, chao = 934, vx = x0 + 34, vw = pa - x0 - 68, vy = 306, vh = 252, n = larga ? 5 : 4, mx = (pa + pb) / 2;
  const porta = pb - pa, barra = 742, on = (y, f, a = 9) => [y, f, a];
  // cortina: barra ondulada e pregas soltas
  const hem = Array.from({ length: 13 }, (_, i) => [pa + 14 + (porta - 28) * i / 12, barra + [0, 13, 2, 15, 4, 12, -1, 14, 3, 11, 0, 13, 4][i]]), pano = `M${pa + 14} 288L${pb - 14} 288L${pb - 12} ${barra + 4}` + [...hem].reverse().map(([x, y], i, l) => i ? `Q${f1((l[i - 1][0] + x) / 2)} ${f1((l[i - 1][1] + y) / 2 + 5)} ${f1(x)} ${f1(y)}` : '').join('') + 'Z';
  const r = acaso(5), pregas = Array.from({ length: 11 }, (_, i) => { const x = pa + 14 + (porta - 28) * (i + 1) / 12, a = 292 + (i % 3 === 1 ? r() * 90 : 0), b = i % 4 === 2 ? 470 + r() * 90 : hem[i + 1][1] - 2, m = 5; return curva(Array.from({ length: m + 1 }, (_, k) => [x + (k ? (r() - 0.5) * 15 : 0) + (k === m ? -2 : 0), a + (b - a) * k / m])); });
  const argolas = Array.from({ length: 7 }, (_, i) => roda(pa + 28 + (porta - 56) * i / 6, 279, 7, 9, i + 2));
  const banco = cheio(curva([[mx - 62, 772], [mx - 30, 756], [mx + 34, 757], [mx + 64, 771], [mx + 62, 792], [mx + 30, 806], [mx - 34, 806], [mx - 63, 792]], true)) + t(curva([[mx - 61, 776], [mx - 28, 789], [mx + 30, 789], [mx + 62, 775]])) + t(linha([[mx - 10, 807], [mx - 8, 893]])) + t(linha([[mx + 11, 807], [mx + 10, 893]])) + cheio(roda(mx + 1, 902, 50, 13, 8)) + t(linha([[mx - 8, 880], [mx - 8, 898]])) + t(linha([[mx + 10, 880], [mx + 10, 898]]));
  // lá dentro, aparece quando a cortina abre
  const dentro = t(linha([[pa + 46, 282], [pa + 46, 860]])) + t(linha([[pa + 46, 860], [pb - 46, 860]])) + t(linha([[pb - 46, 282], [pb - 46, 860]])) + t(linha([[pa + 46, 860], [pa + 3, chao - 2]])) + t(linha([[pb - 46, 860], [pb - 3, chao - 2]])) + cheio(caixa(mx - 66, 376, 132, 150)) + t(caixa(mx - 52, 390, 104, 122)) + t(roda(mx, 350, 9, 9)) + mao('olha aqui', mx - 2, 566, 36, -4);
  const sx = vx + vw / 2 - (larga ? 110 : 96), plaquinha = cheio(caixa(sx, 652, 96, 62)) + [[9, 10], [87, 10], [9, 52], [87, 52]].map(([a, b]) => t(roda(sx + a, 652 + b, 2.6))).join('') + mao('sai aqui', sx + 48, 690, 29) + cheio(caixa(sx + 8, 726, 80, 158)) + t(caixa(sx + 20, 740, 56, 130)) + t(linha([[sx + 20, 770], [sx + 76, 770]])) + t(linha([[sx + 48, 771], [sx + 48, 869]]));
  const bilhete = mao('as tirinhas|da galera', vx + vw - 58, 616, 37, -4) + t(curva([[vx + vw - 138, 606], [vx + vw - 158, 594], [vx + vw - 156, 572]])) + t(linha([[vx + vw - 166, 583], [vx + vw - 156, 570], [vx + vw - 145, 580]]));
  const espelho = larga ? cheio(caixa(pb + 44, 312, xf - pb - 88, 244)) + t(linha([[pb + 60, 350], [pb + 86, 328]])) + t(linha([[pb + 62, 368], [pb + 104, 333]])) + t(linha([[xf - 96, 536], [xf - 62, 508]])) + t(linha([[xf - 78, 540], [xf - 60, 525]])) + mao('dá uma|arrumada', pb + (xf - pb) / 2, 610, 37, 3) + t(roda(pb + (xf - pb) / 2, 770, 40, 40, 12)) + t(roda(pb + (xf - pb) / 2 - 14, 760, 2.5)) + t(roda(pb + (xf - pb) / 2 + 14, 760, 2.5)) + t(curva([[pb + (xf - pb) / 2 - 19, 778], [pb + (xf - pb) / 2, 791], [pb + (xf - pb) / 2 + 19, 777]])) : '';
  const lw = larga ? 456 : 436, placa = cheio(caixa(x0 + 4, 26, lw, 150)) + t(caixa(x0 + 18, 40, lw - 28, 122)) + logo(x0 + 48, 57, 148) + mao('cabine|de fotos', x0 + 218, 94, 62, 0, TINTA, 'start');
  const corpo = [t(linha([[2, chao], [W - 2, chao + 2]])), [x0 + 80, x0 + 98, x0 + lw - 98, x0 + lw - 80].map(x => t(linha([[x, 178], [x, 210]]))).join(''), cheio(caixa(x0 + 4, 250, xf - x0 - 8, chao - 252)), cheio(caixa(x0, 210, xf - x0, 44)), t(linha([[pa, 256], [pa + 2, chao]])), larga ? t(linha([[pb, 256], [pb - 2, chao]])) : '', cheio(caixa(vx, vy, vw, vh)), t(caixa(vx + 14, vy + 14, vw - 28, vh - 28))].join('');
  const ths = 184, tw = ths / 4, vao = (vw - 48 - n * tw) / (n - 1), fitas = Array.from({ length: n }, (_, i) => ({ x: (vx + 24 + i * (tw + vao)) / W * 100, y: (vy + 34 + [2, -3, 3, -2, 1][i]) / H * 100, w: tw / W * 100, g: [-3, 2, -1.5, 3, -2][i] }));
  return { W, H, fitas, cortina: { pano, pregas, argolas, x: pa, y: 262, w: pb - pa, h: 510 }, botao: { x: mx / W * 100, y: 500 / H * 100 }, svg: svg(W, H, placa + corpo + plaquinha + bilhete + espelho + dentro + banco + t(linha([[pa + 6, 279], [pb - 6, 278]]))) };
}
/** A cortina, aberta de 1 (fechada) a 0.2 (toda no canto). Junta o pano sem engrossar nem afinar o traço; em SVG, o Safari deixava rastro. */
export function panos({ pano, pregas, argolas, x, y, w, h }, el) {
  const c = el.getContext('2d'), P = [pano, ...pregas, ...argolas].map(d => new Path2D(d)), fixo = x + w - 14;
  return s => {
    const k = el.width / w, m = new DOMMatrix([s, 0, 0, 1, fixo * (1 - s), 0]); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(k, 0, 0, k, -x * k, -y * k); c.lineWidth = 3; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = TINTA; c.fillStyle = LARANJA;
    P.forEach((p, i) => { const q = new Path2D(); q.addPath(p, m); if (!i) c.fill(q); c.globalAlpha = i && i <= pregas.length && i % 4 !== 2 ? Math.min(1, Math.max(0, (s - 0.2) / 0.4)) : 1; c.stroke(q); }); c.globalAlpha = 1; // com o pano junto, sobram poucas pregas
  };
}

/** Bonequinho no lugar da pessoa, enquanto não há câmera nem foto. São quatro, um para cada pose. */
export function boneco(i) {
  const [img, c] = tela(800, 1000), cor = [LARANJA, '#fdfcfb', '#f2c14e', '#6f93b8'][i], risca = d => ['', d];
  c.fillStyle = ['#dfe5e8', '#f0b79f', '#e6e1ee', '#f4e3bd'][i]; c.fillRect(0, 0, 800, 1000); c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = TINTA;
  const cabelo = [[[205, 640], [180, 420], [250, 235], [400, 190], [550, 235], [622, 420], [598, 640], [500, 690], [300, 690]], [[222, 430], [215, 290], [310, 205], [430, 180], [560, 235], [592, 430], [500, 520], [300, 520]], [[180, 520], [140, 400], [190, 260], [290, 170], [410, 145], [530, 175], [620, 270], [660, 410], [610, 530], [400, 600]], [[400, 215], [340, 190], [330, 120], [400, 85], [470, 120], [462, 188], [560, 250], [588, 420], [400, 520], [212, 420], [240, 250]]][i];
  const rosto = [[curva([[246, 440], [330, 345], [440, 352], [556, 440]])], [curva([[232, 420], [330, 330], [450, 372], [580, 400]])], [curva([[240, 400], [320, 330], [400, 345], [480, 328], [562, 402]])], [curva([[234, 410], [400, 318], [566, 410]])]][i];
  const olhos = [[roda(335, 470, 11, 17), roda(468, 470, 11, 17)], [roda(335, 470, 11, 17), linha([[440, 474], [498, 468]])], [curva([[306, 478], [335, 452], [364, 478]]), curva([[438, 478], [467, 452], [496, 478]])], [roda(335, 465, 15, 22), roda(468, 465, 15, 22)]][i];
  const boca = [[curva([[330, 556], [400, 600], [472, 552]])], [curva([[335, 556], [400, 582], [468, 552]]), LARANJA, curva([[388, 580], [392, 626], [424, 632], [440, 570]])], ['#fff', curva([[320, 545], [400, 552], [482, 543], [455, 610], [400, 630], [345, 610]], true)], ['#fff', roda(402, 585, 25, 32)]][i];
  const partes = [[TINTA, curva(cabelo, true)], [PAPEL, linha([[345, 620], [345, 780], [455, 780], [455, 620]], { s: 4 })], [cor, curva([[90, 1040], [130, 860], [250, 775], [345, 748], [400, 790], [455, 748], [550, 775], [670, 860], [712, 1040]]) + 'Z'], [PAPEL, roda(400, 475, 158, 188, 9)], ...rosto.map(risca), ...olhos.map(risca)];
  for (let k = 0; k < boca.length; k++) partes.push(/^[#]/.test(boca[k]) ? [boca[k], boca[++k]] : risca(boca[k]));
  partes.forEach(([f, d]) => { const p = new Path2D(d); if (f) { c.fillStyle = f; c.fill(p); } c.stroke(p); });
  return { img, t: 5 + i * 5 };
}

// ---------- objetos soltos ----------
const seta = (x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g})">${t(curva([[-34, 4], [-14, -3], [0, 0]]))}${t(linha([[-10, -9], [1, 0], [-9, 10]], { s: 3 }))}</g>`;
export const DESENHOS = {
  logo: () => svg(148, 89, logo(1, 1, 146)),
  volta: () => svg(18, 26, t(linha([[14, 3], [4, 13], [14, 23]], { s: 2 }))),
  frente: () => svg(18, 26, t(linha([[4, 3], [14, 13], [4, 23]], { s: 2 }))),
  camera: () => svg(38, 32, t(caixa(2, 7, 34, 22, { s: 4 })) + t(linha([[12, 7], [15, 2], [24, 2], [27, 7]], { s: 5 })) + t(roda(19, 18, 7)), '', 2.2),
  album: () => svg(38, 34, t(caixa(7, 2, 29, 22, { s: 4 })) + t(linha([[2, 9], [2, 31], [29, 31]], { s: 2 })) + t(linha([[10, 21], [18, 12], [24, 18], [28, 14], [34, 20]], { s: 6 })), '', 2.2),
  olha: () => svg(130, 74, mao('olha aqui', 78, 28, 30, -5) + seta(18, 64, 135), '', 2.4),
  placa: () => svg(210, 134, cheio(caixa(3, 3, 204, 128, { s: 8 })) + [[16, 16], [194, 16], [16, 118], [194, 118]].map(p => t(roda(...p, 3.8))).join('') + mao('suas fotos saem|aqui em', 105, 37, 28) + '<text class="seg" x="105" y="90" font-family="Caneta" font-size="28" text-anchor="middle" fill="currentColor" stroke="none"></text>' + t(linha([[97, 103], [97, 112], [90, 112], [105, 124], [120, 112], [113, 112], [113, 103]], { fecha: true, s: 5, treme: 0.6 })), '', 2.6),
  haste: () => svg(100, 400, `<path d="M0 55H100V67H54V400H46V67H0Z" fill="#a5a19e" stroke="none"/>${t(linha([[0, 55], [100, 55]], { s: 2 }))}${t(linha([[0, 67], [46, 67], [46, 400]], { s: 3 }))}${t(linha([[100, 67], [54, 67], [54, 400]], { s: 5 }))}`, '', 1.4),
  alavanca: () => svg(76, 38, cheio(roda(52, 19, 15, 15, 4)) + cheio(linha([[52, 13], [12, 10], [12, 28], [52, 25]], { s: 3, treme: 0.8 })) + cheio(roda(12, 19, 5, 9.5, 5)), '', 2.8),
  cacho: () => svg(66, 40, t(curva([[62, 6], [54, 26], [34, 30], [28, 18], [38, 14], [40, 28], [22, 34], [5, 24]])) + t(linha([[14, 17], [4, 23], [12, 34]], { s: 3 })), '', 2.4),
  tesoura: () => svg(70, 76, `<g transform="translate(32 36) rotate(-32) scale(.9)">${t(roda(-12, 34, 10, 14, 4))}${t(roda(14, 34, 10, 14, 6))}${t(linha([[-7, 21], [12, -30]], { s: 2 }))}${t(linha([[9, 21], [-8, -30]], { s: 3 }))}</g>`, '', 2.6),
  luz: () => svg(74, 148, cheio(caixa(2, 2, 70, 144, { s: 8 })) + cheio(roda(37, 30, 12), LARANJA) + t(caixa(32, 56, 10, 36, { s: 3 })) + t(caixa(16, 106, 42, 27, { s: 5 })), '', 2.4),
  pregador: () => svg(18, 48, cheio(caixa(2, 2, 14, 44, { s: 6 })) + t(linha([[2, 22], [16, 22]], { s: 2 })), '', 2.4),
  corda: () => svg(1000, 40, t(curva([[-10, 6], [250, 22], [500, 27], [750, 22], [1010, 6]]), 'vector-effect="non-scaling-stroke"'), 'preserveAspectRatio="none"', 2.4),
};

// ---------- contornos: a caixa é desenhada no tamanho real de cada elemento, então a linha nunca estica ----------
const TIPOS = {
  caixa: (w, h, s) => cheio(caixa(2, 2, w - 4, h - 4, { s })), cheia: (w, h, s) => cheio(caixa(2, 2, w - 4, h - 4, { s }), LARANJA), solta: (w, h, s) => t(caixa(1, 1, w - 2, h - 2, { s })),
  moldura: (w, h, s) => t(caixa(2, 2, w - 4, h - 4, { s })) + t(caixa(15, 15, w - 30, h - 30, { s: s + 1 })), bola: (w, h, s) => cheio(roda(w / 2, h / 2, w / 2 - 2, h / 2 - 2, s)),
  disparo: (w, h, s) => cheio(roda(w / 2, h / 2, w / 2 - 2, h / 2 - 2, s)) + cheio(roda(w / 2, h / 2, w / 2 - 13, h / 2 - 13, s + 1), LARANJA),
  escolhido: (w, h) => { const x = w / 2, y = h / 2, a = x - 2, b = y - 2; return `<g stroke="${LARANJA}" stroke-width="3">${t(curva([[x - a, y + 4], [x - a * 0.6, y - b * 0.85], [x + a * 0.3, y - b], [x + a, y - 2], [x + a * 0.55, y + b * 0.9], [x - a * 0.4, y + b], [x - a, y - 2], [x - a * 0.7, y - b * 0.95]]))}</g>`; },
};
const olho = new ResizeObserver(l => l.forEach(({ target: el }) => { const w = el.offsetWidth, h = el.offsetHeight, s = el.querySelector(':scope>.traco'); if (!w || !h || !s) return; s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.innerHTML = TIPOS[el.dataset.traco](w, h, +el.dataset.s); }));
let numero = 20;
/** Põe os desenhos em [data-desenho] e o contorno em [data-traco]. Chame de novo depois de criar elementos. */
export function desenhar(raiz = document) {
  raiz.querySelectorAll('[data-desenho]:empty').forEach(el => { el.innerHTML = DESENHOS[el.dataset.desenho](); });
  raiz.querySelectorAll('[data-traco]:not([data-s])').forEach(el => { el.dataset.s = numero += 2; el.insertAdjacentHTML('afterbegin', svg(1, 1, '', 'class="traco"', 2.4)); olho.observe(el); });
}

