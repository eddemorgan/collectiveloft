import { verifyCaller, sendMail, appUrl } from '../../../lib/mailer'
import { helloEmailHtml } from '../../../lib/emails'

// Emails the recipient of a hello.
// Guard: the caller must be the hello's sender, and the hello must be fresh.
// The recipient comes from the database row, never from the request body.
// Each hello is emailed at most once (emailed_at is claimed before sending).
// Throttle: a conversation produces at most one email every 6 hours per
// direction, so a back-and-forth chat does not flood anyone's inbox. The
// Message Center notice still updates on every hello.
const QUIET_HOURS = 6

export async function POST(request) {
  try {
    const caller = await verifyCaller(request)
    if (!caller) return Response.json({ error: 'Not signed in' }, { status: 401 })
    const { user, supabase } = caller

    const { helloId } = await request.json()
    if (!helloId) return Response.json({ error: 'Missing helloId' }, { status: 400 })

    const { data: hello } = await supabase
      .from('hellos')
      .select('id, sender_id, recipient_id, body, created_at')
      .eq('id', helloId)
      .single()

    if (!hello) return Response.json({ error: 'Not found' }, { status: 404 })
    if (hello.sender_id !== user.id) return Response.json({ error: 'Not your hello' }, { status: 403 })

    const age = Date.now() - new Date(hello.created_at).getTime()
    if (age > 10 * 60 * 1000) return Response.json({ ok: true, skipped: 'too old' })

    const since = new Date(new Date(hello.created_at).getTime() - QUIET_HOURS * 3600 * 1000).toISOString()
    const { count: recent } = await supabase
      .from('hellos')
      .select('id', { count: 'exact', head: true })
      .eq('sender_id', hello.sender_id)
      .eq('recipient_id', hello.recipient_id)
      .gte('created_at', since)
      .lt('created_at', hello.created_at)
    if (recent > 0) return Response.json({ ok: true, skipped: 'emailed recently' })

    // Claim the hello so a repeated call can never send its email twice.
    const { data: claimed } = await supabase
      .from('hellos')
      .update({ emailed_at: new Date().toISOString() })
      .eq('id', hello.id)
      .is('emailed_at', null)
      .select('id')
    if (!claimed || claimed.length === 0) return Response.json({ ok: true, skipped: 'already emailed' })

    const { data: recipient } = await supabase
      .from('profiles').select('email, firstname, deleted_at').eq('id', hello.recipient_id).single()
    const { data: sender } = await supabase
      .from('profiles').select('firstname, lastname, headline').eq('id', hello.sender_id).single()

    if (!recipient?.email || recipient.deleted_at) return Response.json({ ok: true, skipped: 'no recipient email' })

    const senderName = [sender?.firstname, sender?.lastname].filter(Boolean).join(' ') || 'A member'
    const base = appUrl()

    const { error } = await sendMail({
      userId: hello.recipient_id,
      to: recipient.email,
      subject: `${senderName} said hello on Collective Loft`,
      html: helloEmailHtml({
        recipientFirst: recipient.firstname || '',
        senderName,
        senderHeadline: sender?.headline || '',
        message: hello.body,
        threadUrl: `${base}/hellos?with=${hello.sender_id}`,
        appUrl: base,
      }),
    })

    if (error) return Response.json({ error: 'Email failed to send' }, { status: 500 })
    return Response.json({ ok: true })
  } catch (err) {
    console.error('Hello email route error:', err)
    return Response.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
