// Edge Function: avisa os Guardiões quando um tomo se abre.
// Roda a cada minuto via pg_cron (veja supabase/cron.sql).
//
// Secrets necessários:
//   CRON_SECRET     — o mesmo valor usado no cron.sql
//   APP_URL         — ex.: https://timeguard.vercel.app
// Opcionais (e-mail):
//   RESEND_API_KEY  — chave do Resend
//   MAIL_FROM       — ex.: "Time Guard <arquivo@seudominio.com>"
//
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já são injetados pelo Supabase.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET')
  if (secret && req.headers.get('x-cron-secret') !== secret) {
    return new Response('forbidden', { status: 403 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  const appUrl = Deno.env.get('APP_URL') ?? ''
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const mailFrom = Deno.env.get('MAIL_FROM') ?? 'Time Guard <onboarding@resend.dev>'

  const { data: capsules, error } = await supabase
    .from('capsules')
    .select('id, title')
    .lte('unlock_at', new Date().toISOString())
    .is('unlock_notified_at', null)
    .limit(50)

  if (error) return new Response(error.message, { status: 500 })

  let processed = 0

  for (const capsule of capsules ?? []) {
    const { data: members } = await supabase
      .from('capsule_members')
      .select('user_id')
      .eq('capsule_id', capsule.id)

    const rows = (members ?? []).map((m) => ({
      user_id: m.user_id,
      capsule_id: capsule.id,
      kind: 'unlocked',
    }))
    if (rows.length) await supabase.from('notifications').insert(rows)

    if (resendKey) {
      for (const m of members ?? []) {
        const { data } = await supabase.auth.admin.getUserById(m.user_id)
        const email = data?.user?.email
        if (!email) continue

        const link = `${appUrl}/tomo/${capsule.id}`
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: mailFrom,
            to: email,
            subject: `O selo de "${capsule.title}" está pronto para ser quebrado`,
            html: `
              <div style="background:#0b0a0f;padding:40px;font-family:Georgia,serif;color:#eadfc4;text-align:center">
                <p style="letter-spacing:.3em;font-size:11px;color:#d4a24c;text-transform:uppercase">Time Guard · Arquivo do Tempo</p>
                <h1 style="font-weight:400;color:#f2c879">O tempo chegou.</h1>
                <p>O tomo <strong>${escapeHtml(capsule.title)}</strong> acabou de se abrir.<br/>Os Guardiões foram convocados.</p>
                <p style="margin-top:32px">
                  <a href="${link}" style="background:#d4a24c;color:#0b0a0f;padding:14px 28px;text-decoration:none;letter-spacing:.2em;font-size:12px;text-transform:uppercase">Quebrar o selo</a>
                </p>
              </div>`,
          }),
        })
      }
    }

    await supabase
      .from('capsules')
      .update({ unlock_notified_at: new Date().toISOString() })
      .eq('id', capsule.id)

    processed++
  }

  return new Response(JSON.stringify({ processed }), {
    headers: { 'Content-Type': 'application/json' },
  })
})

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
}
