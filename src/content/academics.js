/* Academic information. Class range and activities are taken from the
   "Why choose us?" banner the school prints and hangs at its gate.

   LEVELS: when the school confirms its classes, fill in `levels` on each stage,
   e.g. levels: [{ name: 'Class name', ages: 'Ages x to y' }]. While the list is
   empty the website leaves the classes out. */

export const classRange = 'Baby Class to Grade 2';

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

// [name, sentence, icon]. Icons live in src/site/components/Icon.jsx.
export const activities = [
  ['Computers', 'A first, confident hello to the screen, the mouse and the keyboard.', 'computers'],
  ['Robotics', 'Making things move, and working out why they did.', 'robotics'],
  ['Music', 'Singing, rhythm and the pleasure of making a sound together.', 'music'],
  ['Foreign languages', 'New words and greetings, while young ears are listening.', 'languages'],
  ['Golf', 'A small club, a steady swing and a good deal of patience.', 'golf'],
  ['Excursions', 'Learning that starts beyond the school gate.', 'excursions'],
];

// Shown with the activities under "Why choose Milestone" on the home page.
export const strengths = [
  ['Dedicated staff', 'Patient adults who stay close while children find their feet, and who are as pleased as anyone when they do.', 'staff'],
  ...activities,
  ['Healthy meals', 'Good food, eaten together, so that children have energy to learn.', 'meals'],
  ['Potty training', 'Patient, unhurried help for our youngest children.', 'care'],
];
