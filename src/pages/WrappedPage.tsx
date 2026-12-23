import { useMemo } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getCapsule, getMembers, listItems } from '@/lib/api'
import { capsulePhase } from '@/lib/format'
import { buildWrapped } from '@/lib/wrapped'
import WrappedPlayer from '@/components/wrapped/WrappedPlayer'
import LoadingHourglass from '@/components/visual/LoadingHourglass'

export default function WrappedPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()

  const capsuleQ = useQuery({ queryKey: ['capsule', id], queryFn: () => getCapsule(id), enabled: Boolean(id) })
  const membersQ = useQuery({ queryKey: ['members', id], queryFn: () => getMembers(id), enabled: Boolean(id) })
  const itemsQ = useQuery({ queryKey: ['items', id], queryFn: () => listItems(id), enabled: Boolean(id) })

  const data = useMemo(() => {
    if (!capsuleQ.data || !membersQ.data || !itemsQ.data) return null
    return buildWrapped(capsuleQ.data, membersQ.data, itemsQ.data)
  }, [capsuleQ.data, membersQ.data, itemsQ.data])

  if (capsuleQ.isLoading || membersQ.isLoading || itemsQ.isLoading) {
    return <LoadingHourglass label="Reunindo as memórias…" />
  }
  if (!capsuleQ.data || capsulePhase(capsuleQ.data) !== 'unlocked' || !data) {
    return <Navigate to={`/tomo/${id}`} replace />
  }

  return <WrappedPlayer data={data} onExit={() => navigate(`/tomo/${id}`)} />
}
