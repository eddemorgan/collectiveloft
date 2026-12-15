// The home page carousel, "What people are making right now".
//
// Requirement R6.2: images on the live site are members' work shown with
// their WRITTEN permission, or licensed. Never invented or AI-made work
// presented as a member's. So the carousel shows only what is listed here,
// and nothing is listed until the member has said yes in writing.
//
// To add a piece:
//   1. Get the member's written permission (an email is fine) and keep it.
//   2. Put the image in /public/featured/ (about 900px square, under 300 KB).
//   3. Add an entry below with the date the permission was given.
//
// {
//   memberId:   'uuid from profiles.id',  // "Say hello" opens /hellos?with=
//   discipline: 'Film & Video',
//   project:    'Short film, in the edit',
//   lookingFor: 'a composer',
//   image:      '/featured/short-film.jpg',
//   alt:        'A still from the short film: two figures on a night street',
//   permission: '2026-12-20',             // date of the written yes
// }
//
// Members can also give this yes themselves on their profile (C23); those
// pieces arrive from /api/featured-work once Collective Loft picks them
// (the home_features table). Until there are at least four real pieces in
// all, production hides the section. Staging and
// local development show the mockup's labelled placeholders instead, so the
// layout can be reviewed. See app/components/WorkCarousel.js.

export const FEATURED_WORK = []

// The mockup's placeholders (Round 2, mockup B). Never shown in production.
export const PLACEHOLDER_WORK = [
  { discipline: 'Film & Video',       project: 'Short film, in the edit',    lookingFor: 'a composer',               label: 'Placeholder: film still',     bg: 'linear-gradient(135deg,#3b4a5a 0%,#1f2933 55%,#a8743a 120%)' },
  { discipline: 'Music & Audio',      project: 'Debut EP, four tracks',      lookingFor: 'a music video director',   label: 'Placeholder: studio session', bg: 'linear-gradient(160deg,#6b3a2e 0%,#2a1a16 60%,#c9a84c 130%)' },
  { discipline: 'Design & Brand',     project: 'Brand for a coffee roaster', lookingFor: 'a product photographer',   label: 'Placeholder: brand board',    bg: 'linear-gradient(120deg,#d9cdb4 0%,#b98d5a 60%,#5b4632 120%)' },
  { discipline: 'Writing & Content',  project: 'Graphic novel script',       lookingFor: 'an illustrator',           label: 'Placeholder: page spread',    bg: 'linear-gradient(150deg,#e8e1d3 0%,#9aa3a0 70%,#3d4744 130%)' },
  { discipline: 'Art & Craft',        project: 'Stoneware collection',       lookingFor: 'a web designer',           label: 'Placeholder: ceramics',       bg: 'linear-gradient(140deg,#c7b199 0%,#8a6a52 60%,#3e2f25 120%)' },
]
