export interface BlogAuthor {
  name: string;
  role?: string;
  avatarUrl?: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  htmlContent: string;
  coverImageUrl: string;
  publishedAt: string;
  readTime: string;
  category: string;
  badge: string;
  author: BlogAuthor;
  tags: string[];
}

const DEFAULT_COVER_IMAGE =
  'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1600&q=80';

const getStrapiBaseUrl = (): string => {
  return (process.env.STRAPI_URL || process.env.NEXT_PUBLIC_STRAPI_URL || '')
    .trim()
    .replace(/\/+$/, '');
};

const getAuthHeaders = (): Record<string, string> => {
  const token = (
    process.env.STRAPI_API_TOKEN ||
    process.env.NEXT_PUBLIC_STRAPI_API_TOKEN ||
    ''
  ).trim();

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

const resolveMediaUrl = (url?: string | null, baseUrl?: string): string | undefined => {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  if (!baseUrl) return url;
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
};

const formatDate = (isoString?: string): string => {
  if (!isoString) return 'Recent Dispatch';
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
};

const estimateReadTime = (content?: string): string => {
  if (!content) return '5 min read';
  const words = content
    .replace(/<[^>]*>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
};

const escapeHtml = (str: string): string =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

interface StrapiBlockChild {
  type?: string;
  text?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  url?: string;
  children?: StrapiBlockChild[];
}

interface StrapiBlockNode {
  type: string;
  level?: number;
  format?: 'ordered' | 'unordered';
  image?: {
    url?: string;
    alternativeText?: string;
    caption?: string;
  };
  children?: StrapiBlockChild[];
}

const renderBlockChildren = (children?: StrapiBlockChild[]): string => {
  if (!Array.isArray(children)) return '';
  return children
    .map((child) => {
      if (child.type === 'link' && child.url) {
        const inner = renderBlockChildren(child.children);
        const safeUrl = escapeHtml(child.url);
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
      }
      if (child.type === 'list-item') {
        return `<li>${renderBlockChildren(child.children)}</li>`;
      }
      let text = escapeHtml(child.text || '');
      if (child.code) text = `<code>${text}</code>`;
      if (child.bold) text = `<strong>${text}</strong>`;
      if (child.italic) text = `<em>${text}</em>`;
      if (child.underline) text = `<u>${text}</u>`;
      if (child.strikethrough) text = `<del>${text}</del>`;
      return text;
    })
    .join('');
};

/**
 * Render Strapi v5 Blocks JSON AST into semantic HTML.
 */
export const renderStrapiBlocksToHtml = (
  blocks: StrapiBlockNode[],
  baseUrl?: string
): string => {
  if (!Array.isArray(blocks)) return '';

  return blocks
    .map((block) => {
      switch (block.type) {
        case 'paragraph': {
          const inner = renderBlockChildren(block.children);
          return inner ? `<p>${inner}</p>` : '';
        }
        case 'heading': {
          const level = Math.min(6, Math.max(1, block.level || 2));
          return `<h${level}>${renderBlockChildren(block.children)}</h${level}>`;
        }
        case 'list': {
          const tag = block.format === 'ordered' ? 'ol' : 'ul';
          return `<${tag}>${renderBlockChildren(block.children)}</${tag}>`;
        }
        case 'quote': {
          return `<blockquote>${renderBlockChildren(block.children)}</blockquote>`;
        }
        case 'code': {
          const plain = (block.children || []).map((c) => c.text || '').join('');
          return `<pre><code>${escapeHtml(plain)}</code></pre>`;
        }
        case 'image': {
          const src = resolveMediaUrl(block.image?.url, baseUrl);
          if (!src) return '';
          const alt = escapeHtml(block.image?.alternativeText || '');
          const caption = block.image?.caption
            ? `<figcaption>${escapeHtml(block.image.caption)}</figcaption>`
            : '';
          return `<figure><img src="${escapeHtml(src)}" alt="${alt}" />${caption}</figure>`;
        }
        default:
          return block.children ? `<p>${renderBlockChildren(block.children)}</p>` : '';
      }
    })
    .filter(Boolean)
    .join('\n');
};

/**
 * Minimal Markdown-to-HTML converter for Strapi Rich Text (Markdown) fields.
 * If the string already appears to contain HTML block tags, returns it as-is.
 */
const markdownToHtml = (input: string): string => {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/<(p|h[1-6]|div|ul|ol|blockquote|pre|article|section)\b/i.test(trimmed)) {
    return trimmed;
  }

  const lines = trimmed.split(/\r?\n/);
  const htmlParts: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let inList: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (inList) {
      htmlParts.push(`</${inList}>`);
      inList = null;
    }
  };

  const formatInline = (text: string): string => {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
      );
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (inCodeBlock) {
        htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      htmlParts.push(`<h${level}>${formatInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const ulMatch = line.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (inList !== 'ul') {
        closeList();
        htmlParts.push('<ul>');
        inList = 'ul';
      }
      htmlParts.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inList !== 'ol') {
        closeList();
        htmlParts.push('<ol>');
        inList = 'ol';
      }
      htmlParts.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    const quoteMatch = line.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      closeList();
      htmlParts.push(`<blockquote><p>${formatInline(quoteMatch[1])}</p></blockquote>`);
      continue;
    }

    if (!line.trim()) {
      closeList();
      continue;
    }

    closeList();
    htmlParts.push(`<p>${formatInline(line)}</p>`);
  }

  closeList();
  if (inCodeBlock && codeLines.length > 0) {
    htmlParts.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }

  return htmlParts.join('\n');
};

interface StrapiMedia {
  url?: string;
  alternativeText?: string;
}

interface StrapiAuthorNode {
  name?: string;
  role?: string;
  title?: string;
  avatar?: StrapiMedia | null;
  picture?: StrapiMedia | null;
}

interface StrapiTagNode {
  name?: string;
  slug?: string;
}

interface RawStrapiPost {
  id?: number | string;
  documentId?: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string | StrapiBlockNode[];
  publishedAt?: string;
  createdAt?: string;
  category?: string;
  badge?: string;
  coverImage?: StrapiMedia | null;
  tags?: Array<StrapiTagNode | string>;
  author?: StrapiAuthorNode | null;
  authors?: StrapiAuthorNode[];
}

const normalizeStrapiPost = (raw: RawStrapiPost, baseUrl: string): BlogPost => {
  let html = '';
  if (Array.isArray(raw.content)) {
    html = renderStrapiBlocksToHtml(raw.content, baseUrl);
  } else if (typeof raw.content === 'string') {
    html = markdownToHtml(raw.content);
  }

  const plainText = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  const tagList: string[] = (raw.tags || [])
    .map((t) => (typeof t === 'string' ? t : t?.name || t?.slug || ''))
    .filter(Boolean);

  const primaryAuthor = raw.author || raw.authors?.[0];
  const coverUrl = resolveMediaUrl(raw.coverImage?.url, baseUrl) || DEFAULT_COVER_IMAGE;
  const avatarUrl = resolveMediaUrl(
    primaryAuthor?.avatar?.url || primaryAuthor?.picture?.url,
    baseUrl
  );

  return {
    id: String(raw.documentId || raw.id || raw.slug || Math.random()),
    slug: raw.slug || '',
    title: raw.title || 'Untitled Dispatch',
    excerpt:
      raw.excerpt ||
      (plainText ? `${plainText.slice(0, 160)}${plainText.length > 160 ? '...' : ''}` : 'No excerpt provided.'),
    htmlContent: html,
    coverImageUrl: coverUrl,
    publishedAt: formatDate(raw.publishedAt || raw.createdAt),
    readTime: estimateReadTime(plainText || html),
    category: raw.category || tagList[0] || 'Engineering',
    badge: raw.badge || 'Field Report',
    author: {
      name: primaryAuthor?.name || 'DFN Research Team',
      role: primaryAuthor?.role || primaryAuthor?.title || 'Digital Fabrication Network',
      avatarUrl,
    },
    tags: tagList,
  };
};

function getBackendBlogBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '');
}

function normalizeSharedDbBlogPost(post: any): BlogPost {
  const html = post.htmlContent || `<p>${post.content || ''}</p>`;
  return {
    id: String(post.id),
    slug: String(post.slug),
    title: String(post.title),
    excerpt: String(post.excerpt || ''),
    htmlContent: html,
    coverImageUrl: post.coverImageUrl || DEFAULT_COVER_IMAGE,
    publishedAt: formatDate(post.publishedAt || post.createdAt),
    readTime: estimateReadTime(post.content || html),
    category: post.category || 'Engineering',
    badge: post.badge || 'Field Note',
    author: {
      name: 'DFN Engineering Team',
      role: 'Digital Fabrication Network',
    },
    tags: [post.category || 'Engineering'],
  };
}

const FULL_POPULATE =
  'populate[coverImage]=true&populate[tags]=true&populate[author][populate][avatar]=true';

/**
 * Fetch all published blog posts from Strapi v5 REST API (or SharedDB backend fallback).
 */
export async function getStrapiPosts(): Promise<BlogPost[]> {
  const baseUrl = getStrapiBaseUrl();
  if (!baseUrl) {
    const backendUrl = getBackendBlogBaseUrl();
    if (!backendUrl) return [];
    try {
      const res = await fetch(`${backendUrl}/api/blog/posts?status=published`, {
        next: { revalidate: 60 },
      });
      if (!res.ok) return [];
      const body = (await res.json()) as { data?: any[] };
      return Array.isArray(body.data) ? body.data.map(normalizeSharedDbBlogPost) : [];
    } catch {
      return [];
    }
  }

  try {
    let response = await fetch(
      `${baseUrl}/api/posts?sort=publishedAt:desc&pagination[pageSize]=20&${FULL_POPULATE}`,
      {
        headers: getAuthHeaders(),
        next: { revalidate: 60 },
      }
    );

    if (!response.ok && response.status === 400) {
      response = await fetch(
        `${baseUrl}/api/posts?sort=publishedAt:desc&pagination[pageSize]=20&populate=*`,
        {
          headers: getAuthHeaders(),
          next: { revalidate: 60 },
        }
      );
    }

    if (!response.ok) return [];

    const result = (await response.json()) as { data?: RawStrapiPost[] };
    if (!Array.isArray(result.data)) return [];

    return result.data.map((post) => normalizeStrapiPost(post, baseUrl));
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Failed to fetch blog posts from Strapi:', error);
    }
    return [];
  }
}

/**
 * Fetch a single published blog post by its unique slug from Strapi v5 REST API.
 */
export async function getStrapiPostBySlug(slug: string): Promise<BlogPost | null> {
  const baseUrl = getStrapiBaseUrl();
  if (!baseUrl || !slug) {
    const backendUrl = getBackendBlogBaseUrl();
    if (!backendUrl || !slug) return null;
    try {
      const res = await fetch(`${backendUrl}/api/blog/posts/${encodeURIComponent(slug)}`, {
        next: { revalidate: 60 },
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { post?: any };
      return body.post ? normalizeSharedDbBlogPost(body.post) : null;
    } catch {
      return null;
    }
  }

  try {
    const slugFilter = `filters[slug][$eq]=${encodeURIComponent(slug)}`;
    let response = await fetch(`${baseUrl}/api/posts?${slugFilter}&${FULL_POPULATE}`, {
      headers: getAuthHeaders(),
      next: { revalidate: 60 },
    });

    if (!response.ok && response.status === 400) {
      response = await fetch(`${baseUrl}/api/posts?${slugFilter}&populate=*`, {
        headers: getAuthHeaders(),
        next: { revalidate: 60 },
      });
    }

    if (!response.ok) return null;

    const result = (await response.json()) as { data?: RawStrapiPost[] };
    const first = Array.isArray(result.data) ? result.data[0] : null;
    if (!first) return null;

    return normalizeStrapiPost(first, baseUrl);
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`Failed to fetch Strapi post for slug "${slug}":`, error);
    }
    return null;
  }
}
