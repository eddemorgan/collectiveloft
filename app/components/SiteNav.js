'use client'

import { useState } from 'react'
import Link from 'next/link'
import styles from '../landing.module.css'
import { useIsMember } from '../hooks/useIsMember'

// The public top menu, shared by the home page and the journal (C22), so a
// visitor sees the same header wherever they land. Phone: logo and menu button.
export default function SiteNav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const toggle = () => setMenuOpen(o => !o)
  const { member: isMember, profileHref } = useIsMember()
  const member = isMember ? { href: profileHref } : null

  return (
    <>
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.lock} aria-label="Collective Loft, home">
            <span className={styles.wm}><span className={styles.star}>✦</span> Collective <em>Loft</em></span>
            <span className={styles.lockRule} />
            <span className={styles.tag}>Ideas need people. Find yours.</span>
          </Link>
          <div className={styles.navRight}>
            <Link href="/how-it-works" className={styles.navLink}>How it works</Link>
            <Link href="/browse" className={styles.navLink}>Browse creatives</Link>
            <a href="https://collectiveloft.com/blog" className={styles.navLink}>The Journal</a>
            {member ? (
              <Link href={member.href} className={styles.btn}>My profile</Link>
            ) : (
              <>
                <Link href="/login" className={styles.navLink}>Sign in</Link>
                <Link href="/signup" className={styles.btn}>Join free</Link>
              </>
            )}
          </div>
          <button
            className={`${styles.burger} ${menuOpen ? styles.burgerOpen : ''}`}
            onClick={toggle}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span></span><span></span><span></span>
          </button>
        </div>
      </nav>

      <div className={`${styles.scrim} ${menuOpen ? styles.scrimOpen : ''}`} onClick={toggle} />
      <aside className={`${styles.menu} ${menuOpen ? styles.menuOpen : ''}`} aria-hidden={!menuOpen}>
        <div className={styles.menuSec}>
          <Link href="/how-it-works" onClick={toggle}>How it works<span className={styles.mSub}>From first hello to finished work</span></Link>
          <Link href="/browse" onClick={toggle}>Browse creatives<span className={styles.mSub}>See who&apos;s here and what they make</span></Link>
          <a href="https://collectiveloft.com/blog" onClick={toggle}>The Journal<span className={styles.mSub}>On making things with other people</span></a>
        </div>
        <div className={styles.menuSec}>
          <Link href="/about" onClick={toggle}>About Collective Loft</Link>
          <Link href="/morgan-collective" onClick={toggle}>Morgan Collective Group</Link>
          <Link href="/help" onClick={toggle}>Help</Link>
        </div>
        <div className={styles.menuSec}>
          {member ? (
            <Link href={member.href} onClick={toggle} className={styles.menuJoin}>My profile</Link>
          ) : (
            <>
              <Link href="/signup" onClick={toggle} className={styles.menuJoin}>Join free</Link>
              <Link href="/login" onClick={toggle} className={styles.menuSi}>Already a member? Sign in</Link>
            </>
          )}
        </div>
      </aside>
    </>
  )
}
