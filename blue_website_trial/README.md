# Atelier AI

An editorial frontend prototype for discovering and publishing AI prompts, skills, and workflows. Built with Next.js App Router, TypeScript, React, and locally generated engraving artwork.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Routes

`/`, `/explore`, `/prompts`, `/skills`, `/workflows`, `/collections`, `/resource/[slug]`, `/creators`, `/creator/[slug]`, `/playground`, `/submit`, `/dashboard`, `/dashboard/saved`, `/dashboard/creator`.

## What works

Search and suggestions, combined marketplace filters, sorting, resource details, bookmarks, collections, prompt variables and simulated execution, and a six-step publishing flow. Saved resources, recently viewed items, drafts, and local publications persist in browser storage.

## Artwork

`public/images/` contains the original generated PNG plates and optimized WebP versions used by the site. The visual system combines a coastal observatory hero, two six-part engraved illustration sheets, and four engraved creator portraits. Fonts are bundled locally with `@fontsource`.

## Prototype boundaries

The marketplace data, reviews, analytics, and prices are illustrative. Publishing and bookmarks stay in the current browser. There is no account service, payment processing, or live AI API.
