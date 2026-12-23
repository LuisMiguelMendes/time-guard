import { useQuery } from '@tanstack/react-query'
import { fetchLinkPreview, parseHttpUrl } from '@/lib/music'

/** Prévia (nome + capa) de um link de música, com cache. Não faz nada se o link for inválido. */
export function useLinkPreview(url: string | null | undefined, enabled = true) {
  const valid = Boolean(url && parseHttpUrl(url))
  return useQuery({
    queryKey: ['link-preview', url],
    queryFn: ({ signal }) => fetchLinkPreview(url as string, signal),
    enabled: valid && enabled,
    staleTime: Infinity,
    retry: false,
  })
}
