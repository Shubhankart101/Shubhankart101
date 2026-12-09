// What each background colleague wears in each city. The same person walks the same route, but
// New York is a 2020s tech office (hoodies, jeans, sneakers, paper coffee cups, smartphones) and
// Moscow is a 1980s ministry (grey suits and ties, cardigans and skirts, fur hats, tea glasses,
// paper folders and newspapers, no phones in hand).
const SNEAKER = '#ecebe6'
const LEATHER = '#241a14'

const NYC = {
  alex: { shirtColor: '#2c7a7b', pantsColor: '#3b5578', skinColor: '#d49e78', hairColor: '#231c18', hairStyle: 'short', glasses: true, propType: 'clipboard', hood: true, shoeColor: SNEAKER },
  maya: { shirtColor: '#d49538', pantsColor: '#243046', skinColor: '#8d5a3b', hairColor: '#1b1715', hairStyle: 'ponytail', silhouette: 'feminine', skirt: true, propType: 'coffee', jacketColor: '#efe8da', shoeColor: SNEAKER },
  priya: { shirtColor: '#c25943', pantsColor: '#2d333d', skinColor: '#b87852', hairColor: '#191618', hairStyle: 'bob', silhouette: 'feminine', glasses: true, propType: 'phone', shoeColor: '#2a2a2e' },
  marcus: { shirtColor: '#1d1f24', pantsColor: '#46618a', skinColor: '#5c3a26', hairColor: '#120e0c', hairStyle: 'short', facialHair: 'beard', hat: 'cap', hatColor: '#1e3a8a', propType: 'coffee', shoeColor: SNEAKER },
  jen: { shirtColor: '#7aa6c2', pantsColor: '#1f232a', skinColor: '#f0c8a8', hairColor: '#c99a4b', hairStyle: 'bun', silhouette: 'feminine', propType: 'phone', jacketColor: '#26282d', shoeColor: '#2a2a2e' },
  diego: { shirtColor: '#8b9a6b', pantsColor: '#4b5f86', skinColor: '#c08a5f', hairColor: '#2a1d15', hairStyle: 'short', facialHair: 'beard', hat: 'beanie', hatColor: '#b8402f', propType: 'mug', shoeColor: SNEAKER },
  kenji: { shirtColor: '#f2f0ea', pantsColor: '#2b2f36', skinColor: '#e3bb92', hairColor: '#111', hairStyle: 'short', glasses: true, propType: 'phone', jacketColor: '#3a3f48', shoeColor: SNEAKER },
  neighbor: { shirtColor: '#5c7659', pantsColor: '#2d333d', skinColor: '#e2b494', hairColor: '#3d2b1f', headset: true, propType: 'coffee', hood: true },
  lateEngineer: { shirtColor: '#2b3a55', pantsColor: '#3b5578', skinColor: '#dcb08e', hairColor: '#30241c', hairStyle: 'short', glasses: true, propType: 'phone', hood: true, shoeColor: SNEAKER },
  lateElena: { shirtColor: '#7b3e6b', pantsColor: '#1f232a', skinColor: '#e2b494', hairColor: '#2c1d18', hairStyle: 'bun', silhouette: 'feminine', skirt: true, propType: 'coffee', jacketColor: '#1f232a' },
  neighbor2: { shirtColor: '#3f5f8a', pantsColor: '#2d333d', skinColor: '#a9744f', hairColor: '#15110f', hairStyle: 'short', glasses: true, headset: true, hood: true },
  sofia: { shirtColor: '#b8445a', pantsColor: '#2b3140', skinColor: '#c58d66', hairColor: '#1a1210', hairStyle: 'bob', silhouette: 'feminine', jacketColor: '#d7d2c6', shoeColor: SNEAKER },
  omar: { shirtColor: '#2f3b4a', pantsColor: '#3b5578', skinColor: '#8a5a3a', hairColor: '#120e0c', hairStyle: 'short', facialHair: 'beard', hood: true, shoeColor: SNEAKER },
  lena: { shirtColor: '#5e8a74', pantsColor: '#2d333d', skinColor: '#f0c8a8', hairColor: '#7a4a2a', hairStyle: 'ponytail', silhouette: 'feminine', glasses: true, jacketColor: '#26282d', shoeColor: '#2a2a2e' },
  ravi: { shirtColor: '#e8e4d8', pantsColor: '#222831', skinColor: '#b07a50', hairColor: '#17120f', hairStyle: 'short', jacketColor: '#4a4f5a', tieColor: '#2a4a7a', shoeColor: '#2a2a2e' },
  nina: { shirtColor: '#d9a441', pantsColor: '#3a3f4c', skinColor: '#e3bb92', hairColor: '#2a1a14', hairStyle: 'bun', silhouette: 'feminine', propType: 'clipboard', hood: true, shoeColor: SNEAKER },
}

