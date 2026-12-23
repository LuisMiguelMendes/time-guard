import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getCapsule } from '@/lib/api'
import { capsulePhase, openedKey } from '@/lib/format'
import CeremonyView from '@/components/ceremony/CeremonyView'
import LoadingHourglass from '@/components/visual/LoadingHourglass'

export default function CeremonyPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data, isLoading } = useQuery({ queryKey: ['capsule', id], queryFn: () => getCapsule(id), enabled: Boolean(id) })

  if (isLoading) return <LoadingHourglass label="Preparando a cerimônia…" />
  if (!data || capsulePhase(data) !== 'unlocked') return <Navigate to={`/tomo/${id}`} replace />

  return (
    <CeremonyView
      title={data.title}
      onBack={() => navigate(`/tomo/${id}`)}
      onDone={() => {
        try {
          localStorage.setItem(openedKey(id), '1')
        } catch {
          /* armazenamento indisponível */
        }
        navigate(`/tomo/${id}/retrospectiva`)
      }}
    />
  )
}
