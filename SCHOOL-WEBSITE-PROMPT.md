# Prompt for a new school website

How to use it:

1. Make a new, separate copy of this project for the new school.
2. Fill in Part 1. Leave a line empty if you do not know. Never guess.
3. Start a new Claude Code session on the copy, attach the school's logo and
   photographs, and paste everything below the line.

---

Build a complete, live-ready website for the school described in Part 1, using
this project as the skeleton. It currently holds another school's website. Keep
how it works. Replace everything that belongs to the old school, and give the
new school its own look.

## Part 1. The school

- Full school name, exactly as it should appear:
- Short name:
- Motto or tagline:
- Type and ages (nursery, primary, secondary, boarding…):
- Town, country and time zone:
- Address:
- Phone:
- WhatsApp number for enquiries, with country code:
- Email:
- School hours:
- Classes or grades offered:
- Curriculum and subjects:
- Activities and sports:
- How to apply, and what documents are needed:
- Fees (or "ask the school"):
- Main colour and second colour (or "take them from the logo"):
- Three words for how the school should feel:
- One thing that makes this school different:
- Social media links:
- Web address, if there is one:
- Have parents agreed to photographs of their children being online? (yes / no)
- May Google list the website? (yes / not yet)

## Part 2. Rules that must not be broken

1. Do not invent anything: no history, results, numbers of pupils, awards,
   facilities, staff names, quotes, dates or accreditation.
2. If something is missing, leave it out neatly or offer a "Ask the school"
   WhatsApp link. Never show "to be added" or "coming soon". Give me a list of
   what is missing at the end.
3. Use only the school's own photographs. No stock photographs and no
   AI-made children. Crop, resize and compress only. Never alter faces,
   uniforms or skin tones, or stretch a picture.
4. Never put a child's name or personal details beside a photograph. If parents
   have not agreed to photographs, stop and tell me before using any.
5. No fake buttons. Everything that looks clickable must work.
6. No passwords, keys or tokens in the code or in chat.
7. Do not publish to the live website until I say yes.

## Part 3. The design

It should look like a website a school paid a professional studio for, not a
template.

- **Its own identity.** Build the colours, type and small details from this
  school's logo, uniform and place. Do not reuse the old school's purple, lilac
  and gold, its milestone shapes or its wording. Two schools side by side should
  not look like the same website in different colours: change the opening, the
  type, the order of the home page and at least two section layouts.
- **Opening.** A full-screen, cinematic opening on the home page with the best
  real photograph, a short headline, and one main button.
- **One continuous feel.** The mood of the opening carries on down the page. No
  section should drop back to a plain template look.
- **Variety.** Sections have different layouts and rhythm. Avoid rows of
  identical cards, glass effects, gradients everywhere and tiny labels above
  every heading.
- **Type.** One characterful heading typeface with one very readable text
  typeface, stored in the project.
- **Light and dark themes**, both designed properly, with a switch.
- **Movement** that is calm and has a purpose: sections arriving, page changes,
  a full-screen menu. Turn it off for people who ask for less motion.
- **Words.** Warm, plain and short, written to a parent.

## Part 4. Pages and features

- Home, Our School, Academics, Admissions, Campus Life, Gallery, Calendar,
  News, Contact, Privacy, Terms and a helpful "page not found". Leave out a page
  if the school has nothing true to put on it.
- Admissions and contact forms that open WhatsApp with the message written out.
- A floating WhatsApp button that never covers other buttons.
- Gallery with filters and a full-screen view.
- Calendar with a month view, filters and a clear list.
- **Staff editing on the website itself:** sign-in, edit buttons on the pages,
  save, preview, publish, photo upload and change password. No separate admin
  site. Sanity stores the content; only the server holds the key.
- Good search results and link previews, and it can be added to a phone's home
  screen.

## Part 5. What to change in the skeleton

- `src/siteConfig.js`: name, tagline, contact details, web address.
- `src/content/`: all words, news, gallery and photo list. Start with no events.
- `src/site/styles/tokens.css`: colours and type for both themes. Then
  `hero.css`, `home.css` and `pages.css` for the new layouts.
- `src/site/pages/` and `src/site/components/`: wording and layouts, including
  the pages whose text mentions the old school.
- `public/`: logo, icons, `manifest.webmanifest`, link preview picture, all
  photographs. `scripts/optimise-photos.py` prepares photographs.
- `public/sw.js`: a new cache name.
- `worker/phase1.js` and `wrangler.toml`: a new project name and email.
- `src/content/cms.js`: the time zone used for "today", and the starting dates.
- `downloads/`, `admin*`, `parent*`, `login*`, `src/admin-portal`,
  `src/supabase`, `supabase/` and `migrations/` are old, unused work. Do not
  build on them. Tell me before removing them.
- Update the tests to match the new school.

When finished, search the whole project and the built website for the old
school's name, phone numbers, email, address, web address and pictures. The
new website must contain none of them.

**Separate accounts.** This school needs its own code repository, its own
Cloudflare project, its own Sanity project and its own staff password. Never
connect it to another school's. Follow `EDITING.md` for the steps and guide me
through them one at a time, in simple language, as I may be on a phone.

## Part 6. Check before you say it is done

- Every page, link, button and form works, with no errors.
- It looks right from a small phone (320 px) to a large screen, in both themes,
  in Chrome, Firefox and Safari's engine.
- Accessibility checks are clean, and everything works with a keyboard.
- On a slow phone connection the main picture shows in about 3 seconds or less,
  and nothing jumps while loading.
- Visitors cannot see or use any editing tools. The server refuses every change
  from anybody not signed in.
- All tests pass: `test:site`, `test:cms` and `test:password`.

Work in this order: read the project, look at the logo and photographs, tell me
the design idea in a few lines, build, check, then show me pictures of the
result on a phone and a computer. Ask me only for things you cannot find out
yourself. Tell me honestly what you could not test, and finish by asking whether
to publish.
