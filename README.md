# janksenak.dev

Personal website of Jan Ksenak, live at [janksenak.dev](https://janksenak.dev). Built with Astro and Tailwind CSS, hosted on Netlify.

## Run it locally

Requires Node.js 22.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # production build in ./dist/
```

## Where things are

| Path | Content |
| :--- | :--- |
| `src/pages/` | Pages, including Services and About |
| `src/data/thoughts/` | Articles (Markdown) |
| `src/data/projects/` | Projects and case studies (Markdown) |
| `src/js/structuredData.ts` | Structured data for search engines |
| `public/` | Static files and share images |

## Add an article

Create `src/data/thoughts/my-article.md`. The file name becomes the URL.

```yaml
---
title: 'Article title'
description: 'One or two sentences, shown in search results.'
date: 2026-12-22
tags: ['PLC']
# optional
seoTitle: 'Different title for search results'
ogImage: '/og/my-article.png'   # 1200 x 630, in public/og/
---
```

## Deploy

A merge to `main` deploys the site. Every pull request gets a preview link from Netlify.

Keep `public/google19cbf9c3edfdf942.html`: Google Search Console uses it to verify the site.
