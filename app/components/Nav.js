'use client'
 
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '../../lib/supabase'
import MemberMenu from './MemberMenu'

export default function Nav() {
  const router   = useRouter()
  const pathname = usePathname()
 
  const [user,       setUser]       = useState(null)
  const [profile,    setProfile]    = useState(null)
  const [notifCount, setNotifCount] = useState(0)
 
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user)
        loadProfile(session.user.id)
        loadNotifCount(session.user.id)
      }
    })
 
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user || null)
      if (session?.user) {
        loadProfile(session.user.id)
        loadNotifCount(session.user.id)
      } else {
        setProfile(null)
        setNotifCount(0)
      }
    })
    return () => subscription.unsubscribe()
  }, [])
 
  async function loadProfile(userId) {
    const { data } = await supabase
      .from('profiles')
      .select('firstname, lastname')
      .eq('id', userId)
      .single()
    setProfile(data)
  }
 
  async function loadNotifCount(userId) {
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)

    setNotifCount(count || 0)
  }
 
  const profileSlug = profile
    ? `${profile.firstname.toLowerCase()}-${profile.lastname.toLowerCase()}`
    : null
 
  const isActive = (href) => pathname === href
 
  return (
    <nav style={{
      zoom: 0.9,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0.85rem 2rem',
      borderBottom: '0.5px solid var(--rule)',
      background: 'rgba(246,243,236,0.95)',
      backdropFilter: 'blur(12px)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <Link href="/" style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        textDecoration: 'none',
        lineHeight: 1,
      }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          fontFamily: 'var(--serif)',
          fontSize: '1.6rem',
          fontWeight: 400,
          lineHeight: 1,
          letterSpacing: '0.02em',
        }}>
          <span style={{ color: '#B8922E' }}>✦</span>
          <span style={{ color: '#1A1814' }}>
            Collective <em style={{ fontStyle: 'italic', color: '#9C7A20' }}>Loft</em>
          </span>
        </span>
        <span style={{
          alignSelf: 'stretch',
          height: '0.5px',
          background: 'rgba(184,146,46,0.35)',
          margin: '5px 0',
        }} />
        <span style={{
          fontFamily: 'var(--sans)',
          fontSize: '0.65rem',
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          lineHeight: 1,
          color: '#5C5448',
        }}>
          Ideas need people. Find yours.
        </span>
      </Link>
 
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <Link href="/discover"   style={navLinkStyle(isActive('/discover'))}>Discover</Link>
        <Link href="/briefs"     style={navLinkStyle(isActive('/briefs'))}>Collabs</Link>
        <Link href="/matching"   style={navLinkStyle(isActive('/matching'))}>Suggested for you</Link>
        <Link href="/my-studios" style={navLinkStyle(isActive('/my-studios'))}>My Loft Studios</Link>
 
        {user && profileSlug && (
          <Link href={`/profile/${profileSlug}`} style={{
            ...navLinkStyle(pathname.startsWith('/profile')),
            color: pathname.startsWith('/profile') ? 'var(--gold)' : 'var(--muted)',
            fontWeight: 500,
          }}>
            My Profile
          </Link>
        )}
 
        {user && (
          <Link href="/notifications" style={{ position: 'relative', display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            <span style={{
              fontSize: '1.05rem',
              color: isActive('/notifications') ? 'var(--gold)' : notifCount > 0 ? 'var(--cream)' : 'var(--muted)',
              transition: 'color 0.15s',
              lineHeight: 1,
            }}>
              ✉
            </span>
            {notifCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-6px',
                right: '-8px',
                background: 'var(--gold-fill)',
                color: 'var(--ink)',
                fontSize: '0.65rem',
                fontWeight: 700,
                fontFamily: 'var(--sans)',
                borderRadius: '10px',
                padding: '1px 4px',
                minWidth: '14px',
                textAlign: 'center',
                lineHeight: '14px',
              }}>
                {notifCount > 9 ? '9+' : notifCount}
              </span>
            )}
          </Link>
        )}
 
        {!user && (
          <Link href="/login" style={navLinkStyle(false)}>Sign in</Link>
        )}

        <MemberMenu />
      </div>
    </nav>
  )
}
 
function navLinkStyle(active) {
  return {
    fontFamily: 'var(--sans)',
    fontSize: '0.82rem',
    letterSpacing: '0.04em',
    color: active ? 'var(--gold)' : 'var(--muted)',
    textDecoration: 'none',
    transition: 'color 0.15s',
  }
}
