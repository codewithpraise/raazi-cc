import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/raazi-operations/',
          '/clinical-reception-portal/',
          '/portal/',
        ],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-Web',
          'Google-Extended',
          'Applebot',
          'Bingbot',
        ],
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/raazi-operations/',
          '/clinical-reception-portal/',
          '/portal/',
        ],
      },
    ],
    sitemap: 'https://alkhidmatraazi.com/sitemap.xml',
    host: 'https://alkhidmatraazi.com',
  }
}
