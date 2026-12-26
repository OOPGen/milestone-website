/* News and events.

   Field names follow the `news_posts` and `calendar_events` tables already
   defined in supabase/migrations, so these arrays can later be replaced by a
   database query without changing any page.

   published_at: 'YYYY-MM-DD'. While null, the site shows "Date to be added". */

export const posts = [
  {
    slug: 'new-website',
    category: 'School news',
    title: 'A new home online for Milestone',
    summary: 'Our new website brings admissions, school life and news together in one place for families.',
    photo: 'team-red',
    published_at: null,
    body: [
      'Welcome to the new Milestone Junior Level Up Academy website. We wanted a place where families can get to know the school, see real pictures of our pupils and find out how to reach us.',
      'You can read about how we think about learning, look through the gallery and send an admissions enquiry from your phone.',
      'Some details are still being confirmed with the school office, including class names, term dates and fees. Where something is not final, we say so on the page. If you need an answer before then, please send us a message.',
    ],
  },
  {
    slug: 'how-to-enquire',
    category: 'Notice',
    title: 'Thinking about Milestone? Here is how to enquire',
    summary: 'Three ways to contact the school about a place, and what to tell us.',
    photo: null,
    published_at: null,
    body: [
      'If you are considering Milestone Junior Level Up Academy for your child, the easiest first step is a short message.',
      'You can use the enquiry form on the Admissions page, chat to us on WhatsApp or call the school. It helps if you tell us your child’s age and when you hope they might start.',
      'An enquiry does not commit you to anything. The school office will reply with what is available and suggest a time to visit.',
    ],
  },
  {
    slug: 'the-milestone-uniform',
    category: 'School life',
    title: 'Grey, purple and proud: the Milestone uniform',
    summary: 'A closer look at the colours our pupils wear, from the striped jersey to the burgundy blazer.',
    photo: 'pupils-jerseys',
    published_at: null,
    body: [
      'You can spot a Milestone pupil by the stripe. Our grey jerseys carry a double line of purple at the neck and cuffs, and the same purple turns up on the knitted hats and along the sides of the tracksuit.',
      'Then there is the blazer: a deep burgundy with the school badge on the pocket and a flash of tartan on the trim.',
      'The stripe is also the idea behind this website. Look for it at the edges of the page.',
      'For the official uniform list and where to buy each item, please ask the school office.',
    ],
  },
];

// { title, summary, start_date: 'YYYY-MM-DD', end_date, category }
export const events = [];

export const getPosts = () =>
  [...posts].sort((a, b) => (b.published_at || '').localeCompare(a.published_at || ''));
export const getPost = slug => posts.find(p => p.slug === slug);
export const getEvents = () => [...events].sort((a, b) => a.start_date.localeCompare(b.start_date));

export const formatDate = iso =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
