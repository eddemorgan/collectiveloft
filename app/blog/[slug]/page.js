import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAllPosts, getPostBySlug, LAYERS, formatDate } from '../../../lib/posts'
import SiteNav from '../../components/SiteNav'
import styles from './post.module.css'
import Footer from '../../components/Footer'

export async function generateStaticParams() {
  const posts = getAllPosts()
  return posts.map(p => ({ slug: p.slug }))
}

export async function generateMetadata({ params }) {
  const post = getPostBySlug(params.slug)
  if (!post) return {}
  return {
    title: `${post.title} | Collective Loft`,
    description: post.excerpt,
  }
}

export default function PostPage({ params }) {
  const post = getPostBySlug(params.slug)
  if (!post) notFound()

  const allPosts = getAllPosts()
  const related = allPosts
    .filter(p => p.slug !== post.slug && p.category === post.category)
    .slice(0, 3)

  const layer = LAYERS.find(l => l.number === post.layer)

  return (
    <div className={styles.page}>
      <SiteNav />

      {post.cover && (
        <div className={styles.heroCover}>
          <img src={post.cover} alt={post.title} />
        </div>
      )}

      <div className={styles.layout}>
        <article className={styles.article}>
          <header className={styles.articleHeader}>
            <div className={styles.postMeta}>
              {layer && (
                <Link href={`/blog?layer=${post.layer}`} className={styles.postLayer}>
                  {layer.name}
                </Link>
              )}
              <span className={styles.postCategory}>{post.category}</span>
              <span className={styles.postDate}>{formatDate(post.date)}</span>
            </div>
            <h1 className={styles.postTitle}>{post.title}</h1>
            {post.excerpt && <p className={styles.postExcerpt}>{post.excerpt}</p>}
            <div className={styles.postByline}>By {post.author}</div>
          </header>

          <div
            className={styles.postBody}
            dangerouslySetInnerHTML={{ __html: post.contentHtml }}
          />
        </article>

        <aside className={styles.sidebar}>
          {layer && (
            <div className={styles.sidebarBlock}>
              <div className={styles.sidebarLabel}>Filed under</div>
              <div className={styles.sidebarLayerName}>Topic</div>
              <div className={styles.sidebarLayerFull}>{layer.name}</div>
              <div className={styles.sidebarCategories}>
                {layer.categories.map(cat => (
                  <Link
                    key={cat}
                    href={`/blog?category=${encodeURIComponent(cat)}`}
                    className={`${styles.sidebarCat} ${cat === post.category ? styles.sidebarCatActive : ''}`}
                  >
                    {cat}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className={styles.sidebarBlock}>
            <div className={styles.sidebarLabel}>Join the platform</div>
            <p className={styles.sidebarCopy}>
              Collective Loft is where you find the people your idea needs. See the work first, say hello for free, and agree on the deal before you start.
            </p>
            <Link href="/signup" className={styles.sidebarCta}>Join free →</Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className={styles.related}>
          <div className={styles.relatedLabel}>Related posts</div>
          <div className={styles.relatedGrid}>
            {related.map(p => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className={styles.relatedCard}>
                <div className={styles.relatedCategory}>{p.category}</div>
                <div className={styles.relatedTitle}>{p.title}</div>
                <div className={styles.relatedExcerpt}>{p.excerpt}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Footer />
    </div>
  )
}
