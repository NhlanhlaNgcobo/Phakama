import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/account', '/generations', '/api/'],
    },
    sitemap: 'https://zivuse.co.za/sitemap.xml',
  }
}
