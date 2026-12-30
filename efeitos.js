// Efeitos fotográficos. Cada um é uma receita; o cálculo é feito ponto a ponto, então fica igual em todo navegador.
// pb: sem cor · sat: cor · con: contraste · luz: claridade · temp: quente(+)/frio(-) · preto/branco: até onde vão as sombras e as luzes
// sombra/claro: cor que entra nas sombras e nas luzes [r,g,b,força] · grao · vinheta · brilho: névoa · flash · vaza: luz vazada · data
export const EFEITOS = {
  // especiais: o desenho está em vivo.js; aqui fica só o tratamento de cor da foto
  xoxo:       { nome: 'XOXO', grupo: 'Especiais', vivo: 1, sat: 1.04, con: 0.12, luz: 0.03, temp: 0.05, claro: [255, 226, 224, 0.22], sombra: [90, 10, 40, 0.1], brilho: 0.08 },
  love:       { nome: 'Love', grupo: 'Especiais', vivo: 1, pb: 1, con: 0.42, luz: 0.045, preto: 0.055, branco: 0.95, claro: [246, 243, 234, 0.45], sombra: [30, 27, 20, 0.5], grao: 0.05, brilho: 0.2, vinheta: 0.4 },
  original:   { nome: 'Original', grupo: 'Clássicos' },
  pb:         { nome: 'Preto e branco', grupo: 'Clássicos', pb: 1, con: 0.18, grao: 0.05 },
  contraste:  { nome: 'P&B alto contraste', grupo: 'Clássicos', pb: 1, con: 0.95, luz: 0.03, grao: 0.08, vinheta: 0.45 },
  sepia:      { nome: 'Sépia', grupo: 'Clássicos', pb: 1, con: 0.12, preto: 0.05, branco: 0.97, sombra: [92, 40, 6, 0.85], claro: [255, 212, 146, 0.9], grao: 0.06, vinheta: 0.3 },
  vintage:    { nome: 'Vintage', grupo: 'Clássicos', sat: 0.86, con: 0.14, temp: 0.16, preto: 0.1, branco: 0.96, sombra: [74, 30, 72, 0.5], claro: [255, 230, 150, 0.42], grao: 0.07, vinheta: 0.35 },
  filme:      { nome: 'Filme analógico', grupo: 'Clássicos', sat: 1.12, con: 0.32, sombra: [8, 52, 54, 0.4], claro: [255, 236, 205, 0.35], preto: 0.03, grao: 0.08, brilho: 0.16, vinheta: 0.18 },
  warm:       { nome: 'Warm', grupo: 'Estéticos', sat: 1.12, con: 0.06, luz: 0.03, temp: 0.36 },
  cool:       { nome: 'Cool', grupo: 'Estéticos', sat: 0.92, con: 0.1, luz: 0.02, temp: -0.34 },
  soft:       { nome: 'Soft', grupo: 'Estéticos', sat: 0.92, con: -0.14, luz: 0.07, temp: 0.05, brilho: 0.62 },
  fade:       { nome: 'Fade', grupo: 'Estéticos', sat: 0.5, con: -0.05, preto: 0.27, branco: 0.98, temp: 0.06 },
  grain:      { nome: 'Grain', grupo: 'Estéticos', sat: 0.82, con: 0.16, grao: 0.24 },
  matte:      { nome: 'Matte', grupo: 'Estéticos', sat: 0.74, con: 0.4, preto: 0.13, branco: 0.84, sombra: [14, 54, 78, 0.6] },
  flash:      { nome: 'Retro flash', grupo: 'Estéticos', sat: 1.22, con: 0.42, temp: -0.05, flash: 0.6, vinheta: 0.75 },
  descartavel:{ nome: 'Disposable camera', grupo: 'Estéticos', sat: 1.1, con: 0.3, temp: 0.14, sombra: [10, 48, 38, 0.45], claro: [255, 232, 190, 0.4], preto: 0.05, grao: 0.11, flash: 0.32, vinheta: 0.5, vaza: 0.75, data: 1 },
};
/** le = vai ler os pontos com getImageData. Sem isso a tela fica na placa de vídeo, bem mais rápida. */
export const tela = (w, h, le = false) => { const el = Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) }); return [el, el.getContext('2d', { willReadFrequently: le })]; };
const N = 512, ruido = new Float32Array(N * N); { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < ruido.length; i++) ruido[i] = r() + r() + r() - 1.5; }

