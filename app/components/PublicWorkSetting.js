'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { discLabel } from '../../lib/labels'

// C23. A member may show ONE piece of their own work to people who are not
// signed in. Off by default. Two separate yeses, so nobody agrees to more than
// they meant to: "Show on Discover", and "Collective Loft may feature this on
// the home page" (saved with its date: the written permission R6.2 asks for).
// The member sees exactly what will be public before saving. Turning both off
// deletes the row, which takes the piece off every public page at once.
//
// Hidden on collectiveloft.com until the Terms and Privacy Policy allow showing
// work to visitors (C16). Set NEXT_PUBLIC_PUBLIC_WORK_LIVE=true at the same
// time as PUBLIC_WORK_LIVE=true (lib/publicWork.js) once they do.
const PRODUCTION_HOSTS = ['collectiveloft.com', 'www.collectiveloft.com']

export default function PublicWorkSetting({ profile, styles }) {
  const [enabled, setEnabled] = useState(false)
  const [items, setItems] = useState(null)
  const [row, setRow] = useState(null)
  const [itemId, setItemId] = useState('')
  const [project, setProject] = useState('')
  const [lookingFor, setLookingFor] = useState('')
  const [alt, setAlt] = useState('')
  const [showName, setShowName] = useState(false)
  const [onDiscover, setOnDiscover] = useState(false)
  const [feature, setFeature] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const live = process.env.NEXT_PUBLIC_PUBLIC_WORK_LIVE === 'true' || !PRODUCTION_HOSTS.includes(window.location.hostname)
    setEnabled(live)
    if (!live) return
    Promise.all([
      supabase.from('portfolio_items').select('id, title, file_url, type').eq('profile_id', profile.id).eq('type', 'image').order('sort_order'),
      supabase.from('public_work').select('*').eq('profile_id', profile.id).maybeSingle(),
    ]).then(([{ data: imgs }, { data: existing }]) => {
      setItems(imgs || [])
      if (existing) {
        setRow(existing)
        setItemId(existing.portfolio_item_id)
        setProject(existing.project || '')
        setLookingFor(existing.looking_for || '')
        setAlt(existing.alt_text || '')
        setShowName(existing.show_name)
        setOnDiscover(existing.show_on_discover)
        setFeature(!!existing.feature_consent_at)
        setConfirmed(true)
      } else {
        setLookingFor(profile.seeking || '')
      }
    })
  }, [profile.id, profile.seeking])

  if (!enabled || items === null) return null

  const picked = items.find(i => i.id === itemId)
  const anyOn = onDiscover || feature

  async function save() {
    setStatus('')
    if (!anyOn) {
      // Both off: remove the row entirely, so nothing about it stays public.
      setBusy(true)
      const { error } = await supabase.from('public_work').delete().eq('profile_id', profile.id)
      setBusy(false)
      if (error) { setStatus('That did not save. Try again in a moment.'); return }
      setRow(null); setConfirmed(false)
      setStatus('Off. Nothing of yours shows to people who are not signed in.')
      return
    }
    if (!picked) { setStatus('Pick the piece you want to show.'); return }
    if (alt.trim().length < 5) { setStatus('Add a short description of the image for people who cannot see it.'); return }
    if (!confirmed) { setStatus('Confirm the work is yours to show before turning this on.'); return }
    setBusy(true)
    const now = new Date().toISOString()
    const { data, error } = await supabase.from('public_work').upsert({
      profile_id: profile.id,
      portfolio_item_id: picked.id,
      alt_text: alt.trim(),
      project: project.trim() || null,
      looking_for: lookingFor.trim() || null,
      show_name: showName,
      show_on_discover: onDiscover,
      // Keep the date of the first yes; a fresh yes after a no gets today's date.
      feature_consent_at: feature ? (row?.feature_consent_at || now) : null,
      rights_confirmed_at: row?.rights_confirmed_at || now,
      updated_at: now,
    }).select().single()
    setBusy(false)
    if (error) { setStatus('That did not save. Try again in a moment.'); return }
    setRow(data)
    setStatus(onDiscover ? 'Saved. Your piece now shows in Discover for visitors.' : 'Saved.')
  }

  const discipline = discLabel((profile.disciplines || [])[0] || '')
  const shownName = showName ? `${profile.firstname || ''} ${(profile.lastname || '').slice(0, 1)}.`.trim() : null

  return (
    <div className={styles.epField} style={{ borderTop: '0.5px solid var(--rule)', paddingTop: '1rem' }}>
      <label className={styles.epLabel}>Show your work to visitors</label>
      <div className={styles.epNote} style={{ marginBottom: '0.4rem' }}>
        Off unless you turn it on. Pick one piece to show to people who are not signed in. Your name stays hidden unless you choose to show it.
      </div>

      {items.length === 0 ? (
        <div className={styles.epNote}>Add an image to your portfolio first, then pick it here.</div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }} role="radiogroup" aria-label="Pick one piece">
            {items.map(i => (
              <button key={i.id} type="button" role="radio" aria-checked={itemId === i.id} aria-label={i.title || 'Portfolio image'}
                onClick={() => { setItemId(i.id); if (!project) setProject(i.title || '') }}
                style={{ width: 72, height: 72, padding: 0, borderRadius: 4, overflow: 'hidden', cursor: 'pointer',
                  border: itemId === i.id ? '2px solid var(--gold)' : '0.5px solid var(--rule)', background: 'var(--bg2)' }}>
                <img src={i.file_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </button>
            ))}
          </div>

          <label className={styles.epLabel} htmlFor="pw-project" style={{ marginTop: '0.5rem' }}>Project</label>
          <input id="pw-project" className={styles.editInput} maxLength={80} value={project} onChange={e => setProject(e.target.value)} placeholder="Short film, in the edit" />

          <label className={styles.epLabel} htmlFor="pw-need">Who you&rsquo;re looking for</label>
          <input id="pw-need" className={styles.editInput} maxLength={80} value={lookingFor} onChange={e => setLookingFor(e.target.value)} placeholder="a composer" />

          <label className={styles.epLabel} htmlFor="pw-alt">Describe the image for people who can&rsquo;t see it</label>
          <input id="pw-alt" className={styles.editInput} maxLength={300} value={alt} onChange={e => setAlt(e.target.value)} placeholder="A still from the film: two figures on a night street" />

          {picked && (
            <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start', background: 'var(--bg0)', border: '0.5px solid var(--rule)', borderRadius: 6, padding: '0.6rem', marginTop: '0.4rem' }}>
              <img src={picked.file_url} alt={alt} style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 4, flex: 'none' }} />
              <div style={{ fontSize: '0.75rem', lineHeight: 1.45 }}>
                <div style={{ fontSize: '0.65rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 4 }}>What visitors will see</div>
                {discipline && <div style={{ color: 'var(--gold)', fontWeight: 700, fontSize: '0.65rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>{discipline}</div>}
                <div style={{ fontWeight: 600 }}>{project || picked.title || 'Work in progress'}</div>
                {shownName && <div style={{ color: 'var(--muted)' }}>by {shownName}</div>}
                {lookingFor && <div style={{ color: 'var(--muted)' }}>Looking for {lookingFor}</div>}
              </div>
            </div>
          )}

          <label style={{ display: 'flex', gap: '0.55rem', fontSize: '0.8rem', lineHeight: 1.5, cursor: 'pointer', marginTop: '0.4rem' }}>
            <input type="checkbox" checked={showName} onChange={e => setShowName(e.target.checked)} style={{ marginTop: 3, accentColor: '#866514' }} />
            <span>Show my first name and last initial with it</span>
          </label>
          <label style={{ display: 'flex', gap: '0.55rem', fontSize: '0.8rem', lineHeight: 1.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={onDiscover} onChange={e => setOnDiscover(e.target.checked)} style={{ marginTop: 3, accentColor: '#866514' }} />
            <span>Show on Discover to people who are not signed in</span>
          </label>
          <label style={{ display: 'flex', gap: '0.55rem', fontSize: '0.8rem', lineHeight: 1.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={feature} onChange={e => setFeature(e.target.checked)} style={{ marginTop: 3, accentColor: '#866514' }} />
            <span>Collective Loft may feature this on the home page{row?.feature_consent_at && feature ? ` (yes given ${new Date(row.feature_consent_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })})` : ''}</span>
          </label>
          {anyOn && (
            <label style={{ display: 'flex', gap: '0.55rem', fontSize: '0.8rem', lineHeight: 1.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} style={{ marginTop: 3, accentColor: '#866514' }} />
              <span>This work is mine to show, and anyone who made it with me agrees to it being shown.</span>
            </label>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
            <button type="button" className={styles.saveBtn} onClick={save} disabled={busy}>{busy ? 'Saving…' : anyOn ? 'Save this setting' : row ? 'Turn it off' : 'Save this setting'}</button>
            {status && <span role="status" style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{status}</span>}
          </div>
          <div className={styles.epNote}>Saved on its own, separate from the rest of your profile. Turning both options off removes the piece from every public page straight away.</div>
        </>
      )}
    </div>
  )
}
