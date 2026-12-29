import { desenhar } from './desenho.js';
import { EFEITOS, tela } from './efeitos.js';
import { compor, mural, pecas } from './vivo.js';
import { ACABAMENTOS, COLECOES, MODELOS, TH, TW, fontes, foto, janela, montar } from './tirinhas.js';
import { ARRUMA, ENFEITES, FUNDOS, fundo, montarStory } from './stories.js';
import { separar } from './gente.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, espera = ms => new Promise(ok => setTimeout(ok, ms));
const imagem = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, novo = (tag, p, ...f) => { const e = Object.assign(document.createElement(tag), p); e.append(...f); return e; };
desenhar();

const CENAS = {}, nomes = ['grupo', 'dupla', 'acena'], estilo = { efeito: 'love', love: 'carta', modelo: 'classica', cor: 0, fundo: 'carta', arruma: 'soltas', enfeite: 'nada', acabamento: 'fosco' };
let cena = 0, camera = null, traseira = false, mascara = null, inicio = performance.now() - 6000, fotos = [];
const recado = t => { $('#recado').textContent = t; }, agora = () => (performance.now() - inicio) / 1000;
/** Quadro da cena de exemplo: doze fotos em vaivém. */
const quadro = (nome, t) => { const k = Math.floor(t * 9) % 22, j = k < 12 ? k : 22 - k; return { ...CENAS[nome], corte: [j % 4 / 4, (j >> 2) / 3, 1 / 4, 1 / 3] }; };
const daVez = t => camera ? { img: camera, mascara: EFEITOS[estilo.efeito].vivo ? mascara : null, espelho: !traseira } : quadro(nomes[cena], t);

// ---------- só anima o que está na tela, um pouco de cada vez ----------
const vivos = new Map(), vista = new IntersectionObserver(l => l.forEach(e => { vivos.get(e.target).a = e.isIntersecting; }), { rootMargin: '80px' });
const viva = (el, pinta) => { vivos.set(el, { a: false, pinta, c: el.getContext('2d') }); vista.observe(el); };
let vez = 0; const erro = new Set();
function anda() { const l = [...vivos.values()].filter(v => v.a), t0 = performance.now(); for (let i = 0; i < l.length; i++) { const v = l[vez++ % l.length]; try { v.pinta(v.c, agora()); } catch (e) { if (!erro.has(e.message)) { erro.add(e.message); console.error(e); } } if (performance.now() - t0 > 18) break; } if (!calmo) requestAnimationFrame(anda); }

function escolhe(id, love = estilo.love) { estilo.efeito = id; estilo.love = love; if (id === 'xoxo' ) inicio = performance.now(); $$('#fita button,#combina button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); papel(); }

// ---------- câmera ----------
async function liga() {
  if (!navigator.mediaDevices?.getUserMedia) return recado('Este navegador não abre a câmera aqui. No Safari ou no Chrome ela abre.');
  desliga(); recado('Toque em permitir no aviso do navegador.');
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: traseira ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }), v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; await v.play(); camera = v; mascara = null; $('#ligar').lastChild.textContent = 'desligar a câmera'; recado('É você! Nada sai do seu aparelho.');
    const separa = async () => { if (camera !== v) return; if (EFEITOS[estilo.efeito].vivo) { try { if (!mascara) recado('Preparando o recorte do fundo. Leva alguns segundos só na primeira vez.'); const antes = mascara; mascara = await separar(v, mascara); if (!antes && camera === v) recado('Pronto. Nada sai do seu aparelho.'); } catch (e) { console.warn(e); return recado('O recorte do fundo não abriu neste navegador. O efeito funciona sem ele.'); } } setTimeout(separa, 45); }; separa();
  } catch (e) { desliga(); recado(e.name === 'NotFoundError' ? 'Não achei uma câmera neste aparelho. Continuo com o vídeo de exemplo.' : 'A câmera não foi liberada. Libere nas configurações do navegador, ou use fotos suas.'); }
}
function desliga() { camera?.srcObject.getTracks().forEach(t => t.stop()); camera = mascara = null; $('#ligar').lastChild.textContent = 'ligar minha câmera'; }
$('#ligar').onclick = () => camera ? (desliga(), recado('Câmera desligada. Vídeo de exemplo')) : liga();
$('#virar').onclick = () => { if (camera) { traseira = !traseira; liga(); } else { cena = (cena + 1) % 3; recado('Vídeo de exemplo'); } };
addEventListener('pagehide', desliga);