const MOSCOW = {
  alex: { shirtColor: '#e8e4d8', jacketColor: '#5b5e63', tieColor: '#7a1c1c', pantsColor: '#4a4d52', skinColor: '#ecc6a6', hairColor: '#4a3626', hairStyle: 'short', glasses: true, facialHair: 'mustache', propType: 'folder', shoeColor: LEATHER, badgeColor: '#c8102e' },
  maya: { shirtColor: '#efe6d6', jacketColor: '#7a4a3a', pantsColor: '#3e3a36', skinColor: '#f0cdb0', hairColor: '#7a4b2a', hairStyle: 'bun', silhouette: 'feminine', skirt: true, propType: 'tea', shoeColor: LEATHER, badgeColor: '#c8102e' },
  priya: { shirtColor: '#e9e2cf', jacketColor: '#2f4a3a', pantsColor: '#2f4a3a', skinColor: '#eac3a2', hairColor: '#d8b06a', hairStyle: 'bob', silhouette: 'feminine', skirt: true, glasses: true, propType: 'folder', shoeColor: LEATHER, badgeColor: '#c8102e' },
  marcus: { shirtColor: '#dcd8cc', jacketColor: '#3d3a34', tieColor: '#2d3b5a', pantsColor: '#3d3a34', skinColor: '#e6bd9c', hairColor: '#3a2c22', hairStyle: 'short', facialHair: 'mustache', hat: 'ushanka', hatColor: '#4a3a2c', propType: 'newspaper', shoeColor: LEATHER },
  jen: { shirtColor: '#f1ebdf', jacketColor: '#8a2a2a', pantsColor: '#2e2a28', skinColor: '#f2d0b4', hairColor: '#5a2e1c', hairStyle: 'bob', silhouette: 'feminine', skirt: true, propType: 'tea', shoeColor: LEATHER, badgeColor: '#c8102e' },
  diego: { shirtColor: '#d6d2c4', jacketColor: '#4f5448', tieColor: '#5a3a1a', pantsColor: '#4f5448', skinColor: '#e8c09f', hairColor: '#8a8a86', hairStyle: 'short', glasses: true, facialHair: 'beard', propType: 'tea', shoeColor: LEATHER },
  kenji: { shirtColor: '#e3ded0', jacketColor: '#2a3140', tieColor: '#8a1a1a', pantsColor: '#2a3140', skinColor: '#ecc8a8', hairColor: '#2c2018', hairStyle: 'short', propType: 'folder', hat: 'fedora', hatColor: '#2a2622', shoeColor: LEATHER, badgeColor: '#c8102e' },
  neighbor: { shirtColor: '#e6e0d0', jacketColor: '#5a5248', tieColor: '#4a1e1e', pantsColor: '#3a3530', skinColor: '#e8c2a2', hairColor: '#5a4636', glasses: true, facialHair: 'mustache', propType: 'tea' },
  lateEngineer: { shirtColor: '#d9d4c6', jacketColor: '#3a3d44', tieColor: '#3a2020', pantsColor: '#3a3d44', skinColor: '#e6c0a0', hairColor: '#3a2c22', hairStyle: 'short', glasses: true, propType: 'newspaper', hat: 'ushanka', hatColor: '#3a2e24', shoeColor: LEATHER },
  lateElena: { shirtColor: '#efe6d6', jacketColor: '#4a3a5a', pantsColor: '#2e2a28', skinColor: '#f0cdb0', hairColor: '#3a2418', hairStyle: 'bun', silhouette: 'feminine', skirt: true, propType: 'tea', shoeColor: LEATHER },
  neighbor2: { shirtColor: '#d8d2c2', jacketColor: '#46484c', tieColor: '#2c3a2c', pantsColor: '#3a3d44', skinColor: '#e4bc9a', hairColor: '#8a8680', hairStyle: 'short', glasses: true, propType: 'tea' },
  sofia: { shirtColor: '#efe6d6', jacketColor: '#6a2a3a', pantsColor: '#2e2a28', skinColor: '#f2d0b4', hairColor: '#8a5a2a', hairStyle: 'bun', silhouette: 'feminine', skirt: true, badgeColor: '#c8102e', shoeColor: LEATHER },
  omar: { shirtColor: '#e3ded0', jacketColor: '#3a3a36', tieColor: '#6a1a1a', pantsColor: '#3a3a36', skinColor: '#e6bd9c', hairColor: '#2c2018', hairStyle: 'short', facialHair: 'mustache', hat: 'ushanka', hatColor: '#3a2e24', shoeColor: LEATHER },
  lena: { shirtColor: '#e9e2cf', jacketColor: '#3a5a4a', pantsColor: '#3a5a4a', skinColor: '#eac3a2', hairColor: '#4a3020', hairStyle: 'bob', silhouette: 'feminine', skirt: true, glasses: true, badgeColor: '#c8102e', shoeColor: LEATHER },
  ravi: { shirtColor: '#dcd8cc', jacketColor: '#2a3140', tieColor: '#3a2a5a', pantsColor: '#2a3140', skinColor: '#ecc8a8', hairColor: '#6a5a4a', hairStyle: 'short', hat: 'fedora', hatColor: '#2a2622', facialHair: 'mustache', shoeColor: LEATHER },
  nina: { shirtColor: '#f1ebdf', jacketColor: '#7a4a3a', pantsColor: '#3e3a36', skinColor: '#f0cdb0', hairColor: '#d8b06a', hairStyle: 'bob', silhouette: 'feminine', skirt: true, propType: 'folder', badgeColor: '#c8102e', shoeColor: LEATHER },
}

export const CROWD_IDS = Object.keys(NYC)

export function crowdLook(city, id) {
  return (city === 'moscow' ? MOSCOW : NYC)[id]
}
