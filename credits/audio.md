## Musique, ambiances et bruitages

Les cinq fichiers du jeu résident dans `public/assets/audio/` et totalisent environ 3,30 Mo. Ils fonctionnent hors ligne dès que le projet est servi localement. Les liens externes ne servent qu’à la documentation et à la reconstruction facultative des sons.

Les 30 enregistrements sources sont sous [CC0 1.0 universel](https://creativecommons.org/publicdomain/zero/1.0/deed.fr). Aucune attribution n’est obligatoire. Les noms et les liens ci-dessous permettent de retrouver les enregistrements. Le [manifeste](scripts/audio/sources.json) donne l’URL exacte et le SHA-256 de chaque fichier utilisé, y compris les 24 échantillons de l’orchestre.

| Source et auteur | Emplacement dans le jeu | Adaptation |
|---|---|---|
| [VS Chamber Orchestra 2, Community Edition](https://github.com/sgossner/VSCO-2-CE), enregistrements de Sam Gossner et Simon Dalzell, découpe par Elan Hickler / Soundemote, [licence du dépôt](https://github.com/sgossner/VSCO-2-CE/blob/master/LICENSE) | `aurore.mp3`, `fuite.mp3`, `echos.wav` | Cordes, flûte, cor, harpe, marimba, tambours, percussions en bois, gong, cloche et hochets. Découpe, transposition, orchestration, panoramique, réverbération, traitement dynamique et bouclage. |
| [Bako National Park, Borneo Island, Rain Forest Ambience daytime](https://freesound.org/people/gladkiy/sounds/333225/), gladkiy | `canopee.mp3` | Extrait de la prise de son diurne du 1er octobre 2013, filtrage, souffle de vent synthétisé et fondu circulaire de 28 s. |
| [Hidden waterfall](https://freesound.org/people/BassmanJourney/sounds/632107/), BassmanJourney | `chutes.mp3` | Extrait stéréo, filtrage, vent et boucle de 9 s. |
| [Footsteps - Stone, Rock, Concrete, Cement](https://freesound.org/people/SecureSubset/sounds/813622/), SecureSubset | `echos.wav` | Trois pas sur dalle, impacts, impulsion et réception. |
| [Footsteps_sneakers on wood](https://freesound.org/people/speedygonzo/sounds/235718/), speedygonzo | `echos.wav` | Trois appuis sur le bois pour les ponts. |
| [01-20 Footsteps, sneakers on dry leaves](https://freesound.org/people/SpliceSound/sounds/218305/), SpliceSound | `echos.wav` | Trois appuis dans les feuilles sèches et frottement de glissade. |
| [Didgeridoo Monster Roar](https://freesound.org/people/Noxdl/sounds/204912/), Noxdl | `echos.wav` | Rugissement en trois couches transposées, filtrées et doublées d’un gong. |

**Créations du projet.** « L’éveil du soleil » est une partition originale en ré, de 24 mesures à 12/8. La ligne mélodique et les percussions de poursuite durent chacune 48 s. Elles partagent la même horloge dans `src/audio.ts`. Le jeu module le niveau et la vitesse des deux pistes selon la course. Les tintements de collecte, souffles, transitions et résonances sont composés ou synthétisés pour le jeu. Les apports originaux sont fournis avec le projet, sans condition d’attribution supplémentaire.

**Reconstruction facultative.** Depuis la racine du projet, exécuter les commandes suivantes avec Python 3, NumPy, SciPy et FFmpeg incluant libmp3lame. La première commande télécharge et vérifie les sources dans `audio-sources/`. Les deux suivantes régénèrent les fichiers joués. Seules les sorties finales sont nécessaires dans le navigateur.

```sh
python3 scripts/audio/sources.py
python3 scripts/audio/score.py
python3 scripts/audio/foley.py
```

**Test indépendant.** Après `npm install`, exécuter `node scripts/audio/check.mjs` avec Chromium installé. La variable `CHROMIUM` peut indiquer son chemin. Ce test Playwright vérifie l’activation après clic, le décodage, la durée des pistes, l’émission effective d’un signal et le mode muet. Il ne valide pas la qualité subjective sur haut-parleurs.