/** Guarda a foto sem efeito, a máscara e o instante: a tirinha refaz a mesma composição em alta. */
function clica() { const t = agora(), f = daVez(t), copia = (img, w, h) => { const [el, c] = tela(w, h), W = img.videoWidth || img.naturalWidth || img.width, H = img.videoHeight || img.naturalHeight || img.height, [x, y, a, b] = f.corte ?? [0, 0, 1, 1], k = Math.min(W * a / w, H * b / h); c.drawImage(img, W * x + (W * a - w * k) / 2, H * y + (H * b - h * k) * 0.4, w * k, h * k, 0, 0, w, h); return el; }; return { img: copia(f.img, 800, 1000), mascara: f.mascara && copia(f.mascara, 256, 320), t: Math.max(3, t) }; }
let posando = false;
$('#disparo').onclick = async () => {
  if (posando) return; posando = true; const novas = [], l = $$('#poses li'); l.forEach(e => e.querySelector('canvas')?.remove());
  for (let i = 0; i < 4; i++) { for (const n of [3, 2, 1]) { $('#conta').textContent = n; await espera(620); } $('#conta').textContent = ''; const f = clica(); novas.push(f); $('#flash').animate({ opacity: [calmo ? 0.3 : 0.95, 0] }, { duration: 500 }); l[i].append(foto(f, 54, 70, estilo.efeito)); if (!camera) cena = (cena + (i % 2)) % 3; await espera(420); }
  fotos = novas; minhas = true; posando = false; recado('As quatro já estão nas tirinhas, mais abaixo.'); papel();
};

// ---------- fotos da pessoa ----------
$('#minhas').onclick = () => $('#arquivos').click();
$('#arquivos').onchange = async e => {
  const l = [...e.target.files].slice(0, 4); e.target.value = ''; if (!l.length) return; recado('Abrindo as fotos e separando as pessoas do fundo...');
  const boas = []; let semRecorte = false; for (const a of l) { const url = URL.createObjectURL(a); try { const i = await imagem(url), k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), [img, c] = tela(i.naturalWidth * k, i.naturalHeight * k); c.drawImage(i, 0, 0, img.width, img.height); const m = await separar(img).catch(x => { console.warn(x); semRecorte = true; return null; }); boas.push({ img, mascara: m, t: 7 + boas.length * 5.3 }); } catch { /* arquivo que não é foto */ } finally { URL.revokeObjectURL(url); } }
  if (!boas.length) return recado('Essas fotos não abriram. Tente em JPG ou PNG.');
  fotos = [0, 1, 2, 3].map(i => ({ ...boas[i % boas.length], t: 7 + i * 5.3 })); suas = minhas = true; desliga(); recado(semRecorte ? 'Suas fotos estão no espelho e nas tirinhas. O recorte do fundo não abriu neste navegador.' : 'Suas fotos estão no espelho e nas tirinhas.'); papel();
};
let suas = false, minhas = false;
/** As quatro do cartão do Love: as da pessoa, ou quatro momentos da mesma cena de exemplo. */
const quatro = () => minhas ? fotos : [0.05, 0.45, 0.85, 1.2].map(t => quadro('dupla', t));

