export const TYPES_PT = {
  Normal: 'Normal', Fire: 'Fogo', Water: 'Água', Electric: 'Elétrico', Grass: 'Planta', Ice: 'Gelo',
  Fighting: 'Lutador', Poison: 'Venenoso', Ground: 'Terrestre', Flying: 'Voador', Psychic: 'Psíquico',
  Bug: 'Inseto', Rock: 'Pedra', Ghost: 'Fantasma', Dragon: 'Dragão', Dark: 'Sombrio', Steel: 'Aço', Fairy: 'Fada',
};

export const STATS_PT = ['PS', 'Ataque', 'Defesa', 'At. Esp.', 'Def. Esp.', 'Velocidade'];

export const GENS = [
  { label: 'Geração I', region: 'Kanto', last: 151 },
  { label: 'Geração II', region: 'Johto', last: 251 },
  { label: 'Geração III', region: 'Hoenn', last: 386 },
  { label: 'Geração IV', region: 'Sinnoh', last: 493 },
  { label: 'Geração V', region: 'Unova', last: 649 },
  { label: 'Geração VI', region: 'Kalos', last: 721 },
  { label: 'Geração VII', region: 'Alola', last: 809 },
];

export const genOf = (id) => GENS.findIndex((g) => id <= g.last) + 1 || GENS.length;

export const BALLS = {
  poke: 'Poké Bola',
  great: 'Grande Bola',
  ultra: 'Ultra Bola',
  master: 'Bola Mestra',
  safari: 'Bola Safári',
  net: 'Bola de Rede',
  dive: 'Bola de Mergulho',
  nest: 'Bola Ninho',
  repeat: 'Bola Repetida',
  timer: 'Bola Temporizada',
  luxury: 'Bola Luxo',
  premier: 'Bola Premier',
  dusk: 'Bola Crepúsculo',
  heal: 'Bola de Cura',
  quick: 'Bola Rápida',
  friend: 'Bola Amiga',
  other: 'Outra',
};
