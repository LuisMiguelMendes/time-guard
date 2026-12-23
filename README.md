# Time Guard

Cápsulas do tempo digitais. Amigos selam fotos, vídeos, músicas, áudios e mensagens em um **tomo** com data de abertura. Até lá, o conteúdo fica protegido **no servidor**. No dia, todos abrem juntos e vivem uma retrospectiva interativa estilo Wrapped.

Estética: biblioteca medieval-futurista, ampulheta como símbolo, muito movimento.

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · Supabase
**Animação:** Three.js (React Three Fiber + drei + postprocessing) · GSAP + ScrollTrigger · Lenis · Framer Motion · anime.js · Web Audio (sons procedurais)

---

## 1. Rodando

```bash
npm install
cp .env.example .env.local   # preencha com as chaves do Supabase
npm run dev
```

Sem `.env.local` o app abre mesmo assim: a landing e o **modo demonstração** funcionam sem backend.

- `/demo/abertura` — cerimônia de quebra do selo
- `/demo/wrapped` — retrospectiva com dados fictícios (dá para trocar por fotos, vídeos e músicas suas, veja a seção 9)

## 2. Configurando o Supabase

1. Crie um projeto em supabase.com.
2. No **SQL Editor**, rode `supabase/migrations/0001_init.sql` (tabelas, RLS, funções, bucket privado `memories`), depois `0002_authenticated_table_grants.sql` e `0003_profile_music_delete.sql` (foto de perfil, prévia de música e apagar tomo).
3. **Authentication → Providers:** habilite e-mail e (opcional) Google.
   **Authentication → URL Configuration:** adicione `http://localhost:5173` e a URL de produção.
4. Copie `Project URL` e `anon public key` (Settings → API) para o `.env.local`.

### Apagar tomo com limpeza completa dos arquivos (recomendado)

O forjador apaga o tomo pela estante ou pela página do tomo. Para remover também os arquivos de **todos** os Guardiões no Storage (o navegador não enxerga os arquivos dos outros antes da abertura), publique a função:

```bash
supabase functions deploy delete-capsule
```

Sem ela o app ainda apaga o tomo, mas só remove os arquivos do próprio forjador.

### Notificações de abertura (opcional)

A função `supabase/functions/notify-unlocks` cria notificações (e envia e-mail via Resend, se configurado) quando um tomo se abre.

```bash
supabase functions deploy notify-unlocks --no-verify-jwt
supabase secrets set CRON_SECRET=um-segredo-longo APP_URL=https://seu-dominio.com
# opcional, para e-mails:
supabase secrets set RESEND_API_KEY=... MAIL_FROM="Time Guard <arquivo@seudominio.com>"
```

Depois edite `supabase/cron.sql` (troque `<PROJECT_REF>` e `<CRON_SECRET>`) e rode no SQL Editor para agendar a execução a cada minuto.

## 3. Como o bloqueio funciona

O navegador **nunca** decide o que está liberado.

| Camada | Regra |
|---|---|
| `items` (RLS) | Você só lê as suas memórias; as dos outros só depois de `unlock_at` e se você for membro |
| `storage.objects` (RLS) | Mesma regra para os arquivos. URLs assinadas só saem depois da abertura (ou para o autor) |
| `capsules_guard` (trigger) | `unlock_at` nunca diminui; tomo lacrado não muda de datas |
| `join_capsule` / `seal_capsule` | Entrada por convite e lacre manual só via RPC |
| `capsule_stats` | Dá contagens ao membro sem revelar conteúdo |

Limitação consciente: quem administra o projeto Supabase (service role) tecnicamente enxerga tudo. Criptografia com time-lock (ex.: drand/tlock) seria o próximo passo para eliminar isso.

## 4. Estrutura

```
src/
  scene/          cenas 3D (ampulheta, biblioteca flutuante, efeitos de cinema)
  components/
    visual/       ampulheta SVG, selo de cera, runas, poeira, brasas
    ceremony/     cerimônia de quebra do selo
    wrapped/      player da retrospectiva (7 a 8 cenas; a de música só aparece se houver músicas)
    tome/         compositor de memórias, convite, biblioteca do tomo
    layout/       atmosfera (grão/vinheta/poeira), navbar, cursor
    ui/           botão, contagem regressiva, MediaView
  pages/          Landing, Auth, Profile, Shelf, Forge, Tome, Join, Ceremony, Wrapped, Demo
  lib/            api, tipos, formatação, áudio procedural, mídia, demo
supabase/
  migrations/     esquema + RLS + storage
  functions/      notify-unlocks (Edge Function)
  cron.sql        agendamento
```

