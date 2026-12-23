/**
 * ============================================================================
 *  MODO DEMONSTRAÇÃO: coloque aqui as suas fotos, vídeos e músicas de exemplo
 * ============================================================================
 *
 *  1. Copie os arquivos para as pastas de `public/demo/`:
 *       public/demo/fotos/      → .jpg, .png, .webp
 *       public/demo/videos/     → .mp4 (curtos, até uns 10 MB, de preferência)
 *       public/demo/audios/     → .mp3, .m4a (áudio de grupo, recado de voz)
 *       public/demo/musicas/    → .mp3 (as músicas do tomo)
 *       public/demo/capas/      → capas de álbum (.jpg, .png)
 *       public/demo/avatares/   → fotos de perfil dos Guardiões
 *
 *  2. Liste cada arquivo abaixo. O caminho começa sempre com `/demo/...`
 *     (a pasta `public` vira a raiz do site).
 *
 *  3. Listas vazias `[]` = o app usa as ilustrações geradas automaticamente.
 *     Você pode preencher só o que quiser (ex.: só fotos).
 *
 *  Depois de salvar, é só recarregar /demo/wrapped.
 */

export interface DemoPhoto {
  src: string
  /** Legenda que aparece na polaroid. */
  title: string
}

export interface DemoVideo {
  src: string
  title: string
}

export interface DemoAudio {
  src: string
  title: string
}

export interface DemoMusic {
  title: string
  artist: string
  /** Capa do álbum (ex.: '/demo/capas/verao.jpg'). Opcional. */
  cover?: string
  /** Arquivo local (ex.: '/demo/musicas/verao.mp3')... */
  src?: string
  /** ...ou link externo (Spotify, YouTube, SoundCloud). Use um dos dois. */
  link?: string
  /** Nome do serviço quando for link: 'Spotify', 'YouTube'... */
  provider?: string
}

export interface DemoMedia {
  photos: DemoPhoto[]
  videos: DemoVideo[]
  audios: DemoAudio[]
  musics: DemoMusic[]
  /** Fotos de perfil dos 5 Guardiões, na ordem. Use null para ficar só com a inicial. */
  avatars: (string | null)[]
}

export const DEMO_MEDIA: DemoMedia = {
  // Exemplo:  { src: '/demo/fotos/churrasco.jpg', title: 'Churrasco na laje' },
  photos: [],

  // Exemplo:  { src: '/demo/videos/brinde.mp4', title: 'Brinde na laje' },
  videos: [],

  // Exemplo:  { src: '/demo/audios/madrugada.mp3', title: 'Áudio do grupo, 3h da manhã' },
  audios: [],

  // Exemplo (arquivo):  { title: 'Nossa música', artist: 'Banda X', src: '/demo/musicas/nossa.mp3', cover: '/demo/capas/nossa.jpg' },
  // Exemplo (link):     { title: 'Nossa música', artist: 'Banda X', link: 'https://open.spotify.com/track/...', provider: 'Spotify', cover: '/demo/capas/nossa.jpg' },
  musics: [],

  // Exemplo:  ['/demo/avatares/marina.jpg', '/demo/avatares/davi.jpg', null, null, null],
  avatars: [],
}
