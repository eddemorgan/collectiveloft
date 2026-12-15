// C23: members' own choice to show one piece of work to people who are not
// signed in. Shared by /api/browse (Discover for visitors) and
// /api/featured-work (the home page carousel). Server-side only.
//
// LEGAL GATE: the Terms (section 13) say member content is shown to signed-in
// members only, and the Privacy Policy lists only other members as viewers.
// Until the bundled Terms update (C16) changes both, nothing here is served on
// production. Set PUBLIC_WORK_LIVE=true in Vercel once the new Terms are in
// effect. Staging and local development are always on, for review.
export function publicWorkLive() {
  return process.env.PUBLIC_WORK_LIVE === 'true' || process.env.VERCEL_ENV !== 'production'
}

// Rows the member has switched on, with the piece and (only if they chose to
// show it) their name. Never returns ids, emails, locations or other fields.
export async function loadPublicWork(db, { forHome = false } = {}) {
  if (!publicWorkLive()) return []
  let q = db
    .from('public_work')
    .select('profile_id, alt_text, project, looking_for, show_name, show_on_discover, feature_consent_at, item:portfolio_items(file_url, title, type), profile:profiles(firstname, lastname, disciplines, deleted_at)')
  q = forHome ? q.not('feature_consent_at', 'is', null) : q.eq('show_on_discover', true)
  const { data, error } = await q
  if (error || !data) return []
  let rows = data.filter(r => r.item?.type === 'image' && r.item?.file_url && r.profile && !r.profile.deleted_at)
  if (forHome) {
    const { data: picks } = await db.from('home_features').select('profile_id, sort_order').order('sort_order')
    const order = new Map((picks || []).map((p, i) => [p.profile_id, i]))
    rows = rows.filter(r => order.has(r.profile_id)).sort((a, b) => order.get(a.profile_id) - order.get(b.profile_id))
  }
  return rows.map(r => ({
    profileId: r.profile_id, // for server-side joins only; strip before responding
    image: r.item.file_url,
    alt: r.alt_text,
    project: r.project || r.item.title || 'Work in progress',
    lookingFor: r.looking_for || null,
    discipline: (r.profile.disciplines || [])[0] || null,
    name: r.show_name ? `${r.profile.firstname || ''} ${(r.profile.lastname || '').slice(0, 1)}.`.trim() : null,
  }))
}
