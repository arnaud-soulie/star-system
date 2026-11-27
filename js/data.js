/* Données orbitales réelles (époque J2000, éléments képlériens moyens).
   a : demi-grand axe (UA) · e : excentricité · T : période (jours)
   peri : longitude du périhélie (°) · L0 : longitude moyenne à J2000 (°) */
const PLANETS = [
  {
    name: "Mercure",
    a: 0.38710, e: 0.20563, T: 87.969, peri: 77.456, L0: 252.251,
    radiusKm: 2439.7, gravity: 3.7, color: "#b8b0a6", glow: "#8f8579",
    size: 3.2, type: "Planète tellurique",
    fact: "La plus petite planète et la plus rapide : elle boucle son orbite en seulement 88 jours à près de 47 km/s."
  },
  {
    name: "Vénus",
    a: 0.72333, e: 0.00677, T: 224.701, peri: 131.532, L0: 181.980,
    radiusKm: 6051.8, gravity: 8.87, color: "#f2c879", glow: "#e0a53f",
    size: 5.4, type: "Planète tellurique",
    fact: "L'étoile du berger. Son effet de serre extrême en fait la planète la plus chaude : 465 °C en surface."
  },
  {
    name: "Terre",
    a: 1.00000, e: 0.01671, T: 365.256, peri: 102.947, L0: 100.464,
    radiusKm: 6371.0, gravity: 9.81, color: "#5aa9ff", glow: "#2e7bff",
    size: 5.7, type: "Planète tellurique",
    fact: "Le seul monde connu à abriter la vie. Elle parcourt 940 millions de km autour du Soleil chaque année."
  },
  {
    name: "Mars",
    a: 1.52368, e: 0.09340, T: 686.980, peri: 336.041, L0: 355.453,
    radiusKm: 3389.5, gravity: 3.71, color: "#e2724a", glow: "#c74b22",
    size: 4.2, type: "Planète tellurique",
    fact: "La planète rouge abrite le plus grand volcan du système solaire : Olympus Mons, 22 km d'altitude."
  },
  {
    name: "Jupiter",
    a: 5.20260, e: 0.04849, T: 4332.589, peri: 14.754, L0: 34.404,
    radiusKm: 69911, gravity: 24.79, color: "#e8b98a", glow: "#c98d52",
    size: 11.5, type: "Géante gazeuse",
    fact: "Plus massive que toutes les autres planètes réunies. Sa Grande Tache Rouge est une tempête plus large que la Terre."
  },
  {
    name: "Saturne",
    a: 9.55491, e: 0.05551, T: 10759.22, peri: 92.432, L0: 49.944,
    radiusKm: 58232, gravity: 10.44, color: "#f0d9a0", glow: "#d8b96a",
    size: 9.8, ring: true, type: "Géante gazeuse",
    fact: "Ses anneaux de glace s'étendent sur 280 000 km mais ne mesurent que quelques dizaines de mètres d'épaisseur."
  },
  {
    name: "Uranus",
    a: 19.21845, e: 0.04630, T: 30685.4, peri: 170.964, L0: 313.232,
    radiusKm: 25362, gravity: 8.87, color: "#8fe3e8", glow: "#4fc3d9",
    size: 7.2, type: "Géante de glaces",
    fact: "Elle roule sur son orbite : son axe est incliné à 98°, probablement suite à une collision géante."
  },
  {
    name: "Neptune",
    a: 30.11039, e: 0.00899, T: 60189.0, peri: 44.971, L0: 304.880,
    radiusKm: 24622, gravity: 11.15, color: "#4b6ef5", glow: "#2a3fd4",
    size: 7.0, type: "Géante de glaces",
    fact: "Les vents y soufflent à 2 100 km/h, les plus violents du système solaire. Une année y dure 165 ans terrestres."
  }
];

const SUN = {
  name: "Soleil",
  radiusKm: 696340, gravity: 274,
  fact: "99,86 % de la masse du système solaire. Chaque seconde, il convertit 4 millions de tonnes de matière en énergie."
};

/* Ceinture d'astéroïdes : bandes semi-aléatoires entre Mars et Jupiter */
const ASTEROIDS = (() => {
  const list = [];
  let seed = 42;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const a = 2.1 + rand() * 1.2;
    const e = rand() * 0.12;
    const phase = rand() * Math.PI * 2;
    const peri = rand() * Math.PI * 2;
    const n = 2 * Math.PI / (365.256 * Math.pow(a, 1.5));
    list.push({ a, e, phase, peri, n, alpha: 0.25 + rand() * 0.5 });
  }
  return list;
})();
