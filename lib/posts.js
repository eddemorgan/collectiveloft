import fs from 'fs'
import path from 'path'
const POSTS_DIR = path.join(process.cwd(), 'posts')
// Dates in words (C22): '2026-11-11' -> 'November 11, 2026'. Read as UTC so the
// day never shifts with the server's time zone. Anything unparseable shows as is.
export function formatDate(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''))
  if (!m) return d || ''
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

export const LAYERS = [
  {
    number: 1,
    name: 'Agreements and rights',
    categories: ['Collab Terms', 'Rights & Ownership', 'Creative Exchange', 'Revenue Share'],
  },
  {
    number: 2,
    name: 'Finding people',
    categories: ['Finding Collaborators', 'Discipline Matching', 'Collab Briefs', 'The Right Fit'],
  },
  {
    number: 3,
    name: 'About Collective Loft',
    categories: ['Creative Profiles', 'Community Voice', 'The Loft Studio', 'Portfolio & Work'],
  },
  {
    number: 4,
    name: 'The creative world',
    categories: ['Industry Insight', 'Platform Updates', 'Morgan Collective Group', 'The Creative Class'],
  },
]
function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/)
  if (!match) return { data: {}, body: content }
  const raw = match[1]
  const body = content.slice(match[0].length).trim()
  const data = {}
  for (const line of raw.split('\n')) {
    const colon = line.indexOf(':')
    if (colon === -1) continue
    const key = line.slice(0, colon).trim()
    let val = line.slice(colon + 1).trim()
    if (val === 'true') val = true
    else if (val === 'false') val = false
    else if (!isNaN(val) && val !== '') val = Number(val)
    data[key] = val
  }
  return { data, body }
}
function markdownToHtml(md) {
  let html = md
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
  const blocks = html.split(/\n\n+/)
  return blocks.map(block => {
    block = block.trim()
    if (!block) return ''
    if (/^<(h[1-3]|blockquote)/.test(block)) return block
    return `<p>${block.replace(/\n/g, ' ')}</p>`
  }).filter(Boolean).join('\n')
}
export function getAllPosts() {
  if (!fs.existsSync(POSTS_DIR)) return []
  const files = fs.readdirSync(POSTS_DIR).filter(f =>
    f.endsWith('.md') &&
    f !== 'README.md' &&
    f !== 'template-for-contributors.md'
  )
  const posts = files.map(file => {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8')
    const { data } = parseFrontmatter(raw)
    if (!data.slug || !data.title) return null
    return {
      slug: data.slug,
      title: data.title,
      date: data.date || '',
      author: data.author || '',
      category: data.category || '',
      layer: data.layer ? Number(data.layer) : null,
      featured: data.featured || false,
      excerpt: data.excerpt || '',
      cover: data.cover || null,
    }
  }).filter(Boolean)
  // Newest real post first. Posts carrying a date that has not arrived yet
  // come from the publish-order plan; they stay reachable at their URLs (no
  // indexed page dies), but they sort BEHIND every already-published post
  // instead of in front. Before this, a post dated November outranked a post
  // published today, and the featured slot showed a date from the future.
  const now = Date.now()
  const isFuture = p => new Date(p.date).getTime() > now
  return posts.sort((a, b) => {
    const af = isFuture(a), bf = isFuture(b)
    if (af !== bf) return af ? 1 : -1
    return new Date(b.date) - new Date(a.date)
  })
}
export function getFeaturedPost() {
  // The newest post whose date has actually arrived.
  const now = Date.now()
  return getAllPosts().find(p => new Date(p.date).getTime() <= now) || null
}
export function getPostBySlug(slug) {
  const filePath = path.join(POSTS_DIR, `${slug}.md`)
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf8')
  const { data, body } = parseFrontmatter(raw)
  return {
    slug: data.slug || slug,
    title: data.title || '',
    date: data.date || '',
    author: data.author || '',
    category: data.category || '',
    layer: data.layer || null,
    featured: data.featured || false,
    excerpt: data.excerpt || '',
    cover: data.cover || null,
    contentHtml: markdownToHtml(body),
  }
}
