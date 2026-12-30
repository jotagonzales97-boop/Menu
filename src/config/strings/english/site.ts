import type { site } from '../site';
import type { Words } from './words';

export const siteEn: Words<typeof site> = {
  intro: { skip: 'Skip the intro' },
  loom: { yes: 'Yes', no: 'No' },
  nav: {
    label: 'Main',
    menu: 'Menu',
    left: [{ label: 'What to do' }, { label: 'Your trip' }, { label: 'Learn Spanish' }],
    right: [{ label: 'Lodging' }, { label: 'Café' }, { label: 'Add your business' }],
  },
  hero: {
    title: 'Tell us how many days,',
    accent: 'we tell you what to do',
    lead: 'Sucre is white, calm and walkable. We were born here: we tell you what to see, what to eat and where to sleep without noise.',
    primary: 'Plan my trip',
    secondary: 'Learn Spanish',
  },
  inn: {
    hush: 'Shhh… she is asleep',
    title: 'And then sleep,',
    accent: 'without noise',
    text: 'You are right in the centre, two blocks from the square, and inside you hear nothing. A small house with a terrace, to rest, study or look at the roofs.',
    points: ['Terrace with a view', 'Real silence', 'WiFi all over the house'],
    primary: 'See rooms',
    photo: 'The living room of the house',
    quote: { text: 'The room was large, the bed very comfortable and the breakfast with fresh fruit delicious. We will definitely come back.' },
  },
  merch: {
    kicker: 'Souvenirs from Sucre',
    title: 'Take',
    accent: 'the chinchilla with you',
    text: 'The brand travels too: clothes, small objects and details with the Me Gusta Sucre chinchilla. Touch one to see it up close.',
    prev: 'Previous',
    next: 'Next',
    close: 'Close',
    items: [
      { top: 'T-SHIRT', bottom: 'BLACK', left: ['From behind', 'The letters of the brand, big and red, so you are spotted from afar.'], right: ['In front', 'And on the chest, a small embroidered chinchilla: quiet and true to the logo.'] },
      { top: 'THE CHINCHILLA', bottom: 'ON THE CHEST', left: ['One embroidery', 'Red on black, nothing else.'], right: ['For every day', 'For a walk, for class or for a coffee in the courtyard.'] },
      { top: 'THE SEAL', bottom: 'ON THE SLEEVE', left: ['The signature', 'The chinchilla and the letters MGS in a red square.'], right: ['A detail', 'Small, you find it when you look closely.'] },
      { top: 'CAP', bottom: 'RED', left: ['The face', 'The chinchilla in geometric profile, black on red.'], right: ['For the sun', 'A curved peak for the long days of Andean light.'] },
      { top: 'FIT', bottom: 'MGS', left: ['From behind', 'The letters MGS over the strap of the cap.'], right: ['Your size', 'Adjustable strap with a buckle.'] },
      { top: 'BADGE', bottom: 'FOR YOUR BAG', left: ['Always with you', 'The round seal with the chinchilla in the middle.'], right: ['On your backpack', 'Pinned to the strap, it goes where you go.'] },
      { top: 'NOTEBOOK', bottom: 'SPIRAL', left: ['To take notes', 'Black cover with the big chinchilla in red.'], right: ['Your chronicles', 'A place to keep what you discover in Sucre.'] },
      { top: 'PIN', bottom: 'ENAMEL', left: ['Metal and enamel', 'Silver edge, bright red and black.'], right: ['On your jacket', 'A small souvenir that stays with you.'] },
      { top: 'PEN', bottom: 'BLACK', left: ['To sign', 'Black body with silver details.'], right: ['With the seal', 'The chinchilla and the letters MGS in red.'] },
    ],
  },
  footer: {
    about: 'We are from Sucre and we like to show it: what to see, what to eat, where to sleep and where to learn Spanish.',
    explore: 'Explore',
    links: [{ label: 'What to do in Sucre' }, { label: 'Plan your trip' }, { label: 'The Kitchen' }, { label: 'Chronicles' }, { label: 'Learn Spanish' }, { label: 'Lodging' }, { label: 'Café' }, { label: 'Catalogue' }, { label: 'List your business' }],
    demo: { title: 'Try the panels (demo)', business: 'Business demo', admin: 'Admin demo', till: 'Cashier demo' },
    team: 'Team panel',
    find: 'Find us',
    rights: '© 2026 Me Gusta Sucre. All rights reserved.',
  },
};
