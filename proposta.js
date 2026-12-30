import { boneco, cabine, desenhar, panos } from './desenho.js';
import { EFEITOS, tela } from './efeitos.js';
import { compor, mural, pecas } from './vivo.js';
import { ACABAMENTOS, COLECOES, MODELOS, TH, TW, fontes, foto, janela, montar } from './tirinhas.js';
import { ARRUMA, ENFEITES, FUNDOS, fundo, montarStory } from './stories.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, espera = ms => new Promise(ok => setTimeout(ok, ms));
const imagem = async s => { const i = new Image(); i.src = s; await i.decode(); return i; }, novo = (tag, p, ...f) => { const e = Object.assign(document.createElement(tag), p); e.append(...f); return e; };
desenhar();

const BONECOS = [0, 1, 2, 3].map(boneco), LIMITE = 20, estilo = { efeito: 'love', love: 'carta', modelo: 'classica', cor: 0, fundo: 'carta', arruma: 'soltas', enfeite: 'nada', acabamento: 'fosco' };
// todas = o que a pessoa tirou ou abriu; vagas = as quatro escolhidas; fotos = as quatro da tirinha, sem buraco. shortcut: 20 fotos por vez, por causa da memória do iPhone.
let camera = null, ligada = false, traseira = false, posando = false, nFotos = 0, nRosto = 0, inicio = performance.now() - 6000, todas = [], vagas = [null, null, null, null], fotos = [], rosto = BONECOS[0];
let some; const recado = (t, fica) => { clearTimeout(some); $('#recado').textContent = t; if (!fica) some = setTimeout(recado, 6000, '', 1); }, agora = () => (performance.now() - inicio) / 1000;
const daVez = t => camera ? { img: camera, espelho: !traseira } : fotos.length ? fotos[Math.floor(t / 3) % 4] : BONECOS[0];

// ---------- desenha só o que está na tela ----------
// vivos se mexem, cada um no seu ritmo (ms). paradas só se refazem quando a chave muda, uma por quadro, para o toque e a rolagem não travarem.
const vivos = new Map(), paradas = new Map(), erro = new Set();
const vista = new IntersectionObserver(l => l.forEach(e => { for (const m of [vivos, paradas]) if (m.has(e.target)) m.get(e.target).a = e.isIntersecting; }), { rootMargin: '120px' });
const viva = (el, ms, pinta) => { vivos.set(el, { ms, pinta, c: el.getContext('2d'), u: 0 }); vista.observe(el); }, parada = (el, chave, pinta) => { paradas.set(el, { chave, pinta }); vista.observe(el); };
const tenta = f => { try { f(); } catch (e) { if (!erro.has(e.message)) { erro.add(e.message); console.error(e); } } };
let correndo = false; // enquanto a cortina corre, nada mais se desenha
function anda(q) {
  if (correndo) return requestAnimationFrame(anda); const fora = document.body.classList.contains('fora');
  for (const v of vivos.values()) if (v.a && !(fora && v.u) && q - v.u >= v.ms) { v.u = q; tenta(() => v.pinta(v.c, agora())); }
  if (!posando) for (const [el, p] of paradas) { if (!p.a) continue; const k = p.chave(); if (k === p.feita) continue; p.feita = k; tenta(() => p.pinta(el)); break; }
  requestAnimationFrame(anda);
}
const guardados = {}, guardado = (nome, chave, faz) => { if (guardados[nome]?.[0] !== chave) guardados[nome] = [chave, faz()]; return guardados[nome][1]; };

function escolhe(id, love = estilo.love) { estilo.efeito = id; estilo.love = love; if (id === 'xoxo' ) inicio = performance.now(); $$('[data-ver]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ver === id && (b.dataset.love ?? love) === love)); $('#troca').lastChild.textContent = `efeito: ${EFEITOS[id].nome}`; rodape(); papel(); }

// ---------- câmera ----------
async function liga() {
  if (!navigator.mediaDevices?.getUserMedia) return recado('Este navegador não abre a câmera aqui. No Safari ou no Chrome ela abre.', 1);
  desliga(); recado('Toque em permitir no aviso do navegador.', 1);
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: traseira ? 'environment' : 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }), v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = s; await v.play(); camera = v; ligada = true; $('#ligar').hidden = true; recado('Nada sai do seu aparelho.');
    setTimeout(() => { if (camera === v && !fotos.length) { rosto = clica(); nRosto++; } }, 900);
  } catch (e) { desliga(); recado(e.name === 'NotFoundError' ? 'Não achei uma câmera neste aparelho. Você pode usar fotos suas.' : 'A câmera não foi liberada. Libere nas configurações do navegador, ou use fotos suas.', 1); }
}
function desliga() { camera?.srcObject.getTracks().forEach(t => t.stop()); camera = null; $('#ligar').hidden = false; }
$('#ligar').onclick = liga;
$('#virar').onclick = () => { if (posando) return; traseira = !traseira; liga(); };
addEventListener('pagehide', desliga);

