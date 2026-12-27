/* Copy about the school. PROPOSED wording: the school should read and approve
   it. Nothing here states history, results or accreditation. */

export const hero = {
  eyebrow: ['Learn', 'Grow', 'Excel'],
  // One list per line; each entry is [words, style].
  headline: [
    [['Where Little Minds']],
    [['Grow', 'hero-grow'], ['Into']],
    [['Great', 'hero-bold'], ['Futures.', 'hero-gold']],
  ],
  text: 'At Milestone Junior Level Up Academy, we nurture curiosity, build confidence and inspire young minds to achieve their dreams.',
  cta: { label: 'Discover Our School', href: '/about' },
  // The first photograph is the main one. `name` comes from photos.json (see
  // scripts/optimise-photos.py); x, y and mobileX say which part stays in view.
  photos: [
    { name: 'pupils-jackets', x: '100%', y: '100%', mobileX: '74%', alt: 'Milestone pupils in padded school jackets and tartan skirts, waving and making peace signs' },
    { name: 'pupils-blazers', x: '60%', y: '100%', mobileX: '62%', alt: 'Milestone pupils in burgundy blazers and school hats, posing for the camera' },
    { name: 'pupils-tracksuits', x: '100%', y: '60%', mobileX: '55%', alt: 'Milestone pupils in grey and purple tracksuits, smiling together' },
  ],
};

export const intro = {
  heading: 'A junior school that starts with the child',
  body: [
    'Milestone Junior Level Up Academy is a school for young children in Gweru, Zimbabwe. Our purpose is to nurture each child’s potential and give them strong foundations for a lifetime of learning.',
    'Children learn best when they feel safe, noticed and a little bit curious. That belief shapes how we want every school day to feel.',
  ],
  philosophy:
    'First a child feels at home. Then they start asking questions. Everything else we teach is built on those two things.',
};

export const vision =
  'A school where every child is known, enjoys learning and leaves ready for whatever comes next.';
export const mission =
  'To nurture children’s potential, develop their confidence and build strong foundations for lifelong learning, in a welcoming place that families trust.';

// Used on the homepage ("We want every child to be…").
export const hopes = [
  ['Curious', 'Asking why, trying things out and enjoying the discovery as much as the answer.'],
  ['Noticed', 'Taught as an individual, with their own pace, strengths and way of seeing things.'],
  ['Confident', 'Willing to speak up, have a go and try again when it doesn’t work first time.'],
  ['Supported', 'Guided by patient adults who encourage effort and celebrate progress.'],
  ['Welcome', 'Greeted warmly, along with their family, from the first visit onwards.'],
  ['Growing', 'Learning to be kind, responsible and proud of who they are becoming.'],
];

export const values = [
  ['Kindness', 'We look after one another, in the classroom and on the playground.'],
  ['Curiosity', 'We treat a good question as the beginning of good learning.'],
  ['Courage', 'We try new things, and we see mistakes as part of getting better.'],
  ['Respect', 'We listen, take turns and value what makes each person different.'],
  ['Pride', 'We care about our work, our school and the uniform we wear.'],
];

export const philosophy = [
  ['Learning by doing', 'Young children understand the world by handling it, talking about it and playing in it. Ideas come first through experience, then on paper.'],
  ['One step, then the next', 'Every child reaches their milestones at their own time. We build on what a child can already do, so that each new step feels possible.'],
  ['Home and school together', 'Parents know their children best. We want families to feel able to ask, share and take part.'],
];

// Add { name, role, photo, bio } objects once details and photo consent are
// supplied. While empty, the About page leaves the list out.
export const leadership = [];
