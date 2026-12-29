// Efeitos ao vivo. A mesma função desenha a câmera, a foto e a tirinha: o que aparece no espelho é o que sai no papel.
// Cada quadro é: fundo (atrás das pessoas) → pessoas → frente. Quem separa as pessoas do fundo é a máscara (branco = pessoa).
import { EFEITOS, tela } from './efeitos.js';

export const acaso = s => { s = (s * 7919 + 17) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const TAU = Math.PI * 2, guarda = new Map(), uma = (id, faz) => { if (!guarda.has(id)) guarda.set(id, faz()); return guarda.get(id); };

// ---------- cor, água e luz, na placa de vídeo ----------
const VERT = `attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D foto,nevoa,masc;uniform float t,prop,tem;uniform int cena;
uniform float pb,sat,con,luz,temp,preto,branco,grao,vinheta,brilho,flash,vaza;uniform vec4 sombra,claro;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gente(vec2 p){return tem*smoothstep(.2,.62,texture2D(masc,p).r);}
vec3 tom(vec3 c){c=clamp(c+luz,0.,1.);vec3 s=c*c*(3.-2.*c);c=con>=0.?c+(s-c)*con*1.5:c+(.5-c)*-con;c=clamp(c,0.,1.);float l=dot(c,vec3(.299,.587,.114));c=l+(c-l)*(pb>.5?0.:sat);
 c*=vec3(1.+temp*.42,1.+temp*.06,1.-temp*.62);c=mix(c,sombra.rgb,(1.-l)*(1.-l)*sombra.a);c=mix(c,claro.rgb*(.35+.65*l),l*claro.a);
 c+=(h(floor(v*vec2(420.,420./prop))+fract(t)*7.)+h(floor(v*vec2(420.,420./prop))+3.1)-1.)*grao*(.55+1.6*l*(1.-l));return preto+c*(branco-preto);}
vec3 tela_(vec3 a,vec3 b){return 1.-(1.-a)*(1.-b);}
void main(){
 vec2 q=vec2(v.x,v.y/prop);
 vec3 c=texture2D(foto,v).rgb;float m=gente(v);
 c=tom(c);if(brilho>0.){vec3 b=texture2D(nevoa,v).rgb;c=mix(c,tela_(c,b),brilho);c=mix(c,c*b,brilho*.5);}
 float d=length((v-vec2(.5,.46))*vec2(1.,1./prop))/(length(vec2(1.,1./prop))*.56);
 if(flash>0.){float f=flash*smoothstep(1.,.2,length((v-vec2(.5,.42))*vec2(1.,1./prop))/.62);c=mix(c,sqrt(clamp(c,0.,1.)),f);}
 c*=1.-vinheta*smoothstep(.55,1.,d);if(vaza>0.)c=tela_(clamp(c,0.,1.),vec3(1.,.3,.07)*vaza*pow(smoothstep(1.,0.,length((v-vec2(1.02,.3))*vec2(1.,1./prop))/.5),1.6));
 if(cena>=2){gl_FragColor=vec4(c*m,m);return;}
 gl_FragColor=vec4(c,1.);
}`;
const GL = (() => { let g; return () => { if (g !== undefined) return g; g = null; try {
  const el = document.createElement('canvas'), x = el.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!x) return g;
  const monta = (tipo, s) => { const o = x.createShader(tipo); x.shaderSource(o, s); x.compileShader(o); if (!x.getShaderParameter(o, x.COMPILE_STATUS)) throw Error(x.getShaderInfoLog(o)); return o; }, p = x.createProgram();
  x.attachShader(p, monta(x.VERTEX_SHADER, VERT)); x.attachShader(p, monta(x.FRAGMENT_SHADER, FRAG)); x.linkProgram(p); x.useProgram(p);
  x.bindBuffer(x.ARRAY_BUFFER, x.createBuffer()); x.bufferData(x.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), x.STATIC_DRAW); const a = x.getAttribLocation(p, 'p'); x.enableVertexAttribArray(a); x.vertexAttribPointer(a, 2, x.FLOAT, false, 0, 0);
  const u = new Proxy({}, { get: (o, k) => o[k] ??= { l: x.getUniformLocation(p, k) } }), tex = ['foto', 'nevoa', 'masc'].map((k, i) => { const o = x.createTexture(); x.activeTexture(x.TEXTURE0 + i); x.bindTexture(x.TEXTURE_2D, o); for (const [q, v] of [[x.TEXTURE_WRAP_S, x.CLAMP_TO_EDGE], [x.TEXTURE_WRAP_T, x.CLAMP_TO_EDGE], [x.TEXTURE_MIN_FILTER, x.LINEAR], [x.TEXTURE_MAG_FILTER, x.LINEAR]]) x.texParameteri(x.TEXTURE_2D, q, v); x.uniform1i(u[k].l, i); return o; });
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); g = undefined; });
  g = { el, x, u, tex }; } catch (e) { console.warn('sem placa de vídeo:', e.message); g = null; } return g; }; })();
