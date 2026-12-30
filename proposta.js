import { boneco, cabine, desenhar } from './desenho.js';
import { EFEITOS, tela } from './efeitos.js';
import { compor, mural, pecas } from './vivo.js';
import { ACABAMENTOS, COLECOES, MODELOS, TH, TW, fontes, foto, janela, montar } from './tirinhas.js';
import { ARRUMA, ENFEITES, FUNDOS, fundo, montarStory } from './stories.js';
import { separar } from './gente.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, espera = ms => new Promise(ok => setTimeout(ok, ms));
const imagem = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, novo = (tag, p, ...f) => { const e = Object.assign(document.createElement(tag), p); e.append(...f); return e; };
desenhar();

const BONECOS = [0, 1, 2, 3].map(boneco), LIMITE = 20, estilo = { efeito: 'love', love: 'carta', modelo: 'classica', cor: 0, fundo: 'carta', arruma: 'soltas', enfeite: 'nada', acabamento: 'fosco' };
// todas = o que a pessoa tirou ou abriu; vagas = as quatro escolhidas; fotos = as quatro da tirinha, sem buraco. shortcut: 20 fotos por vez, por causa da memória do iPhone.
let camera = null, traseira = false, mascara = null, inicio = performance.now() - 6000, todas = [], vagas = [null, null, null, null], fotos = [], rosto = BONECOS[0];
let some; const recado = (t, fica) => { clearTimeout(some); $('#recado').textContent = t; if (!fica) some = setTimeout(recado, 6000, '', 1); }, agora = () => (performance.now() - inicio) / 1000;
const daVez = t => camera ? { img: camera, mascara: EFEITOS[estilo.efeito].vivo ? mascara : null, espelho: !traseira } : fotos.length ? fotos[Math.floor(t / 3) % 4] : BONECOS[0];

// ---------- só anima o que está na tela, um pouco de cada vez ----------
const vivos = new Map(), vista = new IntersectionObserver(l => l.forEach(e => { vivos.get(e.target).a = e.isIntersecting; }), { rootMargin: '80px' });
const viva = (el, pinta) => { vivos.set(el, { a: false, pinta, c: el.getContext('2d') }); vista.observe(el); };
let vez = 0; const erro = new Set();
function anda() { const l = [...vivos.values()].filter(v => v.a), t0 = performance.now(); for (let i = 0; i < l.length; i++) { const v = l[vez++ % l.length]; try { v.pinta(v.c, agora()); } catch (e) { if (!erro.has(e.message)) { erro.add(e.message); console.error(e); } } if (performance.now() - t0 > 18) break; } if (!calmo) requestAnimationFrame(anda); }

function escolhe(id, love = estilo.love) { estilo.efeito = id; estilo.love = love; if (id === 'xoxo' ) inicio = performance.now(); $$('#fita button,#combina button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); papel(); }

// ---------- câmera ----------
async function liga() {
  if (!navigator.mediaDevices?.getUserMedia) return recado('Este navegador não abre a câmera aqui. No Safari ou no Chrome ela abre.', 1);
  desliga(); recado('Toque em permitir no aviso do navegador.', 1);
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: traseira ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }), v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; await v.play(); camera = v; mascara = null; $('#ligar').hidden = true; recado('Nada sai do seu aparelho.');
    setTimeout(() => { if (camera === v && !fotos.length) { rosto = clica(); minis(); } }, 900);
    const separa = async () => { if (camera !== v) return; if (EFEITOS[estilo.efeito].vivo) { try { if (!mascara) recado('Preparando o recorte do fundo. Leva alguns segundos só na primeira vez.', 1); const antes = mascara; mascara = await separar(v, mascara); if (!antes && camera === v) recado('Pronto. Nada sai do seu aparelho.'); } catch (e) { console.warn(e); return recado('O recorte do fundo não abriu neste navegador. O efeito funciona sem ele.'); } } setTimeout(separa, 45); }; separa();
  } catch (e) { desliga(); recado(e.name === 'NotFoundError' ? 'Não achei uma câmera neste aparelho. Você pode usar fotos suas.' : 'A câmera não foi liberada. Libere nas configurações do navegador, ou use fotos suas.', 1); }
}
function desliga() { camera?.srcObject.getTracks().forEach(t => t.stop()); camera = mascara = null; $('#ligar').hidden = false; }
$('#ligar').onclick = liga;
$('#virar').onclick = () => { if (posando) return; traseira = !traseira; liga(); };
addEventListener('pagehide', desliga);

