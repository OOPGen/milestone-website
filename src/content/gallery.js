/* Gallery photographs. `photo` is a name from photos.json (see
   scripts/optimise-photos.py). Captions describe the scene only: never add a
   child's name or other personal details.
   Once staff save anything on the website, the gallery lives in Sanity and
   this list is no longer read (see cms.js). */

export const categories = [
  ['all', 'All photographs'],
  ['uniform', 'In uniform'],
  ['outdoors', 'Outdoors'],
  ['team', 'Our team'],
];

export const gallery = [
  { photo: 'pupils-tracksuits', tags: ['uniform', 'outdoors'], alt: 'A large group of pupils in grey and purple tracksuits, smiling and waving outside the school', caption: 'All together in tracksuits' },
  { photo: 'playground', tags: ['outdoors'], alt: 'A pupil in a burgundy blazer on the playground, with friends climbing behind', caption: 'On the playground' },
  { photo: 'pupils-blazers', tags: ['uniform'], alt: 'Eight pupils in burgundy blazers, some in matching hats, posing at the school entrance', caption: 'Blazers and hats' },
  { photo: 'pupils-jerseys', tags: ['uniform'], alt: 'Pupils in grey jerseys with purple trim standing in two rows outside the school', caption: 'Grey jerseys, purple stripes' },
  { photo: 'team-navy', tags: ['team'], alt: 'Four members of staff in navy shirts outside the school', caption: 'Members of the school team' },
  { photo: 'pupils-jackets', tags: ['uniform', 'outdoors'], alt: 'Pupils in padded school jackets and tartan skirts outside the school', caption: 'Wrapped up warm' },
  { photo: 'team-red', tags: ['team'], alt: 'Four members of staff in red blouses at the school entrance', caption: 'At the school entrance' },
  { photo: 'pupils-jerseys-2', tags: ['uniform'], alt: 'Pupils in grey school jerseys making peace signs for the camera', caption: 'Peace signs all round' },
];
