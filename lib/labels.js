// Human labels for the values stored on a profile.
//
// Onboarding writes machine values (`remote_preferred`), and anything that
// displays them has to translate. The profile sidebar printed the raw value
// for a while, so members read "no_preference" on their own page. Import from
// here rather than retyping the strings, so the form and the display cannot
// drift apart.

export const LOCATION_PREFERENCES = [
  { value: 'local',            label: 'Local only' },
  { value: 'remote_ok',        label: 'Remote OK' },
  { value: 'remote_preferred', label: 'Remote preferred' },
  { value: 'no_preference',    label: 'No preference' },
]

export const AVAILABILITY = [
  { value: 'open',            label: 'Open to collabs now' },
  { value: 'available_soon',  label: 'Available in 1–2 months' },
  { value: 'not_available',   label: 'Not available right now' },
]

function labelFor(list, value) {
  if (!value) return null
  const hit = list.find(o => o.value === value)
  // Fall back to the raw value made readable, so an older or unexpected value
  // still reads like language instead of a database field.
  return hit ? hit.label : String(value).replace(/_/g, ' ')
}

export const locationLabel = v => labelFor(LOCATION_PREFERENCES, v)
export const availabilityLabel = v => labelFor(AVAILABILITY, v)

// Display names for the three kinds of deal (C7). The database stores the old
// words ('Creative exchange', 'Revenue share' in profiles and briefs; 'exchange',
// 'paid', 'revenue' as studio and terms types), so filters and saved data keep
// working; only what a person reads changes. Map at display time, never on save.
export const COMP_LABEL = {
  'Creative exchange': 'Skill swap',
  'Paid': 'Paid',
  'Revenue share': 'Share the earnings',
}
export const compLabel = c => COMP_LABEL[c] || c

// Discipline names (C8). Stored values stay as they were ('Visual Art',
// 'Design & Web'...) because live data, filters and suggestions are keyed on
// them; people read the broader names below. 'Other' is new and stored as is;
// anyone who picks it describes themselves in profiles.keywords.
export const DISC_LABEL = {
  'Visual Art':    'Art & Craft',
  'Music':         'Music & Audio',
  'Writing':       'Writing & Content',
  'Design & Web':  'Design & Brand',
  'Film & Video':  'Film & Video',
  'Photography':   'Photography',
  'Performance':   'Performance',
  'Creative Tech': 'Web, Games & Tech',
  'Other':         'Other',
}
export const discLabel = d => DISC_LABEL[d] || d

// The hint under each name in profile setup.
export const DISC_HINT = {
  'Visual Art':    'painting, illustration, ceramics, jewelry, textiles, making',
  'Music':         'musicians, producers, sound design, podcasts',
  'Writing':       'writers, poets, screenwriters, copywriters, content creators',
  'Design & Web':  'graphic, brand, marketing, product, fashion, interior, architecture',
  'Film & Video':  'directing, cinematography, editing, animation',
  'Photography':   'portrait, product, fashion, events, documentary',
  'Performance':   'acting, dance, comedy, live performance',
  'Creative Tech': 'web, games, creative coding, 3D, AR and VR',
  'Other':         'anything else, described in your keywords',
}

// Keywords typed as "brand strategy, ceramics, set design": trimmed, lowercased
// for matching, deduplicated, at most 8 of up to 30 characters each.
export function parseKeywords(text) {
  const seen = new Set()
  return String(text || '').split(',').map(t => t.trim().replace(/\s+/g, ' ').slice(0, 30))
    .filter(t => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).slice(0, 8)
}