/** Guarda a foto sem efeito, a máscara e o instante: a tirinha refaz a mesma composição em alta. */
function clica() { const t = agora(), f = daVez(t), copia = (img, w, h) => { const [el, c] = tela(w, h), W = img.videoWidth || img.naturalWidth || img.width, H = img.videoHeight || img.naturalHeight || img.height, [x, y, a, b] = f.corte ?? [0, 0, 1, 1], k = Math.min(W * a / w, H * b / h); c.drawImage(img, W * x + (W * a - w * k) / 2, H * y + (H * b - h * k) * 0.4, w * k, h * k, 0, 0, w, h); return el; }; return { img: copia(f.img, 800, 1000), mascara: f.mascara && copia(f.mascara, 256, 320), t: Math.max(3, t) }; }
let posando = false;
/** As quatro primeiras saem em sequência; depois, cada toque tira mais uma. */
$('#disparo').onclick = async () => {
  if (posando) return; if (!camera) return liga(); if (todas.length >= LIMITE) return recado(CHEIO);
  posando = true; const n = todas.length ? 1 : 4; recado('', 1); scrollTo(0, 0); // o espelho e a contagem sempre à vista
  for (let i = 0; i < n && camera; i++) { for (const n of [3, 2, 1]) { $('#conta').textContent = n; await espera(620); } $('#conta').textContent = ''; if (!camera) break; const f = clica(); guarda(f); $('#flash').animate({ opacity: [calmo ? 0.3 : 0.95, 0] }, { duration: 500 }); if (n > 1) $$('#poses li')[i].append(foto(f, 54, 70, 'original')); await espera(420); }
  posando = false; if (!todas.length) return; recado(todas.length > 4 ? `Já são ${todas.length}. Toque em escolher.` : 'Ficou boa? Toque de novo para tirar mais.'); mostra();
};

