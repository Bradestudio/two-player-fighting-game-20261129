// The two fighters: their names, colours, silhouettes and move names. Everything
// here is original — Kira the ember fox and Sora the storm heron, invented for this
// game. The renderer reads these definitions to draw each fighter; the world reads
// their move data to resolve blows. A fighter's special move has its own name and
// projectile colour, so the two specials read differently on screen.

export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8641f',
    bodyDark: '#a83c10',
    belly: '#ffd9a0',
    accent: '#ff5340',
    glow: '#ffb347',
    // A stocky fox: short legs, a big bushy tail, pointed ears.
    build: 'fox',
    moves: {
      jab: { name: 'Ember Jab', verb: 'jabs' },
      kick: { name: 'Tail Sweep', verb: 'sweeps' },
      special: { name: 'Foxfire Bolt', verb: 'hurls foxfire' },
    },
    projectileColor: '#ff7a2a',
    projectileName: 'foxfire',
    taunt: 'The shrine burns for me!',
  },
  {
    id: 'sora',
    name: 'SORA',
    title: 'the Storm Heron',
    body: '#1fa8a0',
    bodyDark: '#0f6a66',
    belly: '#c8f2ec',
    accent: '#3fd2ff',
    glow: '#7fe8ff',
    // A tall heron: long legs, a swept crest, a beak and folded wings.
    build: 'heron',
    moves: {
      jab: { name: 'Beak Peck', verb: 'pecks' },
      kick: { name: 'Wing Slash', verb: 'slashes' },
      special: { name: 'Gale Feather', verb: 'casts a gale feather' },
    },
    projectileColor: '#3fd2ff',
    projectileName: 'gale feather',
    taunt: 'The wind answers only me!',
  },
];

/** The fighter definitions in the order the title screen shows them. */
export function fighterDef(index) {
  return FIGHTERS[index % FIGHTERS.length];
}
