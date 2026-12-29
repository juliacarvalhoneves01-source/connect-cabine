# Cabine de fotos Connect

Site estático, sem instalação: abra a pasta com qualquer servidor (`python3 -m http.server`). As fotos ficam no aparelho da pessoa; nada é enviado.

- `proposta.js` monta a página; `vivo.js` faz os efeitos; `tirinhas.js`, as tirinhas; `stories.js`, os fundos do Stories.
- `gente/` recorta o fundo no próprio aparelho com o MediaPipe (licença Apache 2.0).
- `cenas/` são as fotos de exemplo, com pessoas reais: confirme a autorização antes de divulgar.
- `vercel.json` traz as regras de segurança do endereço.
