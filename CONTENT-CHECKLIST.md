# Content checklist

What the school still needs to confirm, and where each answer goes. Until then
the website shows a dashed "To be confirmed" label and claims nothing.

## Decide first

| Question | Why it matters | Where |
|---|---|---|
| **Address:** "1838 Raylands **Heritage**" or "1838 Raylands **Park Estate**"? | The gate banner and earlier website copy disagree. The site shows only "1838 Raylands, Gweru, Zimbabwe". | `src/siteConfig.js` → `address`, `mapUrl` |
| **Email service key** | Enquiries go to `milestonejnrlevelupacademy@gmail.com`, but cannot be delivered until the key exists. Create the Resend account **with that same address**, because the temporary sender only delivers to its own account. Until then parents are told the message was not sent, and offered WhatsApp and phone. | `npx wrangler secret put RESEND_API_KEY` |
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

The website uses the school's own logo, prepared from `school-logo.webp` by
`python3 scripts/make-logo.py`. That file is a small picture whose slogan is cut
off at the right, so the slogan is left out. If the school has the designer's
original (SVG, PDF or a large PNG), please supply it.

## At launch

1. Set `site.url` to the final domain in `src/siteConfig.js`. Canonical links,
   social previews, the sitemap and robots.txt all follow.
2. Done: `site.searchable` is `true`. Set it to `false` to ask search engines not
   to index it.
3. Send a real enquiry and confirm it arrives in the school's inbox.
