# Enxoval de Eventos

Controle do enxoval de mesas (lycras, capas e toalhas) enviado à governança/lavanderia externa.
Funciona no celular e no computador.

Dois modos:
- **Modo nuvem (Supabase):** celular e computador mostram os mesmos dados, sincronizados em segundos.
- **Modo local:** se o Supabase não estiver configurado, os dados ficam só no navegador (`localStorage`).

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

## Ativar a sincronização (Supabase, gratuito)

Os nomes dos menus do Supabase podem variar um pouco, mas o caminho é este:

1. Em https://supabase.com, crie um projeto (**New project**). Região sugerida: *South America (São Paulo)*.
2. Abra **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Users → Add user → Create new user**, informe seu e-mail e uma senha e
   marque **Auto Confirm User**. Esse é o login que você vai usar no celular e no computador.
4. (Recomendado) Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**,
   para ninguém mais criar conta no seu projeto.
5. Em **Project Settings → API Keys** (ou **Data API**), copie a **Project URL** e a chave
   **publishable** (ou **anon public**) e cole em `src/supabase-config.ts`.
6. Gere o site (`npm run build`) e publique a pasta `dist/` (veja abaixo).
7. Abra o endereço no celular e no computador e entre com o e-mail e a senha do passo 3.

O primeiro aparelho que entrar envia os dados dele para a nuvem. Se outro aparelho já tiver registros
diferentes, o app pergunta qual versão usar.

**Plano gratuito:** o projeto é pausado se ficar 7 dias seguidos sem nenhum acesso, de qualquer aparelho.
Os dados não se perdem: no painel do Supabase, clique em **Restore project**. Enquanto isso, o app mostra
os últimos dados salvos no aparelho.

**Sem internet:** o app mostra os últimos dados, mas não deixa registrar (para os aparelhos não ficarem diferentes).

## Publicar de graça

A forma mais simples é o Netlify Drop: entre em https://app.netlify.com/drop e arraste a pasta `dist/`.
Ele gera um endereço `https://….netlify.app`, que você abre no celular e no computador.
No celular, use “Adicionar à tela inicial” para abrir como aplicativo.

## Estrutura

- `src/dados.ts`: tipos, carga inicial dos 9 itens, regras (envio, retorno parcial, ajuste, desfazer) e backup.
- `src/store.tsx`: estado em React, cache no localStorage e sincronização.
- `src/nuvem.ts`: leitura e gravação no Supabase (com controle de versão, para nenhum registro se perder
  quando os dois aparelhos gravam ao mesmo tempo).
- `src/supabase-config.ts`: onde ficam a URL e a chave do projeto.
- `supabase/schema.sql`: tabela e regras de segurança.
- `src/telas/`: Painel, Enviar, Receber, Histórico, Acervo (estoque e backup).

## Dados e backup

No modo local, cada navegador guarda seus próprios dados. Em qualquer modo, use **Acervo → Exportar Backup** para salvar um arquivo `.json`
e **Importar Backup** para restaurá-lo (ou levá-lo para outro aparelho). A importação substitui os dados do aparelho.