export const temPlaca = () => !!GL();

const [mesa, cm] = tela(8, 8), [bruma, cb] = tela(8, 8), [folha, cf] = tela(8, 8); // reaproveitadas a cada quadro
const ajusta = (el, w, h) => { if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } };
/** Recorta a fonte para w x h sem deformar. corte = pedaço da imagem [x, y, w, h] em fração, para folhas com vários quadros. */
function encaixa(c, img, corte, w, h, foco, espelho) {
  const W = img.videoWidth || img.naturalWidth || img.width, H = img.videoHeight || img.naturalHeight || img.height, [x, y, a, b] = corte ?? [0, 0, 1, 1], sw = W * a, sh = H * b, k = Math.min(sw / w, sh / h), lw = w * k, lh = h * k;
  c.save(); if (espelho) { c.translate(w, 0); c.scale(-1, 1); } c.imageSmoothingQuality = 'high'; c.drawImage(img, W * x + (sw - lw) / 2, H * y + (sh - lh) * foco, lw, lh, 0, 0, w, h); c.restore();
}
function carrega(f, w, h, foco) {
  const g = GL(); ajusta(mesa, w, h); encaixa(cm, f.img, f.corte, w, h, foco, f.espelho); if (!g) return;
  ajusta(bruma, 64, 80); cb.imageSmoothingQuality = 'high'; cb.drawImage(mesa, 0, 0, 64, 80); for (const [a, b, d, e] of [[64, 80, 32, 40], [32, 40, 16, 20], [16, 20, 9, 11], [9, 11, 18, 22], [18, 22, 64, 80]]) cb.drawImage(bruma, 0, 0, a, b, 0, 0, d, e);
  const { x } = g, sobe = (i, el) => { x.activeTexture(x.TEXTURE0 + i); x.texImage2D(x.TEXTURE_2D, 0, x.RGBA, x.RGBA, x.UNSIGNED_BYTE, el); };
  sobe(0, mesa); sobe(1, bruma); if (f.mascara) { const a = Math.min(256, w), b = Math.round(a * h / w); ajusta(folha, a, b); encaixa(cf, f.mascara, f.corte, a, b, foco, f.espelho); sobe(2, folha); }
}
const ZERO = [0, 0, 0, 0];
function banha(c, f, w, h, e, cena, t) {
  const g = GL(); if (!g) { c.drawImage(mesa, 0, 0, w, h); return; }
  const { x, u, el } = g; if (el.width < w || el.height < h) { el.width = Math.max(el.width, w); el.height = Math.max(el.height, h); }
  x.viewport(0, 0, w, h); x.uniform1i(u.cena.l, cena); x.uniform1f(u.t.l, t); x.uniform1f(u.prop.l, w / h); x.uniform1f(u.tem.l, f.mascara ? 1 : 0);
  for (const [k, p] of [['pb', 0], ['sat', 1], ['con', 0], ['luz', 0], ['temp', 0], ['preto', 0], ['branco', 1], ['grao', 0], ['vinheta', 0], ['brilho', 0], ['flash', 0], ['vaza', 0]]) x.uniform1f(u[k].l, e[k] ?? p);
  for (const k of ['sombra', 'claro']) { const [r, v, b, a] = e[k] ?? ZERO; x.uniform4f(u[k].l, r / 255, v / 255, b / 255, a); }
  x.clearColor(0, 0, 0, 0); x.clear(x.COLOR_BUFFER_BIT); x.drawArrays(x.TRIANGLES, 0, 3); c.drawImage(el, 0, el.height - h, w, h, 0, 0, w, h);
}