// ---------- fotos da pessoa ----------
$('#minhas').onclick = () => $('#arquivos').click();
$('#arquivos').onchange = async e => {
  const l = [...e.target.files].slice(0, LIMITE - todas.length); e.target.value = ''; if (!l.length) return todas.length < LIMITE || recado(CHEIO); posando = true; recado('Abrindo as fotos e separando as pessoas do fundo...', 1);
  const boas = []; let semRecorte = false; for (const a of l) { const url = URL.createObjectURL(a); try { const i = await imagem(url), k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), [img, c] = tela(i.naturalWidth * k, i.naturalHeight * k); c.drawImage(i, 0, 0, img.width, img.height); const m = await separar(img).catch(x => { console.warn(x); semRecorte = true; return null; }); boas.push({ img, mascara: m, t: 7 + (todas.length + boas.length) * 5.3 }); } catch { /* arquivo que não é foto */ } finally { URL.revokeObjectURL(url); } }
  posando = false; if (!boas.length) return recado('Essas fotos não abriram. Tente em JPG ou PNG.');
  boas.forEach(guarda); desliga(); recado(semRecorte ? 'Suas fotos entraram. O recorte do fundo não abriu neste navegador.' : 'Suas fotos entraram.'); mostra();
};
// ---------- escolher as quatro ----------
const CHEIO = `Já são ${LIMITE} fotos. Escolha as quatro mais abaixo.`;
function guarda(f) { todas.push(f); const v = vagas.indexOf(null); if (v >= 0) vagas[v] = f; }
/** Tira a foto da tirinha, põe na primeira vaga ou, com as quatro cheias, troca a última. */
function marca(f) {
  const v = vagas.indexOf(f), livre = vagas.indexOf(null); let diz = '';
  if (v >= 0) { if (vagas.filter(Boolean).length === 1) return; vagas[v] = null; } else { vagas[livre < 0 ? 3 : livre] = f; if (livre < 0) diz = 'Entrou no lugar da foto 4.'; }
  mostra(diz);
}
function mostra(diz = '') {
  const cheias = vagas.filter(Boolean), falta = 4 - cheias.length; fotos = vagas.map((f, i) => f ?? cheias[i % cheias.length]);
  for (const f of todas) if (!f.botao) { f.botao = novo('button', { type: 'button', onclick: () => marca(f) }, foto(f, 240, 300, 'original'), novo('b', {})); $('#contato').append(f.botao); }
  todas.forEach((f, i) => { const v = vagas.indexOf(f) + 1; f.botao.setAttribute('aria-pressed', !!v); f.botao.setAttribute('aria-label', `Foto ${i + 1}${v ? `, lugar ${v} na tirinha` : ''}`); f.botao.lastChild.textContent = v || ''; });
  $('#poses').hidden = true;
  $('#falta').textContent = falta ? `Falta${falta > 1 ? 'm' : ''} ${falta}. Sem escolher, a foto se repete.` : diz;
  $$('main>section,#ver').forEach(s => { s.hidden = false; }); rosto = fotos[0]; minis(); papel();
}
$('#ver').onclick = () => $('#escolha').scrollIntoView();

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
  if (!fotos.length) return;
  const meu = ++pedido, m = MODELOS[estilo.modelo]; 
  $('#cores').replaceChildren(...Object.entries(m.cores).map(([n, [p, t, k]], i) => { const d = document.createElement('i'); d.style.background = p === '#fff' || p === '#fcfbf9' || p === '#fdfcfb' ? (estilo.modelo === 'semborda' ? t : p) : p; void k; const b = novo('button', { type: 'button', onclick: () => { estilo.cor = i; papel(); } }, d, n.toLowerCase()); b.setAttribute('aria-pressed', i === estilo.cor); return b; }));
  $$('#varal button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo.modelo)); historia = null;
  await espera(30); if (meu !== pedido) return;
  const preta = montar({ fotos, efeito: 'love', modelo: 'classica' }); $$('[data-mural]').forEach(el => mural(el.getContext('2d'), fotos, el.width, el.height, el.dataset.mural, 6, preta));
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

// ---------- entrada ----------
const larga = matchMedia('(min-aspect-ratio:1/1)'), VITRINE = [['classica', 'original'], ['faixa', 'pb'], ['pelicula', 'filme'], ['minimalista', 'vintage'], ['semborda', 'contraste']];
async function fachada() {
  const c = cabine(larga.matches), el = $('#fachada'), casa = $('#casa'), b = $('#entrar'); el.innerHTML = c.svg; el.querySelector('.cortina').style.transformOrigin = `${c.trilho}px 0`;
  casa.style.setProperty('--prop', c.W / c.H); casa.style.setProperty('--w', c.W); casa.style.transformOrigin = `${c.botao.x}% 46%`; b.style.left = `${c.botao.x}%`; b.style.top = `${c.botao.y}%`;
  const meu = el.firstChild; await fontes; if (el.firstChild !== meu) return;
  c.fitas.forEach((p, i) => { const x = montar({ fotos: BONECOS, modelo: VITRINE[i][0], efeito: VITRINE[i][1], escala: 0.5 }); Object.assign(x.style, { left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, transform: `rotate(${p.g}deg)` }); el.append(x); });
}
larga.addEventListener('change', fachada); fachada();
$('#entrar').onclick = async () => {
  const casa = $('#casa'); if (casa.classList.contains('aberta')) return;
  casa.classList.add('aberta'); if (!calmo) { await espera(1150); casa.classList.add('entrando'); await espera(620); }
  document.body.classList.remove('fora'); $('#entrada').hidden = true; scrollTo(0, 0); $('h1').focus({ preventScroll: true });
  if (!calmo) $('main').animate({ opacity: [0, 1], transform: ['scale(.9)', 'none'] }, { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }); liga();
};
$('#sair').onclick = () => { if (!todas.length || confirm('Ao sair, as fotos são apagadas. Sair da cabine?')) location.reload(); };

// ---------- monta a página ----------
/** Refaz as miniaturas paradas com o rosto da vez: o bonequinho, a câmera ou a primeira foto. */
function minis() { $$('#fita canvas,#grade canvas').forEach(el => { if (!EFEITOS[el.dataset.id].vivo) compor(el.getContext('2d'), rosto, el.width, el.height, el.dataset.id, 2); }); }
const miolo = (id, w, h) => { const [el] = tela(w, h); el.setAttribute('aria-hidden', 'true'); el.dataset.id = id; return el; };
(async () => {
  await Promise.all([fontes, pecas]);
  const ids = Object.keys(EFEITOS);
  for (const id of ids) { const el = miolo(id, 128, 160), b = novo('button', { type: 'button', onclick: () => escolhe(id) }, el, EFEITOS[id].nome); b.dataset.id = id; $('#fita').append(b); if (EFEITOS[id].vivo) viva(el, (c, t) => compor(c, rosto, 128, 160, id, t + 4));
    if (!EFEITOS[id].vivo) { const g = miolo(id, 260, 325); $('#grade').append(novo('button', { type: 'button', onclick: () => { escolhe(id); $('#camera').scrollIntoView(); } }, g, EFEITOS[id].nome)); } }
  for (const id of ['original', 'xoxo', 'love', 'pb', 'vintage', 'descartavel']) { const b = novo('button', { type: 'button', onclick: () => escolhe(id) }, EFEITOS[id].nome); b.dataset.id = id; $('#combina').append(b); }
  for (const [m, nome] of chaves) { const b = novo('button', { type: 'button', onclick: () => { estilo.modelo = m; estilo.cor = 0; papel(); } }, miolo(m, 300, 1200), nome); b.dataset.id = m; $('#varal').append(b); }
  for (const [a, n] of Object.entries(ACABAMENTOS)) { const b = novo('button', { type: 'button', onclick: () => { estilo.acabamento = a; papel(); } }, miolo(a, 600, 940), n); b.dataset.id = a; $('#papeis').append(b); }
  for (const [id, n] of Object.entries(FUNDOS)) { const el = miolo(id, 128, 160); fundo(el.getContext('2d'), id, 128, 160); $('#fundos').append(Object.assign(novo('button', { type: 'button', onclick: () => muda('fundo', id) }, el, n))); $('#fundos').lastChild.dataset.id = id; }
  for (const [k, l, o] of [['arruma', '#arruma', ARRUMA], ['enfeite', '#enfeites', ENFEITES]]) for (const [id, n] of Object.entries(o)) { const b = novo('button', { type: 'button', onclick: () => muda(k, id) }, n); b.dataset.id = id; $(l).append(b); }
  const DOLOVE = { carta: ['carta', 'soltas', 'nada'], veludo: ['veludo', 'soltas', 'estrelas'], renda: ['jeans', 'uma', 'renda'] };
  $$('[data-ver]').forEach(b => { b.onclick = () => { if (b.dataset.love) [estilo.fundo, estilo.arruma, estilo.enfeite] = DOLOVE[b.dataset.love]; escolhe(b.dataset.ver, b.dataset.love); $('#camera').scrollIntoView(); }; });
  viva($('#batom'), (c, t) => compor(c, rosto, 480, 600, 'xoxo', t % 5));
  viva($('#espelho'), (c, t) => { const f = daVez(t); if (estilo.efeito === 'love') mural(c, [f], 600, 750, estilo.love === 'renda' ? 'jeans' : estilo.love, t); else compor(c, f, 600, 750, estilo.efeito, t); }); viva($('#stories'), anima);
  minis(); escolhe('love'); for (const v of vivos.values()) { if (v.pinta !== anima) v.pinta(v.c, agora()); await espera(0); } if (calmo) { await espera(400); vivos.forEach(v => { v.a = true; }); for (let i = 0; i < vivos.size; i++) anda(); } else anda(); document.body.dataset.pronta = 1;
})().catch(e => { console.error(e); recado('A cabine não abriu neste navegador. Tente no Safari ou no Chrome atualizado.'); });
