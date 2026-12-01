# Marketing images, badges and social previews

One renderer (`src/lib/marketing/`) produces every picture Buna uses to promote itself and the companies on it:

| Use | URL | Where it appears |
| --- | --- | --- |
| SEO / social link preview | `format=card` | `og:image` and `twitter:image` on every published startup and launch page, the JSON-LD `image`, and the image sitemap |
| Share frames ("STARTUPS ON BUNA", "LAUNCHED ON BUNA") | `format=square`, `story`, `card` | **Download Marketing Image** button on startup and launch pages |
| Embeddable website badge | `format=badge` | The "Website badge" tab (HTML and Markdown snippets) |

## URL contract (public: websites embed it, never rename or remove parameters)

```
/api/marketing/{startups|launches}/{slug}?format=card|square|story|badge&lang=en|am&theme=green|light|dark[&download=1]
```

- Defaults: `format=card`, `lang=en`, `theme=green`.
- Unknown values or parameters return **400** (keeps the CDN cache-key space finite). Unknown or non-public items return **404**.
- Only **published, non-demo** startups, and **published or scheduled, non-demo** launches, are rendered. Scheduled launches say "LAUNCHING ON BUNA" with the date.
- Normal responses are CDN-cacheable (1 h browser, 1 day edge, stale-while-revalidate 7 days), so an edit shows up within a day. `download=1` sends `Content-Disposition: attachment` and is not cached.
- Renders are rate limited per IP (60/min) through the existing Postgres limiter. Only cache misses reach it.

## What an image may show

Only public profile facts: name, tagline, logo, category, stage, city/country, founded year, "Verified by Buna", and (launches) vote count and launch date. **Never** revenue, funding, metrics or anything with a visibility setting. The allowed fields are the `MarketingData` type, and a unit test pins its exact key list.

Logos are fetched **only from Buna's own Supabase public storage** (`logo_url` may technically be any https URL, so anything else is ignored), size-capped, and normalised to PNG with `sharp` (WebP uploads are common and cannot be drawn directly). If a logo is missing or unreadable the image draws a monogram.

## Embed backlinks

The snippets link to `/{kind}/{slug}?utm_source=buna_badge&utm_campaign=embed` as a normal, followable link, so each embed is a backlink and shows up in Platform Analytics attribution. Captions use `utm_source=buna_share&utm_campaign=caption`.

## Languages and wording

All on-image words are in `src/lib/marketing/copy.ts` (English and Amharic). **Have a native Amharic speaker review that file**; it is the only place to change wording. Amharic frames use Latin digits and Gregorian dates on purpose, and country names come from ICU (`Intl.DisplayNames`). Categories and user-entered text stay as written.

## Fonts

Static `.woff` files in `src/assets/fonts` (Inter and Noto Sans Ethiopic, SIL OFL licences included). The renderer needs static fonts, not the site's variable woff2. `next.config.mjs` lists the folder in `outputFileTracingIncludes` so serverless deploys ship them.

## Tests

`npm test` renders every template (format × language × theme, with and without logo, long names) with the real fonts. To write the PNGs somewhere to look at them: `MARKETING_SAMPLES_DIR=/tmp/samples npx vitest run src/lib/marketing`.

## Ideas not built yet

- Image for the ecosystem page and founder profiles, with the same renderer.
- Track `utm_source=buna_badge` conversions on the analytics dashboard.
- A second "weekly top launches" frame for Buna's own social accounts.
