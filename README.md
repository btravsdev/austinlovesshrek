# austinlovesshrek

## Q: Does Austin love Shrek?  

A: Doesn't everyone?

## Q: Is his brother trying to start a rumor?

A: Yes, absolutely. 

## Q: But you still spent time on this?

A: This is actually only a small site I built to refresh my knowledge of [Next.js](https://nextjs.org) and [Contentful](https://www.contentful.com). The project started from the [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app) starter. From there I wired up a Contentful content model, published-page caching, live preview, and webhook-driven cache invalidation.

The homepage loads the published `page` entry with the slug `home` and renders its hero plus nested posts. Drafts can be previewed inside Contentful, and publishing clears the cached page.

## Stack

- Next.js App Router, with Cache Components (`use cache`, `cacheTag`, `cacheLife`)
- Contentful Delivery API, Preview API, and Live Preview
- Tailwind CSS

## Content model

Content lives in Contentful as three types:

- **Page** — title, slug, a required hero image, and a list of posts
- **Post** — title, slug, and a list of text-and-image blocks
- **TextAndImage** — title, rich text body, and an optional image

Snapshots of those content types are checked in under `content-models/`. Pull a fresh copy with:

```bash
npm run contentful:download-models
```

## How the site works

Published pages are fetched in `lib/contentful.ts`, tagged `pages` and `page:{slug}`, and cached with `cacheLife("max")`. `/` always reads the `home` slug.

`/preview` reads the current draft from the Preview API (uncached) and wraps the same page view in Contentful Live Preview, so edits in the editor update the iframe. The route allows Contentful to frame it via `Content-Security-Policy`.

`POST /api/revalidate` checks the Contentful webhook signature, confirms the payload matches this space and environment, and calls `revalidateTag` when an entry or asset is published, unpublished, deleted, or archived.

## Getting started

Add these to `.env.local`:

```bash
CONTENTFUL_SPACE_ID=
CONTENTFUL_ENVIRONMENT=master
CONTENTFUL_DELIVERY_ACCESS_TOKEN=
CONTENTFUL_PREVIEW_ACCESS_TOKEN=
CONTENTFUL_WEBHOOK_SECRET=
```

`CONTENTFUL_WEBHOOK_SECRET` is the 64-character signing secret from the Contentful webhook.

Start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Draft preview is at [http://localhost:3000/preview](http://localhost:3000/preview); pass `?slug=` to preview a page other than `home`.

In Contentful, point Live Preview at `/preview` and a webhook at `/api/revalidate` for publish, unpublish, delete, and archive events on entries and assets.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run contentful:download-models` | Download content type definitions into `content-models/` |
