# Cabine de fotos Connect

Site estático, sem instalação: abra a pasta com qualquer servidor (`python3 -m http.server`). As fotos ficam no aparelho da pessoa; nada é enviado.

- `proposta.js` monta a página; `vivo.js` faz os efeitos; `tirinhas.js`, as tirinhas; `stories.js`, os fundos do Stories.
- `gente/` acha as pessoas na foto, no próprio aparelho, para o batom do XOXO não cair no rosto, com o MediaPipe (licença Apache 2.0).
- `vercel.json` traz as regras de segurança do endereço.