// ---------- papel: tudo que usa as quatro fotos ----------
const chaves = COLECOES.flatMap(c => c.modelos.map((m, i) => [m, i ? `${c.nome}: ${MODELOS[m].nome}` : c.nome]));
const pede = o => ({ fotos, efeito: estilo.efeito, ...o }), copia = (alvo, de, y = 0, h = de.height) => { alvo.width = de.width; alvo.height = h; alvo.getContext('2d').drawImage(de, 0, -y); };
let pedido = 0, historia = null, tirinha = null;
/** Refaz só o Stories: o resto da página não muda com o fundo. */
function stories() {
  for (const [k, l] of [['fundo', '#fundos'], ['arruma', '#arruma'], ['enfeite', '#enfeites']]) $$(`${l} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo[k]));
  if (!tirinha) return; $('#guarda').hidden = true; diz(''); historia = { ...montarStory({ fotos, efeito: estilo.efeito, tira: tirinha, papel: estilo.fundo, arruma: estilo.arruma, enfeite: estilo.enfeite }), sobre: montar(pede({ modelo: estilo.modelo, cor: estilo.cor, so: 'sobre' })) }; $('#stories').getContext('2d').drawImage(historia.base, 0, 0, 540, 960);
}
function muda(k, id) { estilo[k] = id; if (k === 'enfeite' && id === 'renda' && estilo.arruma === 'soltas') estilo.arruma = 'uma'; if (k === 'arruma' && id === 'soltas' && estilo.enfeite === 'renda') estilo.enfeite = 'nada'; stories(); } // a renda é moldura de tirinha
const diz = t => { $('#avisa').textContent = t; }, dizTira = t => { $('#avisaTira').textContent = t; };
/** Entrega a imagem: compartilhar no celular, baixar no computador. Se nada disso abrir, mostra a imagem para segurar o dedo. */
async function salva(el, nome, guarda, avisa) {
  const blob = await new Promise(ok => el.toBlob(ok, 'image/jpeg', 0.93)), arquivo = new File([blob], nome, { type: 'image/jpeg' });
  try {
    if (window.claude?.use) { const d = await Promise.race([claude.use('downloads'), espera(4000)]); if (!d) throw Error('sem salvar'); await d.save({ filename: nome, data: blob }); }
    else if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo] });
    else { const a = novo('a', { href: URL.createObjectURL(blob), download: nome }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } avisa('Pronto.');
  } catch (e) { if (e.code === 'declined' || e.name === 'AbortError') return; if (guarda.src) URL.revokeObjectURL(guarda.src); guarda.src = URL.createObjectURL(blob); guarda.hidden = false; avisa('Segure o dedo na imagem para salvar.'); }
}
$('#salvar').onclick = () => historia && salva(historia.base, 'connect-stories.jpg', $('#guarda'), diz);
$('#baixar').onclick = () => tirinha && salva($('.via'), 'connect-tirinha.jpg', $('#guardaTira'), dizTira);
async function papel() {
  const meu = ++pedido, m = MODELOS[estilo.modelo]; 
  $('#cores').replaceChildren(...Object.entries(m.cores).map(([n, [p, t, k]], i) => { const d = document.createElement('i'); d.style.background = p === '#fff' || p === '#fcfbf9' || p === '#fdfcfb' ? (estilo.modelo === 'semborda' ? t : p) : p; void k; const b = novo('button', { type: 'button', onclick: () => { estilo.cor = i; papel(); } }, d, n.toLowerCase()); b.setAttribute('aria-pressed', i === estilo.cor); return b; }));
  $$('#varal button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo.modelo)); historia = null;
  await espera(30); if (meu !== pedido) return;
  const preta = montar({ fotos: quatro(), efeito: 'love', modelo: 'classica' }); $$('[data-mural]').forEach(el => mural(el.getContext('2d'), quatro(), el.width, el.height, el.dataset.mural, 6, preta));
  $$('#papeis button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo.acabamento)); $('#guardaTira').hidden = true; dizTira('');
  const grande = montar(pede({ modelo: estilo.modelo, cor: estilo.cor, acabamento: estilo.acabamento })); $$('.via').forEach(v => copia(v, grande)); tirinha = estilo.efeito === 'xoxo' ? montar(pede({ modelo: estilo.modelo, cor: estilo.cor })) : grande; stories(); // o batom em movimento cobriria o acabamento
  for (const el of $$('#papeis canvas')) { await espera(0); if (meu !== pedido) return; copia(el, montar(pede({ modelo: estilo.modelo, cor: estilo.cor, acabamento: el.dataset.id })), 700, 940); }
  for (const b of $$('#varal button')) { await espera(0); if (meu !== pedido) return; copia(b.querySelector('canvas'), montar(pede({ modelo: b.dataset.id, cor: b.dataset.id === estilo.modelo ? estilo.cor : 0, escala: 0.5 }))); }
}
/** Stories em movimento: o papel e as fotos ficam parados, só o batom se escreve de novo. */
function anima(c, t) {
  if (!historia?.onde.length || estilo.efeito !== 'xoxo') return; const { base, topo, sobre, onde } = historia, m = MODELOS[estilo.modelo], k = 0.5 * onde[0][2] / TW; c.drawImage(base, 0, 0, 540, 960);
  const quadros = m.fotos.map((f, i) => { const s = f.onda ? 40 : 0; return foto(fotos[i], (f.w + s) * k * 1.6, (f.h + s) * k * 1.6, estilo.efeito, { pe: f.livre, foco: f.foco, t: t % 5 }); });
  for (const [x, y, w, a] of onde) { c.save(); c.scale(0.5, 0.5); c.translate(x, y); c.rotate(a); c.scale(w / TW, w / TW); c.translate(-TW / 2, 0); m.fotos.forEach((f, i) => janela(c, f, () => quadros[i])); c.drawImage(sobre, 0, 0, TW, TH); c.restore(); }
  c.drawImage(topo, 0, 0, 540, 960);
}

// ---------- monta a página ----------
const miolo = (id, w, h) => { const [el] = tela(w, h); el.setAttribute('aria-hidden', 'true'); el.dataset.id = id; return el; };
(async () => {
  await Promise.all(nomes.map(async n => { const [img, m] = await Promise.all([imagem(`./cenas/${n}.jpg`), imagem(`./cenas/${n}-m.jpg`)]); CENAS[n] = { img, mascara: m }; }));
  fotos = await Promise.all([1, 2, 3, 4].map(async i => { const [img, m] = await Promise.all([imagem(`./cenas/${i}.jpg`), imagem(`./cenas/${i}-m.jpg`)]); return { img, mascara: m, t: 3 + i * 5 }; })); await Promise.all([fontes, pecas]);
  const ids = Object.keys(EFEITOS), pintaMini = (c, id, t) => compor(c, suas ? fotos[0] : quadro('dupla', 0), c.canvas.width, c.canvas.height, id, t);
  for (const id of ids) { const el = miolo(id, 128, 160), b = novo('button', { type: 'button', onclick: () => escolhe(id) }, el, EFEITOS[id].nome); b.dataset.id = id; $('#fita').append(b); if (EFEITOS[id].vivo) viva(el, (c, t) => pintaMini(c, id, t + 4)); else pintaMini(el.getContext('2d'), id, 2);
    if (!EFEITOS[id].vivo) { const g = miolo(id, 260, 325); compor(g.getContext('2d'), CENAS.dupla && fotos[1], 260, 325, id, 2); $('#grade').append(novo('button', { type: 'button', onclick: () => { escolhe(id); $('#camera').scrollIntoView(); } }, g, EFEITOS[id].nome)); } }
  for (const id of ['original', 'xoxo', 'love', 'pb', 'vintage', 'descartavel']) { const b = novo('button', { type: 'button', onclick: () => escolhe(id) }, EFEITOS[id].nome); b.dataset.id = id; $('#combina').append(b); }
  for (const [m, nome] of chaves) { const b = novo('button', { type: 'button', onclick: () => { estilo.modelo = m; estilo.cor = 0; papel(); } }, miolo(m, 300, 1200), nome); b.dataset.id = m; $('#varal').append(b); }
  for (const [a, n] of Object.entries(ACABAMENTOS)) { const b = novo('button', { type: 'button', onclick: () => { estilo.acabamento = a; papel(); } }, miolo(a, 600, 940), n); b.dataset.id = a; $('#papeis').append(b); }
  for (const [id, n] of Object.entries(FUNDOS)) { const el = miolo(id, 128, 160); fundo(el.getContext('2d'), id, 128, 160); $('#fundos').append(Object.assign(novo('button', { type: 'button', onclick: () => muda('fundo', id) }, el, n))); $('#fundos').lastChild.dataset.id = id; }
  for (const [k, l, o] of [['arruma', '#arruma', ARRUMA], ['enfeite', '#enfeites', ENFEITES]]) for (const [id, n] of Object.entries(o)) { const b = novo('button', { type: 'button', onclick: () => muda(k, id) }, n); b.dataset.id = id; $(l).append(b); }
  const DOLOVE = { carta: ['carta', 'soltas', 'nada'], veludo: ['veludo', 'soltas', 'estrelas'], renda: ['jeans', 'uma', 'renda'] };
  $$('[data-ver]').forEach(b => { b.onclick = () => { if (b.dataset.love) [estilo.fundo, estilo.arruma, estilo.enfeite] = DOLOVE[b.dataset.love]; escolhe(b.dataset.ver, b.dataset.love); $('#camera').scrollIntoView(); }; });
  $$('canvas[data-vivo]').forEach(el => viva(el, (c, t) => compor(c, quadro(el.dataset.cena, t), el.width, el.height, el.dataset.vivo, el.dataset.vivo === 'xoxo' ? t % 9 : t + 5)));
  viva($('#espelho'), (c, t) => { const f = suas && !camera && !posando ? fotos[Math.floor(t / 3) % 4] : daVez(t); if (estilo.efeito === 'love') mural(c, [f], 600, 750, estilo.love === 'renda' ? 'jeans' : estilo.love, t); else compor(c, f, 600, 750, estilo.efeito, t); }); viva($('#stories'), anima);
  escolhe('love'); for (const v of vivos.values()) { if (v.pinta !== anima) v.pinta(v.c, agora()); await espera(0); } if (calmo) { await espera(400); vivos.forEach(v => { v.a = true; }); for (let i = 0; i < vivos.size; i++) anda(); } else anda(); document.body.dataset.pronta = 1;
})().catch(e => { console.error(e); recado('A cabine não abriu neste navegador. Tente no Safari ou no Chrome atualizado.'); });