// ---------- peças: papel, tecido, renda e lacre, em imagens ----------
export const PECAS = {}; export const pecas = Promise.all(['lacre', 'prata', 'ouro', 'renda', 'carta', 'lona', 'veludo', 'jeans', 'branco', 'cortina', 'azul-papel', 'rosa-papel', 'cetim', 'madeira', 'poa', 'xadrez', 'strass-rosa', 'strass-azul', 'strass-rubi'].map(async n => { const i = new Image(); i.src = new URL(`./pecas/${n}.webp`, import.meta.url).href; await i.decode(); PECAS[n] = i; }));

// ---------- XOXO: batom no espelho ----------
export const suave = (P, passo = 1.1) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], n = Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1]) / passo); for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3); o.push([f(0), f(1)]); } } o.push(P.at(-1)); return o; };
/** Um risco de batom: cera cheia no meio, estrias no sentido do gesto, falhas no fim e um brilho fino. */
function risca(c, P, larg, s) {
  const r = acaso(s), p = suave(P), N = p.length, nx = p.map((_, i) => { const [a, b] = [p[Math.max(0, i - 2)], p[Math.min(N - 1, i + 2)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), larga = i => { const k = i / (N - 1); return larg * (0.72 + 0.34 * Math.sin(k * 2.6 + 0.35) + 0.05 * Math.sin(i * 0.11 + s)) * Math.min(1, 0.55 + k * 9) * Math.min(1, 0.5 + (1 - k) * 7); };
  const fio = (o, cor, e, de = 0, ate = N, treme = 0) => { c.strokeStyle = cor; c.lineWidth = e; c.beginPath(); for (let i = de; i < ate; i += 2) { const w = larga(i) / 2 * o + (treme ? (r() - 0.5) * treme : 0); c[i === de ? 'moveTo' : 'lineTo'](p[i][0] + nx[i][0] * w, p[i][1] + nx[i][1] * w); } c.stroke(); };
  c.lineCap = c.lineJoin = 'round';
  for (let o = -0.92; o <= 0.921; o += 0.115) fio(o, '#c4122b', larg * 0.17, 0, N, 0.7);
  for (let k = 0; k < 20; k++) { const o = (r() * 2 - 1) * 0.96, de = r() * N * 0.7 | 0; fio(o, r() > 0.45 ? `rgb(232 38 62/${0.25 + r() * 0.4})` : `rgb(120 4 22/${0.2 + r() * 0.35})`, larg * (0.03 + r() * 0.07), de, Math.min(N, de + N * (0.2 + r() * 0.6) | 0), 0.4); }
  c.save(); c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 9; k++) { const o = (r() * 2 - 1), de = N * (0.6 + r() * 0.3) | 0; fio(o, `rgb(0 0 0/${0.35 + r() * 0.6})`, larg * (0.012 + r() * 0.04), de, N, 0.6); } for (let k = 0; k < 90; k++) { const i = r() * N | 0, w = larga(i) / 2 * (r() > 0.5 ? 1 : -1) * (0.88 + r() * 0.24); c.beginPath(); c.arc(p[i][0] + nx[i][0] * w, p[i][1] + nx[i][1] * w, larg * (0.01 + r() * 0.035), 0, TAU); c.fill(); } c.restore();
  for (let k = 0; k < 5; k++) { const de = N * (0.06 + k * 0.17) | 0; fio(-0.46 + r() * 0.1, 'rgb(255 205 205/.55)', larg * 0.085, de, de + N * 0.1 | 0); }
}
const LETRA_X = [[[10, 6], [30, 34], [52, 62], [88, 104]], [[86, 2], [62, 34], [38, 66], [4, 100]]], LETRA_O = [[[52, 4], [22, 14], [6, 48], [18, 86], [50, 100], [82, 84], [92, 48], [76, 14], [46, 4], [30, 12]]];
const escrita = () => uma('xoxo', () => { const [el, c] = tela(620, 700); c.translate(40, 34); let s = 3; [[LETRA_X, 6, 4, 0.94, -0.05], [LETRA_O, 280, 0, 0.92, 0.05], [LETRA_X, 24, 330, 0.98, 0.06], [LETRA_O, 304, 326, 0.9, -0.04]].forEach(([l, x, y, k, g]) => { c.save(); c.translate(x, y); c.rotate(g); c.scale(2.6 * k * 0.86, 2.6 * k * 1.06); l.forEach(P => risca(c, P, 11, s += 7)); c.restore(); }); return el; });
const beijo = i => uma(`beijo${i}`, () => { // marca de lábios: pigmento falhado nas dobrinhas e mais forte na borda
  const [el, c] = tela(420, 300), r = acaso(40 + i * 13); c.translate(210, 150); const cima = new Path2D('M-176 -4C-140-40-92-92-46-96C-24-98-10-84 0-76C10-84 24-98 46-96C92-92 140-40 176-4C130-14 84-22 44-18C22-16 10-10 0-10C-10-10-22-16-44-18C-84-22-130-14-176-4Z'), baixo = new Path2D('M-164 10C-120 4-70 14-30 14C-12 14-6 12 0 12C6 12 12 14 30 14C70 14 120 4 164 10C140 58 72 104 0 104C-72 104-140 58-164 10Z');
  for (const p of [cima, baixo]) { const g = c.createRadialGradient(0, 0, 20, 0, 0, 180); g.addColorStop(0, 'rgb(196 18 48/.66)'); g.addColorStop(0.6, 'rgb(190 14 40/.88)'); g.addColorStop(1, 'rgb(160 6 30/.96)'); c.fillStyle = g; c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgb(140 4 26/.55)'; c.lineWidth = 9; c.stroke(p); c.restore(); }
  c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; for (let k = 0; k < 74; k++) { const x = (r() * 2 - 1) * 168, up = r() > 0.5, y = up ? -92 + r() * 40 : 18 + r() * 34, l = 26 + r() * 48; c.strokeStyle = `rgb(0 0 0/${0.25 + r() * 0.65})`; c.lineWidth = 1 + r() * 3.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x * (up ? 0.97 : 1.02) + r() * 6 - 3, y + l / 2, x * (up ? 0.9 : 0.94), y + l); c.stroke(); }
  for (let k = 0; k < 260; k++) { c.fillStyle = `rgb(0 0 0/${r() * 0.5})`; c.beginPath(); c.arc((r() * 2 - 1) * 180, (r() * 2 - 1) * 110, r() * 4.5, 0, TAU); c.fill(); } return el;
});
const coracaoBatom = () => uma('cbatom', () => { const [el, c] = tela(300, 340); c.scale(2.5, 2.9); risca(c, [[58, 34], [46, 11], [24, 12], [14, 36], [30, 72], [56, 104]], 8, 5); risca(c, [[57, 36], [74, 8], [100, 14], [103, 42], [84, 74], [52, 106]], 8, 9); return el; });
/** O canto do espelho com menos gente. Fica fixo até o efeito ser escolhido de novo. */
const cantos = new WeakMap();
function livre(f, t) {
  const g = cantos.get(f.img); if (g && t >= g.t) { g.t = t; return g.c; } let melhor = [0.8, 0.17];
  if (f.mascara && GL()) { const { width: a, height: b } = folha, d = cf.getImageData(0, 0, a, b).data; let menos = 9; for (const [x, y, peso] of [[0.81, 0.165, 1], [0.19, 0.165, 1.02], [0.8, 0.8, 0.45], [0.2, 0.8, 0.46]]) { let s = 0, n = 0; for (let j = (y - 0.15) * b | 0; j < (y + 0.15) * b; j += 4) for (let i = (x - 0.17) * a | 0; i < (x + 0.17) * a; i += 4) { s += d[(j * a + i) * 4]; n++; } const nota = s / n / 255 * peso + (y > 0.5 ? 0.12 : 0); if (nota < menos) { menos = nota; melhor = [x, y]; } } }
  cantos.set(f.img, { t, c: melhor }); return melhor;
}
function batom(c, f, w, h, t, pe) {
  const m = Math.min(w, h), [x, y0] = livre(f, t), y = y0 > 0.5 ? y0 - pe : y0, poe = (el, x, y, z, g, a = 1) => { const k = z / el.width, H = el.height * k; c.save(); c.translate(x, y); c.rotate(g); c.globalAlpha = 0.14 * a; c.drawImage(el, -z / 2 + m * 0.01, -H / 2 + m * 0.01, z, H); c.globalAlpha = 0.94 * a; c.drawImage(el, -z / 2, -H / 2, z, H); c.restore(); }; // a cópia fraca é o reflexo no vidro do espelho
  const chega = d => Math.min(1, Math.max(0, (t - d) * 6)), abre = Math.min(1, t / 1.5), z = m * 0.31, H = z * 700 / 620, outro = 1 - x, baixo = y0 > 0.5;
  c.save(); if (abre < 1) { const k = abre * 2, a = Math.min(1, k), b = Math.max(0, k - 1); c.beginPath(); c.rect(x * w - z, y * h - H, 2 * z * (0.22 + a * 0.6), H); c.rect(x * w - z, y * h, 2 * z * (b && 0.22 + b * 0.6), H); c.clip(); } poe(escrita(), x * w, y * h, z, 0.03); c.restore(); // uma linha de cada vez
  if (chega(1.5)) poe(coracaoBatom(), outro * w, h * (baixo ? 0.83 - pe : 0.76 - pe * 0.7), m * 0.21, x > 0.5 ? -0.12 : 0.14, chega(1.5)); if (chega(1.9)) poe(beijo(0), w * (x > 0.5 ? 0.84 : 0.16), h * (baixo ? 0.1 : 0.88 - pe), m * 0.19, 0.3, chega(1.9));
}

// ---------- LOVE: foto de cabine em preto e branco, colada num cartão ----------
export const LOVES = { carta: 'Carta', veludo: 'Veludo', renda: 'Renda' };
const PRETO = { pb: 1, con: 0.62, luz: 0.04, preto: 0.055, branco: 0.95, claro: [246, 243, 234, 0.45], sombra: [30, 27, 20, 0.5], grao: 0.05, brilho: 0.2 };
/** A foto: preto e branco com brilho de flash, e a cortina da cabine no lugar do fundo. */
function cabine(c, f, w, h, t) {
  if (!f.mascara || !PECAS.cortina || !GL()) banha(c, f, w, h, { ...PRETO, vinheta: 0.4 }, 0, t);
  else { c.drawImage(PECAS.cortina, 0, 0, w, h); const [s, d] = uma('sombra', () => tela(64, 80)); d.globalCompositeOperation = 'source-over'; d.drawImage(folha, 0, 0, 64, 80); const p = d.getImageData(0, 0, 64, 80); for (let i = 0; i < p.data.length; i += 4) { p.data[i + 3] = p.data[i] * 0.5; p.data[i] = p.data[i + 1] = p.data[i + 2] = 12; } d.putImageData(p, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(s, w * 0.022, h * 0.018, w, h); banha(c, f, w, h, PRETO, 3, t); } // a sombra na cortina é a do flash
  const g = c.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.3, w / 2, h * 0.45, Math.hypot(w, h) * 0.62); g.addColorStop(0, 'rgb(14 11 8/0)'); g.addColorStop(1, 'rgb(14 11 8/.62)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
export const cobre = (c, img, x, y, w, h) => { const k = Math.min(img.width / w, img.height / h); c.drawImage(img, (img.width - w * k) / 2, (img.height - h * k) / 2, w * k, h * k, x, y, w, h); };
/** Foto solta, cortada à tesoura: beirada preta fina, filete branco do papel e sombra de quem está um pouco levantada. */
export function solta(c, i, f, x, y, w, h, giro, t, borda = '#12100d', aba = 0, perto = true, efeito = 'love') { // perto = corta mais fechado, nos rostos
  const r = acaso(60 + i * 17), u = w / 148, j = () => (r() - 0.5) * 2.4 * u, b = (aba ? 6 : 2.6) * u, [el, d] = uma(`solta${i}`, () => tela(8, 8)); ajusta(el, Math.round(w), Math.round(h)); if (perto && efeito !== 'xoxo') { const [a, b, l, m] = f.corte ?? [0, 0, 1, 1]; f = { ...f, corte: [a + l * 0.08, b + m * 0.07, l * 0.84, m * 0.68] }; } compor(d, f, el.width, el.height, efeito, efeito === 'love' ? t : f.t ?? t);
  c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(giro); const p = new Path2D(`M${-w / 2 + j()} ${-h / 2 + j()}L${j()} ${-h / 2 + j()}L${w / 2 + j()} ${-h / 2 + j()}L${w / 2 + j()} ${j()}L${w / 2 + j()} ${h / 2 + aba * u + j()}L${-w / 2 + j()} ${h / 2 + aba * u + j()}Z`);
  c.shadowColor = 'rgb(20 2 6/.72)'; c.shadowBlur = 9 * u; c.shadowOffsetX = 2 * u; c.shadowOffsetY = 5 * u; c.fillStyle = borda; c.fill(p); c.shadowColor = 'transparent'; c.save(); c.clip(p); c.drawImage(el, -w / 2 + b, -h / 2 + b, w - 2 * b, h - 2 * b); const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, 'rgb(255 255 255/.1)'); g.addColorStop(0.4, 'rgb(255 255 255/0)'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); c.strokeStyle = 'rgb(214 208 196/.8)'; c.lineWidth = 0.9 * u; c.stroke(p); c.restore();
}
/** Moldura de renda em volta de uma tirinha de w por h, centrada na origem. */
export function renda(c, w, h) { const R = w / 0.708, H = h / 0.896; c.save(); c.shadowColor = 'rgb(0 4 20/.6)'; c.shadowBlur = w * 0.04; c.shadowOffsetY = w * 0.02; c.drawImage(PECAS.renda, -R / 2, -H / 2, R, H); c.restore(); }
/** Cartão do Love. fotos = uma (espelho ao vivo) ou quatro (resultado). As medidas são as da referência, num papel de 736 de largura. */
export function mural(c, fotos, w, h, tipo, t = 6, tira, efeito = 'love') {
  w = Math.round(w); h = Math.round(h); const k = Math.min(w / (h > w * 1.6 ? 610 : 736), h / 850), so = fotos.length === 1, X = w / 2, Y = h / 2, q = (x, y, a, b) => [X + (x - 368) * k, Y + (y - 472) * k, a * k, b * k];
  const estrelas = (s, n, livres) => { const r = acaso(s); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, z = (9 + r() ** 3 * 34) * k, g = r() * TAU; if (livres.some(([a, b, l, m]) => x > a - z / 3 && x < a + l + z / 3 && y > b - z / 3 && y < b + m + z / 3)) continue; c.save(); c.translate(x, y); c.rotate(g); c.shadowColor = 'rgb(0 0 0/.55)'; c.shadowBlur = 4 * k; c.shadowOffsetY = 2 * k; c.drawImage(PECAS[i % 2 ? 'ouro' : 'prata'], -z / 2, -z / 2, z, z); c.restore(); } };
  if (tipo === 'carta') {
    const M = so ? q(70, 64, 596, 806) : q(125, 140, 487, 663), a = 18 * k; M[1] = so ? (h - (M[3] = Math.min(M[3], h * 0.9))) / 2 : M[1]; const L = [M[0] + a, M[1] + (so ? a : 29 * k), M[2] - 2 * a, M[3] - (so ? 2 * a : 56 * k)];
    const fundo = uma(`carta${w}x${h}${so}`, () => { const [el, d] = tela(w, h); d.imageSmoothingQuality = 'high'; cobre(d, PECAS.carta, 0, 0, w, h); d.save(); d.shadowColor = 'rgb(70 40 30/.5)'; d.shadowBlur = 13 * k; d.shadowOffsetX = 5 * k; d.shadowOffsetY = 9 * k; d.fillStyle = '#f4f2ed'; d.fillRect(...M); d.restore(); cobre(d, PECAS.branco, ...M); cobre(d, PECAS.lona, ...L); d.strokeStyle = 'rgb(30 0 8/.4)'; d.lineWidth = 1.5 * k; d.strokeRect(...L); return el; });
    c.drawImage(fundo, 0, 0); if (so) solta(c, 0, fotos[0], L[0] + 34 * k, L[1] + 58 * k, L[2] - 68 * k, L[3] - 92 * k, -0.004, t, undefined, 0, false);
    else [[205, 295, 148, 190, -0.004], [372, 293, 149, 192, 0.006], [207, 523, 148, 191, -0.008], [375, 523, 148, 186, 0.003]].forEach(([x, y, a, b, g], i) => solta(c, i, fotos[i], ...q(x, y, a, b), g, t, undefined, 0, true, efeito));
    const z = 142 * k; c.save(); c.shadowColor = 'rgb(20 0 4/.6)'; c.shadowBlur = 8 * k; c.shadowOffsetX = 3 * k; c.shadowOffsetY = 5 * k; c.drawImage(PECAS.lacre, X - z / 2, (so ? M[1] + 26 * k : q(0, 178)[1]) - z / 2, z, z); c.restore(); return;
  }
  const fundo = uma(`${tipo}${w}x${h}`, () => { const [el, d] = tela(w, h); d.imageSmoothingQuality = 'high'; cobre(d, PECAS[tipo === 'veludo' ? 'veludo' : 'jeans'], 0, 0, w, h); const g = d.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgb(255 230 220/.1)'); g.addColorStop(0.5, 'rgb(0 0 0/0)'); g.addColorStop(1, 'rgb(0 0 0/.34)'); d.fillStyle = g; d.fillRect(0, 0, w, h); return el; }); c.drawImage(fundo, 0, 0);
  if (so) { const a = [w * 0.09, h * 0.065, w * 0.82, h * 0.8]; estrelas(9, 26, [a]); solta(c, 0, fotos[0], ...a, 0.012, t, '#f3ecdc', 18, false); return; }
  if (tipo === 'veludo') { const a = 300 * k, b = 372 * k; estrelas(4, 34, [[X - 262 * k, Y - 400 * k, a, b], [X - 32 * k, Y + 8 * k, a, b]]); solta(c, 1, fotos[1], X - 262 * k, Y - 400 * k, a, b, -0.045, t, '#f3ecdc', 13); solta(c, 0, fotos[0], X - 32 * k, Y + 8 * k, a, b, 0.05, t, '#f3ecdc', 13); return; }
  const H = Math.min(h * 0.83, 806 * k), R = H / 4; c.save(); c.translate(X, Y); c.rotate(0.03); renda(c, R, H); if (tira) c.drawImage(tira, -R / 2, -H / 2, R, H); c.restore(); estrelas(12, 40, [[X - R * 0.75, Y - H * 0.57, R * 1.5, H * 1.14]]);
}

/** Desenha uma imagem com o efeito em c, do tamanho w x h, no instante t. f = { img, mascara, corte, espelho }. */
export function compor(c, f, w, h, id, t = 6, { foco = 0.4, pe = 0 } = {}) { // pe = faixa de baixo ocupada pela tirinha
  w = Math.round(w); h = Math.round(h); const e = EFEITOS[id]; carrega(f, w, h, foco);
  if (id === 'love') cabine(c, f, w, h, t);
  else { banha(c, f, w, h, e, 0, t); if (id === 'xoxo') batom(c, f, w, h, t, pe); if (e.data) { const z = w * 0.052, d = new Date(); c.save(); c.font = `${z}px Visor`; c.textAlign = 'right'; c.fillStyle = '#ff8a3c'; c.shadowColor = '#ff4a00'; c.shadowBlur = z * 0.5; c.fillText(`${String(d.getDate()).padStart(2, '0')} ${d.getMonth() + 1} '${String(d.getFullYear()).slice(2)}`, w * 0.95, h * 0.93); c.restore(); } }
}
