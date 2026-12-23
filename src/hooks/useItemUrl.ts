import { useQuery } from '@tanstack/react-query'
import { getSignedUrl } from '@/lib/api'
import type { Item } from '@/lib/types'

/** Resolve a URL de mídia de um item (arquivo privado → URL assinada). */
export function useItemUrl(item: Item): { url: string | null; loading: boolean; error: boolean } {
  const path = item.storage_path
  const q = useQuery({
    queryKey: ['signed-url', path],
    queryFn: () => getSignedUrl(path as string),
    enabled: Boolean(path) && !item.demo_url,
    staleTime: 50 * 60 * 1000,
  })

  if (item.demo_url) return { url: item.demo_url, loading: false, error: false }
  if (!path) return { url: item.external_url, loading: false, error: false }
  return { url: q.data ?? null, loading: q.isLoading, error: q.isError }
}
