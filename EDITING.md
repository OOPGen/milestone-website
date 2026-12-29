# Editing the website

Staff change news, dates and photographs on the website itself. There is no
separate admin site.

## Everyday use

1. Open the website, go to the bottom of any page and choose **Staff sign in**.
2. A bar appears along the bottom, and **Edit**, **Delete** and **Add** buttons
   appear on the Calendar, News, Gallery and home pages.
3. In the form choose:
   - **Save for later**: kept, but visitors cannot see it.
   - **Preview**: saves it and shows it on the page. Only you can see it.
   - **Publish**: visitors see it, normally within a minute.
4. **As a visitor** in the bar shows the page as everybody else sees it.
5. **Publish (3)** lists everything that is waiting. Each change can be undone.
6. **Account > Change password** in the bar sets a new password. Everybody else is
   signed out and needs the new one.
7. Sign out when you finish on a shared computer. You are signed out after 8 hours.

Please never write a child's name in a caption, description or story without
permission.

## Setting it up (once)

**1. Sanity**, which stores the content and photographs
- Create a free account and a project at sanity.io/manage, with a dataset
  called `production`.
- Copy the **Project ID**.
- Under API > Tokens, add a token with **Editor** permission and copy it.

**2. Cloudflare**, which runs the website
- Open the Worker `milestone-website` > Settings > Variables and Secrets.
- Add these four, each with the type **Secret**:

| Name | Value |
| --- | --- |
| `SANITY_PROJECT_ID` | the Project ID |
| `SANITY_TOKEN` | the Editor token |
| `ADMIN_EMAIL` | the email staff will sign in with |
| `ADMIN_PASSWORD` | a long password, at least 12 characters, used nowhere else |

Never put these in the code, an email or a chat. Until all four are set, the
website works as usual and staff sign-in says it is not switched on.

The first save copies the stories and photographs already on the site into Sanity,
so those can be edited too.

**When somebody leaves**: change the password on the website.

**If the password is forgotten**: set a new `ADMIN_PASSWORD` in Cloudflare and choose
Deploy. It replaces the one chosen on the website and signs everybody out. Use one
you have not used here before: putting back the same value changes nothing.

## For developers

- `src/content/cms.js`: what can be edited, and the checks. Used by both sides.
- `worker/cms/`: sign-in (`session.js`), the chosen password (`password.js`, a hash in
  a Durable Object), staff actions (`admin.js`), Sanity
  (`sanity.js`), and drawing pages with published content (`public.js`).
- `src/site/staff/`: the editing tools. Visitors never download them.
- There is one shared staff account; changes are not recorded per person.
- The pictures that came with the site also exist as files in `public/img`.
  Deleting one in the gallery removes it from the pages, not that file.
  Uploaded pictures are deleted from Sanity once nothing uses them.
- If Sanity cannot be reached, visitors get the last published content.
- Tests: `npm run build:phase1 && npm run test:cms` (uses a stand-in for Sanity).
