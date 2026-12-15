'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import Link from 'next/link'
import styles from '../landing.module.css'
import { FEATURED_WORK, PLACEHOLDER_WORK } from '../../lib/featuredWork'
import { discLabel } from '../../lib/labels'

// Hosts where the carousel must never show placeholders (R6.2).
const PRODUCTION_HOSTS = ['collectiveloft.com', 'www.collectiveloft.com']
const MIN_REAL = 4

// "What people are making right now." Work first, then who made it and who
// they need. No auto-play, so nothing moves on its own and there is nothing to
// pause (R5.6); the arrows, the dots, a swipe or the keyboard move it.
export default function WorkCarousel() {
  // null until mounted: which list to show depends on the host.
  const [items, setItems] = useState(null)
  const [placeholder, setPlaceholder] = useState(false)
  const [active, setActive] = useState(0)
  // How many scroll stops exist. On a wide screen several cards show at once,
  // so there are fewer stops than cards; the dots and arrows follow the stops.
  const [stops, setStops] = useState(1)
  const trackRef = useRef(null)

  // Real pieces come from two places, both with the member's written yes
  // (R6.2): the hand-listed FEATURED_WORK, and members who ticked "Collective
  // Loft may feature this" and were picked (C23, /api/featured-work). The
  // section appears only with at least MIN_REAL of them, so it never opens
  // on one lonely card. Below that, production hides it and staging shows the
  // labelled placeholders.
  useEffect(() => {
    let cancelled = false
    fetch('/api/featured-work')
      .then(r => r.json())
      .catch(() => ({ items: [] }))
      .then(({ items: fromMembers = [] }) => {
        if (cancelled) return
        const real = [...FEATURED_WORK, ...fromMembers.map(w => ({ ...w, href: '/signup' }))]
        if (real.length >= MIN_REAL) { setItems(real); return }
        if (PRODUCTION_HOSTS.includes(window.location.hostname)) { setItems([]); return }
        setPlaceholder(true)
        setItems(PLACEHOLDER_WORK)
      })
    return () => { cancelled = true }
  }, [])

  const cardStep = useCallback(() => {
    const t = trackRef.current
    const card = t?.querySelector('[data-card]')
    if (!card) return 0
    const gap = parseFloat(getComputedStyle(t).columnGap || getComputedStyle(t).gap) || 0
    return card.getBoundingClientRect().width + gap
  }, [])

  const measure = useCallback(() => {
    const t = trackRef.current
    const step = cardStep()
    if (!t || !step) return
    const max = t.scrollWidth - t.clientWidth
    setStops(max > 2 ? Math.ceil(max / step - 0.05) + 1 : 1)
    setActive(max - t.scrollLeft <= 2 ? Math.ceil(max / step - 0.05) : Math.round(t.scrollLeft / step))
  }, [cardStep])

  useEffect(() => {
    if (!items || items.length === 0) return
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [items, measure])

  const goTo = useCallback((i) => {
    const t = trackRef.current
    if (!t) return
    const n = Math.max(0, Math.min(stops - 1, i))
    t.scrollTo({ left: Math.min(n * cardStep(), t.scrollWidth - t.clientWidth), behavior: 'smooth' })
    setActive(n)
  }, [stops, cardStep])

  const onScroll = () => measure()

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1) }
  }

  if (!items || items.length === 0) return null

  return (
    <section className={styles.car} aria-labelledby="making-now">
      <div className={styles.carHead}>
        <h2 id="making-now" className={styles.carTitle}>What people are making right now</h2>
        <div className={styles.arrows}>
          <button type="button" className={styles.arrow} onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous project">&larr;</button>
          <button type="button" className={styles.arrow} onClick={() => goTo(active + 1)} disabled={active >= stops - 1} aria-label="Next project">&rarr;</button>
        </div>
      </div>

      <div
        ref={trackRef}
        className={styles.track}
        onScroll={onScroll}
        onKeyDown={onKey}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Projects members are working on. Use the left and right arrow keys to move."
      >
        {items.map((w, i) => (
          <article key={i} data-card className={styles.wcard} aria-label={`${w.project}, ${i + 1} of ${items.length}`}>
            <div className={styles.wimg} style={w.bg ? { background: w.bg } : undefined}>
              {w.image && <img src={w.image} alt={w.alt} loading="lazy" />}
              {w.label && <span className={styles.ph} role="img" aria-label={w.label}>{w.label}</span>}
            </div>
            <div className={styles.wbody}>
              <div className={styles.wdisc}>{discLabel(w.discipline)}</div>
              <h3 className={styles.wproj}>{w.project}</h3>
              {w.name && <div className={styles.wneed}>by {w.name}</div>}
              {w.lookingFor && <div className={styles.wneed}><span>Looking for</span>{w.lookingFor}</div>}
              {w.memberId || w.href ? (
                <Link href={w.href || `/hellos?with=${w.memberId}`} className={styles.whello}>Say hello</Link>
              ) : (
                <span className={styles.whello} aria-disabled="true">Say hello</span>
              )}
            </div>
          </article>
        ))}
      </div>

      <div className={styles.dots}>
        {stops > 1 && Array.from({ length: stops }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`${styles.dot} ${i === active ? styles.dotOn : ''}`}
            onClick={() => goTo(i)}
            aria-label={`Scroll to position ${i + 1} of ${stops}`}
            aria-current={i === active ? 'true' : undefined}
          />
        ))}
      </div>

      {placeholder && (
        <p className={styles.note}>Staging only: placeholder images and projects. The live site shows members&rsquo; work, with their written permission, and hides this section until there is some.</p>
      )}
    </section>
  )
}
