// Separa as pessoas do fundo, no próprio aparelho. Só baixa quando um efeito precisa. Biblioteca MediaPipe (Apache 2.0).
let pronto; const [L, A] = [256, 320];
const carrega = () => pronto ??= (async () => {
  const { ImageSegmenter, FilesetResolver } = await import('./gente/vision_bundle.mjs'), base = new URL('./gente/', import.meta.url).href;
  void FilesetResolver; const abre = delegate => ImageSegmenter.createFromOptions({ wasmLoaderPath: `${base}vision_wasm_internal.js`, wasmBinaryPath: `${base}vision_wasm_internal.wasm` }, { baseOptions: { modelAssetPath: `${base}pessoas.tflite`, delegate }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false });
  return abre('GPU').catch(() => abre('CPU'));
})().catch(e => { pronto = null; throw e; });
const px = document.createElement('canvas');
/** Devolve um canvas em tons de cinza (branco = pessoa) na mesma proporção da imagem. Passe o mesmo alvo para suavizar entre quadros. */
export async function separar(img, alvo) {
  const s = await carrega(), W = img.videoWidth || img.naturalWidth || img.width, H = img.videoHeight || img.naturalHeight || img.height, k = Math.min(1, Math.sqrt(L * A / (W * H)));
  px.width = Math.round(W * k); px.height = Math.round(H * k); px.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, px.width, px.height);
  const r = s.segment(px), m = r.confidenceMasks[0], a = m.getAsFloat32Array(), t = document.createElement('canvas'); t.width = m.width; t.height = m.height;
  const c = t.getContext('2d'), d = c.createImageData(t.width, t.height); for (let i = 0; i < a.length; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = a[i] * 255; d.data[i * 4 + 3] = 255; } c.putImageData(d, 0, 0); r.close();
  if (!alvo || alvo.width !== t.width || alvo.height !== t.height) return t;
  const o = alvo.getContext('2d'); o.globalAlpha = 0.6; o.drawImage(t, 0, 0); o.globalAlpha = 1; return alvo;
}
