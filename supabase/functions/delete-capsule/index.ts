// Edge Function: o forjador apaga o tomo, inclusive os arquivos de TODOS os Guardiões.
//
// Por que existe: o app (navegador) só consegue apagar os próprios arquivos do Storage, e a
// contribuição é cega (o forjador não enxerga as memórias dos outros antes da abertura).
// Esta função usa a service role no servidor, depois de confirmar quem está chamando.
//
// Deploy:  supabase functions deploy delete-capsule
// (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já são injetados pelo Supabase.)
// Sem ela o app ainda apaga o tomo, mas só remove os arquivos do próprio forjador.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BUCKET = 'memories'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })

  // 1) Quem está chamando?
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const { data: auth, error: authErr } = await admin.auth.getUser(token)
  if (authErr || !auth.user) return json({ error: 'Faça login para apagar o tomo.' }, 401)

  // 2) Qual tomo, e é dele?
  let id: unknown
  try {
    id = (await req.json()).id
  } catch {
    return json({ error: 'Pedido inválido.' }, 400)
  }
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Tomo inválido.' }, 400)

  const { data: capsule } = await admin.from('capsules').select('id, owner_id').eq('id', id).maybeSingle()
  if (!capsule) return json({ error: 'Tomo não encontrado.' }, 404)
  if (capsule.owner_id !== auth.user.id) return json({ error: 'Só o forjador pode apagar este tomo.' }, 403)

  // 3) Todos os arquivos do tomo: os registrados em items + qualquer sobra na pasta <tomo>/<autor>/
  const paths = new Set<string>()
  const { data: items } = await admin.from('items').select('storage_path').eq('capsule_id', id).not('storage_path', 'is', null)
  for (const it of items ?? []) if (it.storage_path) paths.add(it.storage_path)

  const { data: authors } = await admin.storage.from(BUCKET).list(id, { limit: 1000 })
  for (const a of authors ?? []) {
    const { data: files } = await admin.storage.from(BUCKET).list(`${id}/${a.name}`, { limit: 1000 })
    for (const f of files ?? []) paths.add(`${id}/${a.name}/${f.name}`)
  }

  const all = [...paths]
  for (let i = 0; i < all.length; i += 100) {
    const { error } = await admin.storage.from(BUCKET).remove(all.slice(i, i + 100))
    if (error) return json({ error: 'Não foi possível remover os arquivos do tomo.' }, 500)
  }

  // 4) O registro (membros, memórias e notificações saem junto por cascata)
  const { error: delErr } = await admin.from('capsules').delete().eq('id', id)
  if (delErr) return json({ error: delErr.message }, 500)

  return json({ ok: true, files: all.length })
})