## 5. Modo cinematográfico x modo leve

`src/lib/quality.ts` decide sozinho (WebGL, memória, CPU, tela pequena, `prefers-reduced-motion`, economia de dados). O botão **Cinema/Leve** na barra superior força um dos modos.

- **Cinema:** cena 3D com vidro, areia por planos de corte, bloom, grão e paralaxe. A cena fica viva na página inteira da landing e escurece conforme você rola (as seções são translúcidas, então o fundo nunca fica vazio).
- **Leve:** ampulheta SVG + poeira em canvas 2D, sem Three.js carregado. A poeira dourada continua por cima de todas as seções.

Otimizações do modo Cinema: resolução limitada e adaptativa (cai sozinha se o FPS cai), a cena 3D pausa quando a aba fica oculta (e a ampulheta do tomo pausa fora da tela), livros da biblioteca compartilham geometrias/materiais, e renderizador por software (SwiftShader/llvmpipe) cai no modo leve automaticamente.

## 6. Perfil, músicas e tomos

- **Perfil** (`/perfil`): foto e nome. A foto vai para o bucket público `avatars` (recortada em quadrado, 320 px). Menu do avatar na barra superior leva a perfil, estante e sair (também no celular).
- **Música**: ao colar um link (Spotify, YouTube, SoundCloud) aparece a prévia com nome e capa via oEmbed; em MP3 lê título, artista e capa das tags. Fica salvo em `items.meta` (migração 0003).
- **Meus tomos**: a estante tem filtros (Todos / Forjados por mim / Convidado). Só o forjador vê "Apagar".

## 7. Ajustes rápidos

- Cores e fontes: `tailwind.config.ts` e `index.html`
- Limites de upload: `src/lib/media.ts` e o trigger `items_limit` no SQL
- Capas e emblemas: `src/lib/emblems.tsx`
- Cenas da retrospectiva: `src/components/wrapped/WrappedPlayer.tsx`
- Textos da landing: `src/pages/Landing.tsx`

## 8. Próximos passos sugeridos

Reações pós-abertura, cartas para o "eu do futuro", exportação do tomo em PDF, PWA, time-lock criptográfico e transcodificação de vídeo (Mux/Cloudflare Stream) se o volume crescer.

## 9. Modo demonstração com fotos, vídeos e músicas suas

A retrospectiva de `/demo/wrapped` usa dados fictícios, mas você pode mostrar mídia de verdade nela. **Só dois passos:**

**1. Copie os arquivos para `public/demo/`:**

| Pasta | O que colocar |
|---|---|
| `public/demo/fotos/` | fotos (`.jpg`, `.png`, `.webp`) |
| `public/demo/videos/` | vídeos curtos (`.mp4`, de preferência até ~10 MB) |
| `public/demo/audios/` | áudios (`.mp3`, `.m4a`) |
| `public/demo/musicas/` | músicas (`.mp3`) |
| `public/demo/capas/` | capas de álbum |
| `public/demo/avatares/` | fotos de perfil dos Guardiões |

**2. Liste cada arquivo em `src/lib/demoConfig.ts`** (é o único arquivo que você edita; os exemplos estão comentados lá dentro):

```ts
photos: [
  { src: '/demo/fotos/churrasco.jpg', title: 'Churrasco na laje' },
],
videos: [
  { src: '/demo/videos/brinde.mp4', title: 'Brinde na laje' },
],
musics: [
  // arquivo local
  { title: 'Nossa música', artist: 'Banda X', src: '/demo/musicas/nossa.mp3', cover: '/demo/capas/nossa.jpg' },
  // ou link externo
  { title: 'Outra', artist: 'Banda Y', link: 'https://open.spotify.com/track/...', provider: 'Spotify' },
],
avatars: ['/demo/avatares/marina.jpg', '/demo/avatares/davi.jpg', null, null, null],
```

- O caminho sempre começa com `/demo/` (a pasta `public` é a raiz do site).
- Lista vazia `[]` = continua usando as ilustrações geradas. Dá para preencher só uma parte (ex.: só fotos).
- Se você listar menos itens do que a demonstração usa, eles se repetem em ciclo.
- Na retrospectiva: fotos viram polaroids, vídeos tocam mudos em loop na linha do tempo, músicas ganham cartão com capa e uma cena própria (discos girando).
- Salve e recarregue `/demo/wrapped`.
