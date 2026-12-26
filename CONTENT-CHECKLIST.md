# Content checklist

What the school still needs to confirm, and where each answer goes. Until then
the website shows a dashed "To be confirmed" label and claims nothing.

## Decide first

| Question | Why it matters | Where |
|---|---|---|
| **Name:** "Milestone Junior Academy" or "Milestone Junior **Level Up** Academy"? | The website uses the first. The school's logo, uniform badge, banner and email address use the second. | `src/siteConfig.js` → `site.name` |
| **Address:** "1838 Raylands **Heritage**" or "1838 Raylands **Park Estate**"? | The gate banner and earlier website copy disagree. The site shows only "1838 Raylands, Gweru, Zimbabwe". | `src/siteConfig.js` → `address`, `mapUrl` |
| **Enquiry inbox** | Forms cannot deliver until this is set. Parents are told plainly that the message was not sent, and offered WhatsApp and phone. | `ENQUIRY_TO` in `wrangler.toml`, see `DEPLOYMENT.md` |
| **Photo consent** for every published photograph | The pictures show children. | `src/content/gallery.js` |

## Facts to supply

| Item | Where |
|---|---|
| Class names and ages (the gate banner says "Baby Class - Grade 2") | `src/content/academics.js` → `levels` |
| Activities running this year | `src/content/academics.js` → `activities` |
| Required admission documents | `src/content/admissions.js` → `requirements` |
| Leadership names, roles, photos | `src/content/school.js` → `leadership` |
| School hours | `src/siteConfig.js` → `hours` |
| Email `milestonejnrlevelupacademy@gmail.com`: is it monitored? | `src/siteConfig.js` → `email` |
| Social media pages | `src/siteConfig.js` → `social` |
| Term dates and events | `src/content/news.js` → `events` |
| Publication dates for the three articles | `src/content/news.js` → `published_at` |

## Wording to approve

All copy is proposed: tagline (`src/siteConfig.js`), vision, mission, values and
philosophy (`src/content/school.js`), learning stages (`src/content/academics.js`),
admission steps and FAQs (`src/content/admissions.js`), plus the page text in
`src/site/pages/`, and the privacy policy and terms (`src/site/pages/Simple.jsx`).

## Changing photographs

Originals are in `photography/`. Replace a file there, keeping its name, then run
`python3 scripts/optimise-photos.py`. It crops and resizes only.

## Official logo

The site uses a temporary typographic mark. To replace it, edit `Logo` in
`src/site/components/ui.jsx` and `public/favicon.svg`. The existing logo file is
`school-logo.webp`.

## At launch

1. Set `site.url` to the final domain in `src/siteConfig.js`. Canonical links,
   social previews, the sitemap and robots.txt all follow.
2. Set `site.searchable` to `true`. Until then every page asks search engines not
   to index it.
3. Send a real enquiry and confirm it arrives in the school's inbox.
