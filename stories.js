// Stories: a pessoa escolhe o papel de fundo, a arrumação das fotos e o enfeite. 1080 x 1920.
import { PAPEL, TINTA, curva, linha } from './desenho.js';
import { tela } from './efeitos.js';
import { TH, TW, letra, logo } from './tirinhas.js';
import { PECAS, acaso, cobre, mural, renda, solta } from './vivo.js';

export const FUNDOS = { carta: 'Love you', cetim: 'Cetim', veludo: 'Veludo', jeans: 'Jeans', 'azul-papel': 'Papel azul', 'rosa-papel': 'Papel rosa', madeira: 'Madeira', poa: 'Poá', xadrez: 'Xadrez', connect: 'Connect', varal: 'Varal' };
export const ARRUMA = { soltas: 'fotos soltas', uma: 'uma tirinha', duas: 'duas tirinhas' };
export const ENFEITES = { nada: 'sem enfeite', estrelas: 'estrelas', strass: 'pedrinhas', renda: 'renda' };

export function fundo(c, nome, w, h) {
  const k = w / 1080; c.imageSmoothingQuality = 'high';
  if (nome === 'connect') { c.fillStyle = '#e2552a'; c.fillRect(0, 0, w, h); for (let j = 0; j < 15; j++) for (let i = -1; i < 5; i++) logo(c, (i * 268 + (j % 2) * 134 + 24) * k, (j * 142 - 40) * k, 170 * k, j % 2 ? '#f6e9dc' : '#171514'); c.globalCompositeOperation = 'multiply'; cobre(c, PECAS.branco, 0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
  else if (nome === 'varal') { c.fillStyle = PAPEL; c.fillRect(0, 0, w, h); c.save(); c.scale(k, k); c.lineCap = 'round'; c.strokeStyle = TINTA; c.lineWidth = 6; c.stroke(new Path2D(curva([[-20, 300], [250, 334], [540, 344], [830, 334], [1100, 300]]))); c.restore(); letra(c, 'cabine de fotos', w / 2, 236 * k, `${92 * k}px Caneta`, TINTA, 'center'); }
  else cobre(c, PECAS[nome], 0, 0, w, h);
}
const pregador = c => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = TINTA; c.lineWidth = 6; const p = new Path2D(linha([[-17, -52], [17, -52], [17, 44], [-17, 44]], { fecha: true, s: 9 })); c.fillStyle = PAPEL; c.fill(p); c.stroke(p); c.stroke(new Path2D(linha([[-17, -6], [17, -6]], { s: 4 }))); };
/** Cada tirinha: centro do topo, largura e inclinação. */
function lugares(papel, arruma, enfeite) {
  if (arruma === 'soltas') return []; if (papel === 'varal') return arruma === 'uma' ? [[540, 350, 350, 0.012]] : [[320, 350, 350, 0.018], [760, 350, 350, -0.018]];
  if (enfeite === 'renda') return arruma === 'uma' ? [[566, 282, 348, 0.03]] : [[284, 330, 312, 0.012], [796, 330, 312, -0.012]];
  return arruma === 'uma' ? [[568, 240, 362, 0.035]] : [[318, 236, 346, 0.024], [768, 288, 346, -0.02]];
}
const SOLTAS = [[88, 300, 430, 520, -0.04], [560, 356, 430, 520, 0.035], [120, 930, 430, 520, 0.028], [584, 990, 430, 520, -0.045]];
/** Devolve a imagem pronta e, para o movimento, onde estão as tirinhas e o que fica por cima delas. */
export function montarStory({ fotos, efeito, tira, papel, arruma, enfeite }) {
  const [el, c] = tela(1080, 1920), [topo, d] = tela(1080, 1920), onde = lugares(papel, arruma, enfeite), livres = [];
  if (papel === 'carta' && arruma === 'soltas') { mural(c, fotos, 1080, 1920, 'carta', 6, null, efeito); livres.push([100, 330, 880, 1200]); }
  else { fundo(c, papel, 1080, 1920); if (arruma === 'soltas') SOLTAS.forEach(([x, y, w, h, g], i) => { solta(c, i, fotos[i], x, y, w, h, g, 6, '#f3ecdc', 13, true, efeito); livres.push([x, y, w, h + 40]); }); }
  for (const [x, y, w, a] of onde) {
    const h = w * TH / TW, m = enfeite === 'renda' ? w * 0.24 : 0; c.save(); c.translate(x, y); c.rotate(a); if (m) { c.translate(0, h / 2); renda(c, w, h); c.translate(0, -h / 2); }
    c.shadowColor = 'rgb(0 0 0/.45)'; c.shadowBlur = m ? 6 : 26; c.shadowOffsetX = m ? 0 : 5; c.shadowOffsetY = m ? 2 : 13; c.imageSmoothingQuality = 'high'; c.drawImage(tira, -w / 2, 0, w, h); c.restore();
    if (papel === 'varal') { d.save(); d.translate(x, y); d.rotate(a); pregador(d); d.restore(); } livres.push([x - w / 2 - m, y - m, w + 2 * m, h + 2 * m]);
  }
  if (enfeite !== 'nada') { // na beirada das fotos e soltas pelo papel, nunca em cima dos rostos
    const r = acaso(17), nomes = enfeite === 'strass' ? ['strass-rosa', 'strass-azul', 'strass-rubi'] : ['prata', 'ouro'], z0 = enfeite === 'strass' ? 40 : 20; let n = 0;
    for (let i = 0; i < 400 && n < (enfeite === 'renda' ? 26 : 38); i++) { const x = r() * 1080, y = 60 + r() * 1800, z = z0 + r() ** 2 * 44, g = r() * 6.3; if (livres.some(([a, b, w, h]) => x > a - z * 0.1 && x < a + w + z * 0.1 && y > b - z * 0.1 && y < b + h + z * 0.1)) continue; if (papel === 'varal' && y < 360) continue; n++; d.save(); d.translate(x, y); d.rotate(enfeite === 'strass' ? g / 6 - 0.5 : g); d.shadowColor = 'rgb(0 0 0/.5)'; d.shadowBlur = 6; d.shadowOffsetY = 4; d.drawImage(PECAS[nomes[n % nomes.length]], -z / 2, -z / 2, z, z); d.restore(); }
  }
  const [base, b] = tela(1080, 1920); b.drawImage(el, 0, 0); b.drawImage(topo, 0, 0); return { base, topo, onde };
}
