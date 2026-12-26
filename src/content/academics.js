/* Academic information.

   LEVELS: when the school confirms its classes, fill in `levels` on each stage,
   e.g. levels: [{ name: 'Class name', ages: 'Ages x to y' }]. While the list is
   empty the website shows "Class names to be confirmed" and claims nothing. */

export const stages = [
  {
    id: 'settling-in',
    name: 'Settling in',
    summary: 'First routines, first friendships and the confidence to spend a day away from home.',
    focus: ['Feeling safe and at ease', 'Listening, talking and singing', 'Moving, climbing and using small hands', 'Playing alongside others'],
    levels: [],
  },
  {
    id: 'finding-out',
    name: 'Finding out',
    summary: 'Sounds, numbers, stories and a great many questions, explored through play and guided activities.',
    focus: ['Sounds, stories and early reading', 'Counting, sorting and patterns', 'Drawing, making and pretending', 'Sharing ideas in a group'],
    levels: [],
  },
  {
    id: 'moving-up',
    name: 'Moving up',
    summary: 'Reading, writing and number become tools that children can use for themselves.',
    focus: ['Reading for meaning and pleasure', 'Writing with a purpose', 'Working with numbers', 'Taking responsibility for their work'],
    levels: [],
  },
];

export const approach = [
  ['We watch first', 'A teacher who notices what a child can do already knows where to begin.'],
  ['We show and share', 'New ideas are introduced together, with real objects, stories and conversation.'],
  ['Children have a go', 'They practise, explore and talk it through, with help close by.'],
  ['We look back', 'We notice what has changed, tell the child, and choose the next step.'],
];

export const environment = [
  ['Indoors', 'Calm spaces for listening, reading, making and working together.'],
  ['Outdoors', 'Room to run, climb and take turns. Play is part of learning at this age.'],
  ['With people', 'Familiar adults and friendly faces, so that children feel they belong.'],
];

// List activities here once the school confirms what is running this year, e.g.
// ['Music', 'One sentence about it.']. (The gate banner in the school's photos
// mentions several, but it is undated, so none are published yet.)
export const activities = [];
