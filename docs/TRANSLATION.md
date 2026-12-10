# Amharic (አማርኛ) version

Visitors pick a language from the switcher at the far right of the navbar. Each language is always
written in its own script, **English** and **አማርኛ**, with its flag, so people can find their language
whichever mode the site is in. The choice is stored in the `buna-lang` cookie for a year.

## How it works

English stays the source language in the code. Pages are not rewritten one by one. When Amharic is
selected:

1. The server renders `<html lang="am">` and loads **Noto Sans Ethiopic**. Because of `unicode-range`,
   the font only downloads when Ethiopic text is on screen.
2. `PageTranslator` (`src/components/i18n/page-translator.tsx`) walks the page's text and its
   `placeholder` / `title` / `aria-label` / `alt` attributes and replaces them in place. It keeps
   translating through client navigation, dialogs and live updates using a `MutationObserver`.
3. It looks for each string in this order:
   1. **Glossary** (`src/lib/i18n/glossary.ts`): hand-written Amharic for navigation, buttons and
      common labels. This always wins. Have a native speaker review it.
   2. **Browser cache**: localStorage, refreshed daily.
   3. **`POST /api/translate`**: checks `public.site_translations` (migration 0074). Only strings
      that have never been seen go to a machine-translation provider. The result is stored, so each
      string is translated **once for the whole site**, not once per visitor.
4. While step 3 runs on first paint, the page is hidden for at most ~1s, so English doesn't flash.
   It always reveals within 2s, even if scripts fail.

Staff correct translations at **/admin/translations** (Admin → Administration → Translations).
A saved correction is marked *reviewed* and machine translation never overwrites it. Visitors see
the change within a day.

## Providers (all have free options)

| Provider | Env vars | Free allowance | Notes |
|---|---|---|---|
| Google Cloud Translation v2 | `GOOGLE_TRANSLATE_API_KEY` | ~500k chars/month (monthly credit) | Best mainstream Amharic quality. Recommended. |
| Microsoft Azure AI Translator | `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION` | 2M chars/month (F0 tier) | Good Amharic. Largest free tier. |
| Google keyless endpoint | none | unofficial, rate limited | Default fallback so it works on day one. Add a key before real traffic. |

`TRANSLATE_PROVIDER=auto` tries the configured keyed providers first and then the keyless one.
Because results are cached in Supabase, a site of Buna's size uses a few hundred thousand characters
**once**, then almost nothing, so it stays inside the free tiers.

Setup:

- **Google:** Cloud console → enable "Cloud Translation API" → Credentials → API key. Restrict the
  key to that API.
- **Azure:** Portal → Create "Translator" → pricing tier F0 → copy Key 1 and the Location/Region.

Add the variables in Vercel → Settings → Environment Variables and redeploy. Apply migration
`0074_site_translations.sql` (`supabase db push`).

Other options considered: Lesan AI (Ethiopian-built, very good Amharic, commercial API, worth
evaluating later as a provider), Meta NLLB-200 (open model with Amharic, self-hosted or Hugging Face),
and LibreTranslate (no good Amharic model). Adding a provider means one function in
`src/lib/i18n/providers.ts`.

## Rules for page code

- Add `translate="no"` to anything that must stay exactly as written, such as brand marks, code and
  usernames. The logo already has it, and so does the admin translations page.
- Text inside `code`, `pre`, `textarea`, inputs and content-editable areas is never touched.
- Numbers, links, emails, slugs, acronyms (`USD`, `MVP`) and text that is already Amharic are skipped.
- For the best results, keep a sentence in **one** text node. `Hello <b>world</b>` is translated as two
  pieces. Headlines split across `<span>`s are the main place the wording can feel choppy, so fix
  those in the admin page or simplify the markup.
- New core UI words belong in the glossary.
