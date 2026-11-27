# Système Solaire — Simulation 2D

Simulation interactive du système solaire en 2D, en temps accéléré, avec les
orbites képlériennes réelles des huit planètes.

![Technos](https://img.shields.io/badge/stack-HTML%20%2B%20CSS%20%2B%20JS%20vanilla-7c6cff)

## Lancer

Aucune dépendance, aucun build :

```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

(ou simplement ouvrir `index.html` dans un navigateur)

## Physique

- **Orbites képlériennes réelles** : éléments orbitaux moyens à l'époque J2000
  (demi-grand axe, excentricité, période, longitude du périhélie, longitude
  moyenne initiale).
- **Équation de Kepler** `M = E − e·sin E` résolue par Newton-Raphson, puis
  conversion en anomalie vraie : les planètes accélèrent au périhélie et
  ralentissent à l'aphélie (2ᵉ loi de Kepler).
- **Vitesses orbitales physiquement correctes** (ex. Terre ≈ 30 km/s,
  Neptune ≈ 5,4 km/s), dérivées analytiquement de l'état orbital.
- Positions à la date du jour au chargement, horloge de simulation intégrée.

## Fonctionnalités

- Temps accéléré réglable en continu (0,1 j/s → 100 ans/s) + presets
  (1 j/s, 1 mois/s, 1 an/s, 10 ans/s)
- Inversion du temps, pause (touche `Espace`)
- Zoom molette, déplacement au glisser, recentrage
- Compression radiale (option « échelle réelle ») pour rendre les orbites
  externes lisibles
- Ceinture d'astéroïdes, traînées orbitales, étoiles scintillantes
- Panneau de détails par planète : distance, vitesse, période, rayon,
  excentricité, gravité + anecdote

## Structure

```
index.html        Page et HUD
css/style.css     Thème sombre, glassmorphism, animations
js/data.js        Éléments orbitaux J2000 + données planétaires
js/kepler.js      Solveur de Kepler et conversions temps/date
js/main.js        Moteur de rendu canvas, caméra, contrôles, HUD
```