/** Guarda a foto sem efeito, com o instante: a tirinha refaz a mesma composição em alta. */
function clica() { const t = agora(), f = daVez(t), copia = (img, w, h) => { const [el, c] = tela(w, h), W = img.videoWidth || img.naturalWidth || img.width, H = img.videoHeight || img.naturalHeight || img.height, [x, y, a, b] = f.corte ?? [0, 0, 1, 1], k = Math.min(W * a / w, H * b / h); c.drawImage(img, W * x + (W * a - w * k) / 2, H * y + (H * b - h * k) * 0.4, w * k, h * k, 0, 0, w, h); return el; }; return { img: copia(f.img, 800, 1000), t: Math.max(3, t) }; }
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
  const l = [...e.target.files].slice(0, LIMITE - todas.length); e.target.value = ''; if (!l.length) return todas.length < LIMITE || recado(CHEIO); posando = true; recado('Abrindo as fotos...', 1);
  const boas = []; for (const a of l) { const url = URL.createObjectURL(a); try { const i = await imagem(url), k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), [img, c] = tela(i.naturalWidth * k, i.naturalHeight * k); c.drawImage(i, 0, 0, img.width, img.height); boas.push({ img, t: 7 + (todas.length + boas.length) * 5.3 }); } catch { /* arquivo que não é foto */ } finally { URL.revokeObjectURL(url); } }
  posando = false; if (!boas.length) return recado('Essas fotos não abriram. Tente em JPG ou PNG.');
  boas.forEach(guarda); desliga(); ligada = false; recado('', 1); mostra(); ir('escolha');
};
// ---------- escolher as quatro ----------
const CHEIO = `Já são ${LIMITE} fotos. Toque em escolher.`;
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
  $('#ver').hidden = false; rosto = fotos[0]; nFotos++; nRosto++; papel();
}
$('#ver').onclick = () => ir('escolha');

