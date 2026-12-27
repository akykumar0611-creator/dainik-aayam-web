# दैनिक आयाम (Dainik Aayam)

**A publication of Kalparyn Group** · `https://dainikaayam.com/`

Standalone, Hindi-only (Devanagari) primary-source editorial explainer publication built for **₹0/month** hosting on **GitHub + Cloudflare Workers (Static Assets)**.

## Structure
- `wrangler.toml` — Separate Cloudflare Worker (`name = "dainik-aayam-web"`)
- `public/index.html` — Broadsheet homepage with JSON-LD `WebSite` schema
- `public/articles/` — Original, in-depth Hindi explainers grounded in official primary sources
- `public/images/` — Photorealistic 16:9 editorial cover photos compressed to `1280×720` JPEG (`quality=82`)
- `public/about.html`, `editorial-policy.html`, `copyright.html`, `privacy.html`, `terms.html`, `contact.html` — 6 institutional & legal pages
- `public/robots.txt`, `public/sitemap.xml`, `public/favicon.svg` — SEO assets

## Local Preview
```bash
npx wrangler dev
```

## Deploy to Cloudflare Workers
1. Create a **separate GitHub repository** (e.g., `dainik-aayam-web`) and push this directory.
2. Deploy via `npx wrangler deploy` (or connect the GitHub repo in Cloudflare Dashboard → Workers & Pages).
3. Once verified live on `*.workers.dev`, detach `dainikaayam.com` from the old `dainik-aayam` Worker and attach it as a Custom Domain on `dainik-aayam-web`.

## Contact & Grievance
- **Owner & Grievance Officer:** Akhil Kumar · Owner & Editor
- **Location:** Rewari, Haryana, India
- **Email:** `contact@dainikaayam.com`
