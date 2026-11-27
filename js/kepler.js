/* Résolution de l'équation de Kepler : M = E − e·sin(E) (Newton-Raphson). */
function solveKepler(M, e) {
  let E = M;
  for (let i = 0; i < 8; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

/* Position héliocentrique (UA) et vitesse (km/s) d'une planète au jour julien t
   (jours écoulés depuis J2000). Retourne { x, y, r, v } en repère écliptique. */
function orbitalState(p, t) {
  const n = 2 * Math.PI / p.T;                      // moyen mouvement (rad/jour)
  const M = (p.L0 - p.peri) * DEG + n * t;          // anomalie moyenne
  const E = solveKepler(((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), p.e);
  const xa = p.a * (Math.cos(E) - p.e);
  const ya = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
  const w = p.peri * DEG;                            // longitude du périhélie
  const cosw = Math.cos(w), sinw = Math.sin(w);
  const x = xa * cosw - ya * sinw;
  const y = xa * sinw + ya * cosw;
  const r = Math.hypot(x, y);

  const dEdt = n / (1 - p.e * Math.cos(E));
  const xe = -p.a * Math.sin(E) * dEdt;
  const ye = p.a * Math.sqrt(1 - p.e * p.e) * Math.cos(E) * dEdt;
  const rdot = (x * xe + y * ye) / r;                // dérivée de r (UA/jour)
  const thetaDot = (x * ye - y * xe) / (r * r);      // rad/jour
  const v = Math.hypot(rdot, r * thetaDot) * AU_KM / 86400;

  return { x, y, r, v };
}

const DEG = Math.PI / 180;
const AU_KM = 149597870.7;

/* Conversion jour écoulé depuis J2000 -> date civile. */
const J2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
function daysToDate(days) {
  return new Date(J2000 + days * 86400000);
}
function dateToDays(date) {
  return (date.getTime() - J2000) / 86400000;
}
