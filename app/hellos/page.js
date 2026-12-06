'use client'

import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import { upgradeHref } from '../../lib/membership'
import { useMembership } from '../hooks/useMembership'
import Nav from '../components/Nav'
import Footer from '../components/Footer'

// Hellos: free first contact for every member (Edde, 2026-12-06).
//
// A hello is a short message between two members. It is not Collab Terms.
// Saying hello, talking and getting to know someone cost nothing; proposing
// Collab Terms (a formal collaboration) stays a paid action, enforced by the
// database on collab_terms. The limits on hellos live in the database too
// (hellos_enforce_limits): 10 new conversations a day, 100 hellos a day.

const MAX_LEN = 600

const LIMIT_MESSAGES = {
  hello_new_conversation_limit: 'You have started 10 new conversations today. Replies to people you are already talking to still go through, and new hellos open up again tomorrow.',
  hello_daily_limit: 'That is 100 hellos today. Take a breath and pick it up tomorrow.',
}

function timeAgo(dateStr) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 1)   return 'Just now'
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7)   return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function fullName(p) {
  return [p?.firstname, p?.lastname].filter(Boolean).join(' ') || 'Member'
}

function initials(p) {
  return ((p?.firstname || '')[0] || '') + ((p?.lastname || '')[0] || '')
}

function Avatar({ p, size = 40 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0, overflow: 'hidden',
      background: 'rgba(201,168,76,0.15)', color: 'var(--gold-deep)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--serif)',
      fontSize: size > 44 ? '1.1rem' : '0.85rem', fontWeight: 600,
    }}>
      {p?.avatar_url
        ? <img src={p.avatar_url} alt={fullName(p)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : initials(p).toUpperCase()}
    </div>
  )
}

const eyebrow = { fontFamily:'var(--sans)', fontSize:'0.65rem', letterSpacing:'0.2em', textTransform:'uppercase', color:'var(--gold)', marginBottom:'0.4rem' }
const smallBtn = { fontFamily:'var(--sans)', fontSize:'0.66rem', letterSpacing:'0.06em', textTransform:'uppercase', color:'var(--muted)', background:'none', border:'0.5px solid rgba(26,24,20,0.15)', borderRadius:'3px', padding:'0.45rem 0.9rem', cursor:'pointer', textDecoration:'none', whiteSpace:'nowrap' }
const goldBtn = { ...smallBtn, color:'var(--ink)', background:'var(--gold-fill)', border:'0.5px solid var(--gold-fill)' }

function HellosInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const withId = searchParams.get('with')
  const { canInitiate } = useMembership()

  const [me, setMe]               = useState(null)
  const [loading, setLoading]     = useState(true)
  const [convos, setConvos]       = useState([])
  const [other, setOther]         = useState(null)
  const [thread, setThread]       = useState([])
  const [draft, setDraft]         = useState('')
  const [sending, setSending]     = useState(false)
  const [error, setError]         = useState('')
  const bottomRef = useRef(null)

  // Who am I. Everything below waits on this.
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setMe(user)
    })
  }, [])

  const loadConvos = useCallback(async (uid) => {
    const { data: rows } = await supabase
      .from('hellos')
      .select('id, sender_id, recipient_id, body, created_at, read_at')
      .or(`sender_id.eq.${uid},recipient_id.eq.${uid}`)
      .order('created_at', { ascending: false })
      .limit(500)
    const byOther = new Map()
    for (const h of rows || []) {
      const oid = h.sender_id === uid ? h.recipient_id : h.sender_id
      if (!byOther.has(oid)) byOther.set(oid, { otherId: oid, last: h, unread: 0 })
      if (h.recipient_id === uid && !h.read_at) byOther.get(oid).unread += 1
    }
    const ids = [...byOther.keys()]
    let people = []
    if (ids.length) {
      const { data } = await supabase
        .from('profiles')
        .select('id, firstname, lastname, avatar_url, headline, deleted_at')
        .in('id', ids)
      people = data || []
    }
    const pmap = new Map(people.map(p => [p.id, p]))
    setConvos(ids.map(id => ({ ...byOther.get(id), person: pmap.get(id) })).filter(c => c.person))
  }, [])

  const loadThread = useCallback(async (uid, oid, { markRead = true } = {}) => {
    const { data: rows } = await supabase
      .from('hellos')
      .select('id, sender_id, recipient_id, body, created_at, read_at')
      .or(`and(sender_id.eq.${uid},recipient_id.eq.${oid}),and(sender_id.eq.${oid},recipient_id.eq.${uid})`)
      .order('created_at', { ascending: true })
      .limit(500)
    setThread(rows || [])
    if (!markRead) return
    const unread = (rows || []).filter(h => h.recipient_id === uid && !h.read_at).map(h => h.id)
    if (unread.length) {
      const now = new Date().toISOString()
      await supabase.from('hellos').update({ read_at: now }).in('id', unread)
      await supabase.from('notifications')
        .update({ read: true, read_at: now })
        .eq('user_id', uid).eq('type', 'hello').eq('read', false)
        .eq('link', `/hellos?with=${oid}`)
    }
  }, [])

  // Load the list, or the one conversation the URL names.
  useEffect(() => {
    if (!me) return
    let cancelled = false
    async function run() {
      setLoading(true); setError('')
      if (withId) {
        if (withId === me.id) { router.replace('/hellos'); return }
        const { data: p } = await supabase
          .from('profiles')
          .select('id, firstname, lastname, avatar_url, headline, disciplines, deleted_at')
          .eq('id', withId)
          .maybeSingle()
        if (cancelled) return
        setOther(p || null)
        await loadThread(me.id, withId)
      } else {
        setOther(null); setThread([])
        await loadConvos(me.id)
      }
      if (!cancelled) setLoading(false)
    }
    run()
    return () => { cancelled = true }
  }, [me, withId])

  // Keep an open conversation fresh while the tab is visible.
  useEffect(() => {
    if (!me || !withId) return
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') loadThread(me.id, withId)
    }, 15000)
    return () => clearInterval(t)
  }, [me, withId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' })
  }, [thread.length])

  async function send(e) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || sending || !me || !withId) return
    setSending(true); setError('')
    const { data, error: err } = await supabase
      .from('hellos')
      .insert({ sender_id: me.id, recipient_id: withId, body })
      .select('id')
      .single()
    setSending(false)
    if (err) {
      const key = Object.keys(LIMIT_MESSAGES).find(k => (err.message || '').includes(k))
      setError(key ? LIMIT_MESSAGES[key] : 'That did not send. Try again in a moment.')
      return
    }
    setDraft('')
    await loadThread(me.id, withId, { markRead: false })
    // The email is a courtesy: the Message Center notice is already written by
    // the database, so a mail failure must never look like a send failure.
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) return
      fetch('/api/send-hello-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ helloId: data.id }),
      }).catch(() => {})
    })
  }

  function proposeTerms() {
    if (!canInitiate) { router.push(upgradeHref('reach')); return }
    router.push(`/terms?with=${withId}`)
  }

  const gone = other && other.deleted_at

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav />

      <div style={{ maxWidth:'680px', margin:'0 auto', padding:'2.5rem 1.5rem', width:'100%', flex:1 }}>
        {!withId && (
          <div style={{ marginBottom:'2rem' }}>
            <div style={eyebrow}>Collective Loft</div>
            <div style={{ fontFamily:'var(--serif)', fontSize:'2rem', fontWeight:700, color:'var(--cream)', marginBottom:'0.3rem' }}>Hellos</div>
            <div style={{ fontFamily:'var(--sans)', fontSize:'0.74rem', color:'var(--muted)', lineHeight:1.65 }}>
              Saying hello is free for every member. Get to know someone first, then make something together.
            </div>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign:'center', padding:'3rem', color:'var(--muted)', fontFamily:'var(--sans)', fontSize:'0.78rem' }}>✦ Loading…</div>
        ) : !withId ? (
          convos.length === 0 ? (
            <div style={{ textAlign:'center', padding:'4rem 2rem', background:'var(--bg1)', border:'0.5px solid rgba(26,24,20,0.06)', borderRadius:'6px' }}>
              <div style={{ fontFamily:'var(--sans)', fontSize:'1.1rem', color:'var(--cream)', marginBottom:'0.4rem', fontWeight: 500}}>No hellos yet.</div>
              <div style={{ fontFamily:'var(--sans)', fontSize:'0.72rem', color:'var(--muted)', lineHeight:1.65, marginBottom:'1.25rem' }}>
                Find someone whose work you like and say hello. It costs nothing.
              </div>
              <Link href="/discover" style={goldBtn}>Go to Discover</Link>
            </div>
          ) : (
            convos.map(c => (
              <Link key={c.otherId} href={`/hellos?with=${c.otherId}`} style={{ textDecoration:'none' }}>
                <div style={{
                  display:'flex', alignItems:'center', gap:'1rem', padding:'1rem 1.25rem',
                  background: c.unread ? 'var(--bg1)' : 'transparent',
                  border:'0.5px solid rgba(26,24,20,0.08)', borderRadius:'4px', marginBottom:'0.65rem',
                }}>
                  <Avatar p={c.person} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                      <span style={{ fontFamily:'var(--sans)', fontSize:'0.8rem', fontWeight:600, color:'var(--cream)' }}>{fullName(c.person)}</span>
                      {c.unread > 0 && (
                        <span style={{ fontFamily:'var(--sans)', fontSize:'0.65rem', fontWeight:700, color:'var(--gold-deep)', background:'rgba(201,168,76,0.15)', padding:'1px 6px', borderRadius:'2px' }}>{c.unread} new</span>
                      )}
                    </div>
                    <div style={{ fontFamily:'var(--sans)', fontSize:'0.72rem', color:'var(--muted)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                      {c.last.sender_id === me?.id ? 'You: ' : ''}{c.last.body}
                    </div>
                  </div>
                  <span style={{ fontFamily:'var(--sans)', fontSize:'0.65rem', color:'var(--muted)', flexShrink:0 }}>{timeAgo(c.last.created_at)}</span>
                </div>
              </Link>
            ))
          )
        ) : !other ? (
          <div style={{ textAlign:'center', padding:'3rem', color:'var(--muted)', fontFamily:'var(--sans)', fontSize:'0.78rem' }}>
            That member could not be found. <Link href="/hellos" style={{ color:'var(--gold)' }}>Back to Hellos</Link>
          </div>
        ) : (
          <>
            <Link href="/hellos" style={{ fontFamily:'var(--sans)', fontSize:'0.68rem', color:'var(--muted)', textDecoration:'none' }}>← All hellos</Link>

            <div style={{ display:'flex', alignItems:'center', gap:'1rem', margin:'1rem 0 1.5rem', paddingBottom:'1.25rem', borderBottom:'0.5px solid rgba(26,24,20,0.12)', flexWrap:'wrap' }}>
              <Avatar p={other} size={52} />
              <div style={{ flex:1, minWidth:'180px' }}>
                <div style={{ fontFamily:'var(--serif)', fontSize:'1.4rem', fontWeight:700, color:'var(--cream)' }}>{fullName(other)}</div>
                {other.headline && <div style={{ fontFamily:'var(--sans)', fontSize:'0.72rem', color:'var(--muted)' }}>{other.headline}</div>}
              </div>
              {!gone && (
                <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
                  <Link href={`/profile/${other.id}`} style={smallBtn}>See their work</Link>
                  <button onClick={proposeTerms} style={smallBtn}>Propose Collab Terms</button>
                </div>
              )}
            </div>

            <div style={{ display:'flex', flexDirection:'column', gap:'0.6rem', marginBottom:'1.5rem' }}>
              {thread.length === 0 && (
                <div style={{ fontFamily:'var(--sans)', fontSize:'0.74rem', color:'var(--muted)', lineHeight:1.65, padding:'1rem 0' }}>
                  Say hello to {other.firstname || 'them'}. Tell them what you liked in their work, or what you are making. It is free, and they will get a note in their Message Center and by email.
                </div>
              )}
              {thread.map(h => {
                const mine = h.sender_id === me?.id
                return (
                  <div key={h.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth:'85%' }}>
                    <div style={{
                      fontFamily:'var(--sans)', fontSize:'0.78rem', lineHeight:1.55, color:'var(--cream)',
                      background: mine ? 'rgba(201,168,76,0.12)' : 'var(--bg1)',
                      border:'0.5px solid rgba(26,24,20,0.08)', borderRadius:'6px', padding:'0.7rem 0.9rem',
                      whiteSpace:'pre-wrap', wordBreak:'break-word',
                    }}>{h.body}</div>
                    <div style={{ fontFamily:'var(--sans)', fontSize:'0.65rem', color:'var(--muted)', marginTop:'0.2rem', textAlign: mine ? 'right' : 'left' }}>{timeAgo(h.created_at)}</div>
                  </div>
                )
              })}
              <div ref={bottomRef} />
            </div>

            {gone ? (
              <div style={{ fontFamily:'var(--sans)', fontSize:'0.72rem', color:'var(--muted)' }}>This member has closed their account.</div>
            ) : (
              <form onSubmit={send}>
                <textarea
                  value={draft}
                  onChange={e => setDraft(e.target.value.slice(0, MAX_LEN))}
                  placeholder={thread.length ? 'Write a reply…' : `Say hello to ${other.firstname || 'them'}…`}
                  rows={3}
                  style={{ width:'100%', boxSizing:'border-box', fontFamily:'var(--sans)', fontSize:'0.8rem', lineHeight:1.55, color:'var(--cream)', background:'var(--bg1)', border:'0.5px solid rgba(26,24,20,0.15)', borderRadius:'4px', padding:'0.75rem', resize:'vertical' }}
                />
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:'1rem', marginTop:'0.5rem' }}>
                  <span style={{ fontFamily:'var(--sans)', fontSize:'0.65rem', color:'var(--muted)' }}>{draft.length}/{MAX_LEN}</span>
                  <button type="submit" disabled={!draft.trim() || sending} style={{ ...goldBtn, opacity: (!draft.trim() || sending) ? 0.5 : 1 }}>
                    {sending ? 'Sending…' : thread.length ? 'Send' : 'Say hello'}
                  </button>
                </div>
                {error && <div style={{ fontFamily:'var(--sans)', fontSize:'0.7rem', color:'#A04F60', marginTop:'0.6rem', lineHeight:1.5 }}>{error}</div>}
              </form>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  )
}

export default function HellosPage() {
  return (
    <Suspense fallback={null}>
      <HellosInner />
    </Suspense>
  )
}
