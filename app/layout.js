import './globals.css'
import { Analytics } from '@vercel/analytics/next'
import SubscriptionGuard from './components/SubscriptionGuard'

export const metadata = {
  metadataBase: new URL('https://collectiveloft.com'),
  title: 'Collective Loft — Where Creatives Find Collaborators',
  description: 'A professional network where artists, musicians, writers, designers, and filmmakers find each other, agree on terms, and collaborate.',
  openGraph: {
    title: 'Collective Loft — Where Creatives Find Collaborators',
    description: 'A professional network where artists, musicians, writers, designers, and filmmakers find each other, agree on terms, and collaborate.',
    url: 'https://collectiveloft.com',
    siteName: 'Collective Loft',
    type: 'website',
  },
}

const orgSchema = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://collectiveloft.com/#organization',
      name: 'Collective Loft',
      url: 'https://collectiveloft.com',
      logo: 'https://collectiveloft.com/icon.png',
      description:
        'A professional network where artists, musicians, writers, designers, and filmmakers find each other, agree on terms, and collaborate.',
      foundingDate: '2026',
      parentOrganization: 'Morgan Collective Group LLC',
      email: 'help@collectiveloft.com',
      sameAs: [
        'https://www.instagram.com/the.collective.loft',
        'https://www.tiktok.com/@the.collective.loft',
        'https://bsky.app/profile/thecollectiveloft.bsky.social',
        'https://www.linkedin.com/company/collectiveloft',
        'https://www.reddit.com/r/CollectiveLoft/',
        'https://www.facebook.com/people/Collective-Loft/61591496305697/',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://collectiveloft.com/#website',
      url: 'https://collectiveloft.com',
      name: 'Collective Loft',
      publisher: { '@id': 'https://collectiveloft.com/#organization' },
    },
  ],
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
      </head>
      <body>
        <SubscriptionGuard>
          {children}
        </SubscriptionGuard>
        {/* Pageviews only, no cookies and no cross-site identifiers, so it
            needs no consent banner. Sits outside the guard so traffic that
            never signs in is still counted, which is the traffic we are
            currently blind to. */}
        <Analytics />
      </body>
    </html>
  )
}