// ---------- telas: uma etapa por vez, e o voltar do celular também funciona ----------
const TELAS = { camera: ['Cabine de fotos'], escolha: ['Escolhe as quatro', 'escolher o efeito', 'efeitos'], efeitos: ['Escolhe o efeito', 'escolher a tirinha', 'tirinhas'], tirinhas: ['Escolhe a tirinha', 'ver como ficou', 'resultado'], resultado: ['Sua tirinha', 'personalizar para o Stories', 'historia'], historia: ['Stories', 'salvar para o Stories'] }, ordem = Object.keys(TELAS);
let aqui = 'camera';
/** O Love já nasce pronto para o Stories: dos efeitos ele vai direto para lá, e a tirinha vira opção. */
function rodape() {
  const love = aqui === 'efeitos' && estilo.efeito === 'love', [, rotulo, depois] = TELAS[aqui]; $('#rodape').hidden = !rotulo || !fotos.length; $('#outra').hidden = !love;
  $('#segue').lastChild.textContent = love ? 'ver no Stories' : rotulo; return love ? 'historia' : depois;
}
function passa(id) {
  if (!fotos.length && id !== 'efeitos') id = 'camera'; const lado = ordem.indexOf(id) < ordem.indexOf(aqui) ? -28 : 28, [titulo] = TELAS[id]; if (id === aqui) return; aqui = id;
  $$('main>section').forEach(s => { s.hidden = s.id !== id; }); $('h1').textContent = titulo; $('#sair').hidden = id !== 'camera'; $('#volta').hidden = id === 'camera'; $('.olha').style.visibility = id === 'camera' ? '' : 'hidden';
  rodape();
  if (ordem.indexOf(id) >= 3) desliga(); else if (id === 'camera' && ligada && !camera) liga(); // longe da câmera, ela apaga
  scrollTo({ top: 0, behavior: 'instant' }); $('h1').focus({ preventScroll: true }); if (!calmo) $(`#${id}`).animate({ opacity: [0, 1], transform: [`translateX(${lado}px)`, 'none'] }, { duration: 240, easing: 'ease-out' });
  $('.vias').classList.toggle('sai', id === 'resultado');
  requestAnimationFrame(() => $$(`#${id} canvas`).forEach(c => { const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0000'; g.fillRect(0, 0, 1, 1); g.restore(); })); // o Safari esquece o desenho de quem ficou escondido; um pontinho transparente o traz de volta
}
const ir = id => { history.pushState({ tela: id }, ''); passa(id); };
history.replaceState({ tela: 'camera' }, ''); addEventListener('popstate', e => passa(e.state?.tela ?? 'camera'));
$('#volta').onclick = () => history.back(); $('#outra').onclick = () => ir('tirinhas');
$('#segue').onclick = () => { const id = rodape(); if (id === 'resultado' && estilo.arruma === 'soltas') muda('arruma', 'uma'); id ? ir(id) : salvaStories(); }; // a tirinha escolhida aparece no Stories
$('#troca').onclick = () => { if (posando) return; if (camera && !fotos.length) { rosto = clica(); nRosto++; } ir('efeitos'); };

// ---------- papel: tudo que usa as quatro fotos ----------
const chaves = COLECOES.flatMap(c => c.modelos.map((m, i) => [m, i ? `${c.nome}: ${MODELOS[m].nome}` : c.nome]));
const pede = o => ({ fotos, efeito: estilo.efeito, ...o }), copia = (alvo, de) => { alvo.width = de.width; alvo.height = de.height; alvo.getContext('2d').drawImage(de, 0, 0); };
const kFotos = () => `${nFotos} ${estilo.efeito}`, kTira = () => `${kFotos()} ${estilo.modelo} ${estilo.cor}`, kHistoria = () => `${kTira()} ${estilo.fundo} ${estilo.arruma} ${estilo.enfeite} ${estilo.efeito === 'xoxo' || estilo.acabamento}`;
const tirinha = (acabamento = estilo.acabamento) => guardado(`tira ${acabamento}`, kTira(), () => montar(pede({ modelo: estilo.modelo, cor: estilo.cor, acabamento })));
const historia = () => guardado('historia', kHistoria(), () => ({ ...montarStory({ fotos, efeito: estilo.efeito, tira: tirinha(estilo.efeito === 'xoxo' ? 'fosco' : undefined), papel: estilo.fundo, arruma: estilo.arruma, enfeite: estilo.enfeite }), sobre: montar(pede({ modelo: estilo.modelo, cor: estilo.cor, so: 'sobre' })) })); // o batom em movimento cobriria o acabamento
function stories() {
  for (const [k, l] of [['fundo', '#fundos'], ['arruma', '#arruma'], ['enfeite', '#enfeites']]) $$(`${l} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo[k]));
  $('#modelo').hidden = estilo.arruma === 'soltas'; $('#guarda').hidden = true; diz('');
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
const salvaStories = () => salva(historia().base, 'connect-stories.jpg', $('#guarda'), diz);
$('#baixar').onclick = () => salva(tirinha(), 'connect-tirinha.jpg', $('#guardaTira'), dizTira);
/** Marca as escolhas. Quem redesenha é a volta de anda(), quando a imagem aparece na tela. */
function papel() {
  if (!fotos.length) return; const m = MODELOS[estilo.modelo];
  for (const el of $$('.cores')) el.replaceChildren(...Object.entries(m.cores).map(([n, [p, t]], i) => { const d = document.createElement('i'); d.style.background = estilo.modelo === 'semborda' && ['#fff', '#fcfbf9', '#fdfcfb'].includes(p) ? t : p; const b = novo('button', { type: 'button', onclick: () => { estilo.cor = i; papel(); } }, d, n.toLowerCase()); b.setAttribute('aria-pressed', i === estilo.cor); return b; }));
  $$('#varal button,#modelos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo.modelo)); $$('#papeis button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === estilo.acabamento));
  $('#guardaTira').hidden = true; dizTira(''); stories();
}
/** Stories em movimento: o papel e as fotos ficam parados, só o batom se escreve de novo. */
function anima(c, t) {
  if (!fotos.length || estilo.efeito !== 'xoxo') return; const { base, topo, sobre, onde } = historia(), m = MODELOS[estilo.modelo]; if (!onde.length) return; t = calmo ? 4.9 : t % 5; const k = 0.5 * onde[0][2] / TW; c.drawImage(base, 0, 0, 540, 960);
  const quadros = m.fotos.map((f, i) => { const s = f.onda ? 40 : 0; return foto(fotos[i], (f.w + s) * k * 1.6, (f.h + s) * k * 1.6, estilo.efeito, { pe: f.livre, foco: f.foco, t }); });
  for (const [x, y, w, a] of onde) { c.save(); c.scale(0.5, 0.5); c.translate(x, y); c.rotate(a); c.scale(w / TW, w / TW); c.translate(-TW / 2, 0); m.fotos.forEach((f, i) => janela(c, f, () => quadros[i])); c.drawImage(sobre, 0, 0, TW, TH); c.restore(); }
  c.drawImage(topo, 0, 0, 540, 960);
}

// ---------- entrada ----------
const larga = matchMedia('(min-aspect-ratio:1/1)'), VITRINE = [['classica', 'original'], ['faixa', 'pb'], ['pelicula', 'filme'], ['minimalista', 'vintage'], ['semborda', 'contraste']];
let abre = 1, puxada = 0, pinta;
/** Leva a cortina até o ponto pedido, partindo de onde ela estiver: tocar no meio do balanço não dá salto. */
const puxa = (ate, ms) => new Promise(ok => { const meu = ++puxada, de = abre; let t0; const f = q => { if (meu !== puxada) return ok(); t0 ??= q; const t = Math.min(1, (q - t0) / ms); abre = de + (ate - de) * t * t * t * (t * (6 * t - 15) + 10); pinta(abre); t < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
async function fachada() {
  const c = cabine(larga.matches), el = $('#fachada'), casa = $('#casa'), b = $('#entrar'); el.innerHTML = c.svg; const q = c.cortina, pano = novo('canvas', { className: 'pano' });
  casa.style.setProperty('--prop', c.W / c.H); casa.style.transformOrigin = `${c.botao.x}% 46%`; b.style.left = `${c.botao.x}%`; b.style.top = `${c.botao.y}%`;
  Object.assign(pano.style, { left: `${q.x / c.W * 100}%`, top: `${q.y / c.H * 100}%`, width: `${q.w / c.W * 100}%` }); pano.width = q.w * 1.6; pano.height = q.h * 1.6; el.append(pano); pinta = panos(q, pano); pinta(abre); b.hidden = false;
  const meu = el.firstChild; await fontes; if (el.firstChild !== meu) return;
  c.fitas.forEach((p, i) => { const x = montar({ fotos: BONECOS, modelo: VITRINE[i][0], efeito: VITRINE[i][1], escala: 0.5 }); Object.assign(x.style, { left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, transform: `rotate(${p.g}deg)` }); el.append(x); });
}
larga.addEventListener('change', fachada); fachada().then(async () => { if (calmo) return; await espera(900); if (!puxada) { await puxa(0.9, 600); if (puxada === 1) puxa(1, 700); } }); // balança uma vez, para convidar
$('#entrar').onclick = async () => {
  const casa = $('#casa'); if (casa.classList.contains('aberta')) return;
  casa.classList.add('aberta'); correndo = true; await puxa(0.2, calmo ? 1 : 1000); scrollTo(0, 0);
  if (!calmo) { $('#entrada').classList.add('entrando'); await espera(660); } $('#entrada').hidden = true; document.body.classList.remove('fora'); $$('header,main').forEach(e => { e.inert = false; }); correndo = false; $('h1').focus({ preventScroll: true });
  liga();
};
$('#sair').onclick = () => { if (!todas.length || confirm('Ao sair, as fotos são apagadas. Sair da cabine?')) location.reload(); };

// ---------- monta a página ----------
/** Miniatura do efeito com o rosto da vez: o bonequinho, a câmera ou a primeira foto. */
const mini = el => parada(el, () => nRosto, () => compor(el.getContext('2d'), rosto, el.width, el.height, el.dataset.id, 4));
const miolo = (id, w, h) => { const [el] = tela(w, h); el.setAttribute('aria-hidden', 'true'); el.dataset.id = id; return el; };
(async () => {
  await Promise.all([fontes, pecas]);
  for (const id of Object.keys(EFEITOS)) if (!EFEITOS[id].vivo) { const g = miolo(id, 260, 325), b = novo('button', { type: 'button' }, g, EFEITOS[id].nome); b.dataset.ver = id; mini(g); $('#grade').append(b); }
  for (const [onde, escala] of [['#varal', 0.5], ['#modelos', 0.2]]) for (const [m, nome] of chaves) { const b = novo('button', { type: 'button', onclick: () => { estilo.modelo = m; estilo.cor = 0; papel(); } }, miolo(m, 300, 1200), nome); b.dataset.id = m; $(onde).append(b); parada(b.firstChild, () => `${kFotos()} ${m === estilo.modelo ? estilo.cor : 0}`, el => copia(el, montar(pede({ modelo: m, cor: m === estilo.modelo ? estilo.cor : 0, escala })))); }
  for (const [a, n] of Object.entries(ACABAMENTOS)) { const b = novo('button', { type: 'button', onclick: () => { estilo.acabamento = a; papel(); } }, n.toLowerCase()); b.dataset.id = a; $('#papeis').append(b); }
  $$('.via').forEach(el => parada(el, () => `${kTira()} ${estilo.acabamento}`, () => copia(el, tirinha()))); parada($('#stories'), kHistoria, el => el.getContext('2d').drawImage(historia().base, 0, 0, 540, 960));
  $$('[data-mural]').forEach(el => parada(el, () => nRosto, () => { const f = fotos.length ? fotos : rosto === BONECOS[0] ? BONECOS : [rosto, rosto, rosto, rosto]; mural(el.getContext('2d'), f, el.width, el.height, el.dataset.mural, 6, el.dataset.mural === 'renda' && montar({ fotos: f, efeito: 'love', modelo: 'classica', escala: 0.5 })); }));
  for (const [id, n] of Object.entries(FUNDOS)) { const el = miolo(id, 128, 160); fundo(el.getContext('2d'), id, 128, 160); $('#fundos').append(Object.assign(novo('button', { type: 'button', onclick: () => muda('fundo', id) }, el, n))); $('#fundos').lastChild.dataset.id = id; }
  for (const [k, l, o] of [['arruma', '#arruma', ARRUMA], ['enfeite', '#enfeites', ENFEITES]]) for (const [id, n] of Object.entries(o)) { const b = novo('button', { type: 'button', onclick: () => muda(k, id) }, n); b.dataset.id = id; $(l).append(b); }
  const DOLOVE = { carta: ['carta', 'soltas', 'nada'], veludo: ['veludo', 'soltas', 'estrelas'], renda: ['jeans', 'uma', 'renda'] };
  $$('[data-ver]').forEach(b => { b.onclick = () => { if (b.dataset.love) [estilo.fundo, estilo.arruma, estilo.enfeite] = DOLOVE[b.dataset.love]; else if (estilo.efeito === 'love') [estilo.fundo, estilo.arruma, estilo.enfeite] = ['cetim', 'duas', 'estrelas']; escolhe(b.dataset.ver, b.dataset.love); if (!fotos.length) history.back(); }; }); // antes das fotos, escolher já volta para o espelho
  viva($('#batom'), 60, (c, t) => compor(c, rosto, 480, 600, 'xoxo', calmo ? 4.9 : t % 5));
  viva($('#espelho'), 30, (c, t) => { const f = daVez(t); if (estilo.efeito === 'love') mural(c, [f], 600, 750, estilo.love === 'renda' ? 'jeans' : estilo.love, t); else compor(c, f, 600, 750, estilo.efeito, t); }); viva($('#stories'), 80, anima);
  escolhe('love'); requestAnimationFrame(anda); document.body.dataset.pronta = 1;
})().catch(e => { console.error(e); recado('A cabine não abriu neste navegador. Tente no Safari ou no Chrome atualizado.'); });
