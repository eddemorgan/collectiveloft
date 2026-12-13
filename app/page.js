'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import styles from './landing.module.css'
import Footer from './components/Footer'
import WorkCarousel from './components/WorkCarousel'
import { supabase } from '../lib/supabase'

// The home page, per C17: mockup B from the Loft repositioning (light page,
// dark closing section and footer). Copy is the agreed pitch (R3) and the
// C2 to C6 wording; sizes and colours follow R5.6.
export default function Home() {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState(false)
  const toggle = () => setMenuOpen(o => !o)

  // A signed-in member typing collectiveloft.com is going home, and home is
  // their profile, not the brochure. replace() rather than push(), so the
  // back button does not bounce them off this page again.
  const [member, setMember] = useState(null)
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session?.user) return
      const { data: profile } = await supabase
        .from('profiles')
        .select('firstname, lastname')
        .eq('id', session.user.id)
        .single()
      const href = profile
        ? `/profile/${profile.firstname.toLowerCase()}-${profile.lastname.toLowerCase()}`
        : '/onboarding'
      setMember({ href })
      router.replace(href)
    })
  }, [])

  return (
    <div className={styles.page}>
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

      <main>
        <section className={styles.light}>
          <div className={styles.hero}>
            <div>
              <div className={styles.eyebrow}>For anyone who calls themselves creative</div>
              <h1 className={styles.h1}>Ideas need <em>people.</em></h1>
              <p className={styles.sub}>Collective Loft is where you find them.</p>
              <p className={styles.wantIn}>Or be the one they&rsquo;re looking for. <span>It&rsquo;s free.</span></p>
            </div>
            <div>
              <p className={styles.body}>
                A film that needs a score. A brand that needs a photographer. A story that needs an illustrator.
                See someone&rsquo;s work first, say hello for free, agree on the deal before you start, then make it together.
              </p>
              <div className={styles.ctas}>
                <Link href="/signup" className={styles.btn}>Join free</Link>
                <Link href="/browse" className={styles.ghost}>Browse creatives</Link>
              </div>
            </div>
          </div>

          <WorkCarousel />
        </section>

        <section className={styles.how} aria-labelledby="how-title">
          <div className={styles.inner}>
            <h2 id="how-title" className={styles.howTitle}>How it works</h2>
            <ol className={styles.steps}>
              <li>
                <div className={styles.num}>1</div>
                <h3>See the work, say hello</h3>
                <p>Browse by what people make. Saying hello is free, and commits you to nothing.</p>
              </li>
              <li>
                <div className={styles.num}>2</div>
                <h3>Agree on the deal</h3>
                <p>Pay, a skill swap, or a share of the earnings. Who owns what, and when it&rsquo;s due. In writing, before anyone starts.</p>
              </li>
              <li>
                <div className={styles.num}>3</div>
                <h3>Make it, then build your track record</h3>
                <p>Work together in a Loft Studio, your shared workspace. Every finished project adds to your track record.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className={styles.close}>
          <h2 className={styles.closeH}>Your people are <em>out there.</em></h2>
          <p className={styles.closeP}>Build a profile around what you make and what you&rsquo;re working on right now. That&rsquo;s how the right people find you.</p>
          {member ? (
            <Link href="/discover" className={styles.btnDark}>Find your people</Link>
          ) : (
            <Link href="/signup" className={styles.btnDark}>Join free</Link>
          )}
          <p className={styles.safe}>Every agreement is in writing, and reviews come only from finished projects.</p>
        </section>
      </main>

      <Footer dark />
    </div>
  )
}
