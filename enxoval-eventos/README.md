# Enxoval de Eventos

Controle do enxoval de mesas (lycras, capas e toalhas) enviado à governança/lavanderia externa.
Funciona no celular e no computador. Os dados ficam no `localStorage` do navegador.

## Rodar localmente

Precisa do Node.js 20.19 ou mais novo.

```bash
cd enxoval-eventos
npm install
npm run dev
```

Abra o endereço mostrado (ex.: http://localhost:5173). O comando também mostra um endereço de rede
(ex.: http://192.168.0.10:5173), que abre o app no celular se ele estiver no mesmo Wi-Fi.

## Gerar os arquivos para hospedagem

```bash
npm run build
```

O site estático fica na pasta `dist/`. Ela funciona em qualquer hospedagem estática (Netlify, Vercel,
GitHub Pages, Cloudflare Pages), na raiz ou numa subpasta. Para testar a versão final: `npm run preview`.

## Estrutura

- `src/dados.ts`: tipos, carga inicial dos 9 itens, regras (envio, retorno parcial, ajuste, desfazer) e backup.
- `src/store.tsx`: estado em React + gravação automática no localStorage.
- `src/telas/`: Painel, Enviar, Receber, Histórico, Acervo (estoque e backup).

## Dados e backup

Cada navegador guarda seus próprios dados. Use **Acervo → Exportar Backup** para salvar um arquivo `.json`
e **Importar Backup** para restaurá-lo (ou levá-lo para outro aparelho). A importação substitui os dados do aparelho.