/** Recorta sem deformar para w x h e aplica o efeito. foco = altura do corte (0 topo, 1 base). */
export function revelar(foto, w, h, id, { foco = 0.4, data = new Date() } = {}) {
  const e = EFEITOS[id], [el, c] = tela(w, h, true), k = Math.max(el.width / foto.width, el.height / foto.height); w = el.width; h = el.height;
  c.imageSmoothingQuality = 'high'; c.drawImage(foto, (w - foto.width * k) / 2, (h - foto.height * k) * foco, foto.width * k, foto.height * k);
  if (id === 'original') return el;
  const img = c.getImageData(0, 0, w, h), d = img.data, { sat = 1, con = 0, luz = 0, temp = 0, preto = 0, branco = 1, sombra, claro, grao = 0 } = e, t = N / (w > 420 ? 640 : 420), passo = (w > 420 ? 640 : 420) / w;
  const curva = new Float32Array(256); for (let i = 0; i < 256; i++) { let v = i / 255 + luz; const s = v * v * (3 - 2 * v); v = con >= 0 ? v + (s - v) * con * 1.5 : v + (0.5 - v) * -con; curva[i] = Math.min(1, Math.max(0, v)); }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    let r = curva[d[i]], g = curva[d[i + 1]], b = curva[d[i + 2]], l = 0.299 * r + 0.587 * g + 0.114 * b; const m = e.pb ? 0 : sat;
    r = l + (r - l) * m; g = l + (g - l) * m; b = l + (b - l) * m;
    if (temp) { r *= 1 + temp * 0.42; g *= 1 + temp * 0.06; b *= 1 - temp * 0.62; }
    if (sombra) { const a = (1 - l) * (1 - l) * sombra[3]; r += (sombra[0] / 255 - r) * a; g += (sombra[1] / 255 - g) * a; b += (sombra[2] / 255 - b) * a; }
    if (claro) { const a = l * claro[3]; r += (claro[0] / 255 * (0.35 + 0.65 * l) - r) * a; g += (claro[1] / 255 * (0.35 + 0.65 * l) - g) * a; b += (claro[2] / 255 * (0.35 + 0.65 * l) - b) * a; }
    if (grao) { const n = ruido[((y * passo * t | 0) & 511) * N + ((x * passo * t | 0) & 511)] * grao * (0.55 + 1.6 * l * (1 - l)); r += n; g += n; b += n; }
    d[i] = (preto + r * (branco - preto)) * 255; d[i + 1] = (preto + g * (branco - preto)) * 255; d[i + 2] = (preto + b * (branco - preto)) * 255;
  }
  c.putImageData(img, 0, 0);
  const radial = (cx, cy, r, ...p) => { const g = c.createRadialGradient(cx, cy, 0, cx, cy, r); p.forEach(([o, k]) => g.addColorStop(o, k)); return g; }, cobre = (modo, cor) => { c.globalCompositeOperation = modo; c.fillStyle = cor; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; };
  if (e.brilho) { const [p, q] = tela(w / 14, h / 14); q.imageSmoothingQuality = 'high'; q.drawImage(el, 0, 0, p.width, p.height); c.globalAlpha = e.brilho; c.globalCompositeOperation = 'screen'; c.imageSmoothingQuality = 'high'; c.drawImage(p, 0, 0, w, h); c.globalAlpha = e.brilho * 0.5; c.globalCompositeOperation = 'multiply'; c.drawImage(p, 0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (e.flash) cobre('soft-light', radial(w / 2, h * 0.42, w * 0.62, [0, `rgb(255 255 255/${e.flash})`], [0.45, `rgb(255 255 255/${e.flash * 0.7})`], [1, 'rgb(255 255 255/0)']));
  if (e.vinheta) cobre('multiply', radial(w / 2, h * 0.46, Math.hypot(w, h) * 0.56, [0, '#fff'], [0.55, '#fff'], [1, `rgb(${255 - 255 * e.vinheta} ${255 - 255 * e.vinheta} ${255 - 250 * e.vinheta})`]));
  if (e.vaza) { cobre('screen', radial(w * 1.02, h * 0.3, w * 0.5, [0, `rgb(255 96 20/${e.vaza})`], [0.45, `rgb(255 60 10/${e.vaza * 0.4})`], [1, 'rgb(255 40 0/0)'])); }
  if (e.data) { const z = w * 0.052; c.font = `${z}px Visor`; c.textAlign = 'right'; c.fillStyle = '#ff8a3c'; c.shadowColor = '#ff4a00'; c.shadowBlur = z * 0.5; c.fillText(`${String(data.getDate()).padStart(2, '0')} ${data.getMonth() + 1} '${String(data.getFullYear()).slice(2)}`, w * 0.95, h * 0.93); c.shadowBlur = 0; }
  return el;
}
