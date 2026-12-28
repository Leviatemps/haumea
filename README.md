# Hauméa

[Jouer en ligne](https://leviatemps.github.io/haumea/) · Clavier et écran tactile

Une course traverse une seule fois les Rapides, la Mine de cristal et le Volcan. L’ordre des expéditions change entre deux parties, sauf si vous fixez la graine avec le paramètre `seed`. Si vous choisissez un départ direct, la suite de l’itinéraire tient compte du lieu déjà traversé. Chaque grande traversée, y compris le pont ou la tyrolienne, la liane, la corniche et le lac, apparaît une seule fois.

Sur le parcours classique, la piste se resserre dès 33 m puis de 78 à 105 m. Suivez les pièces et les bordures dorées. Les deux branches de la fourche comportent des passages étroits. Entre les deux ravins, la voie sûre change de côté selon la partie. Revenez au centre pour la sortie et le sommet du looping.

Les passages courts mesurent 15 m et les longues passerelles 27 m. Dans la mine, suivez le rail qui continue. Sur le volcan, les dalles se réduisent à une voie. Sur le lac et dans les rapides, passez entre les murets dorés. Après les expéditions, les lignes droites de 240 m alternent entre deux et trois passages sur des voies différentes, espacés de 96 m au minimum.

Chaque course commence avec trois cœurs. Sautez au-dessus de la brèche à 106 m pour ouvrir le sanctuaire secret. Les kilomètres entiers se franchissent sans combat ni poursuite automatique. Les duels sont facultatifs. Dans **Univers**, choisissez le Serpent ancestral, le Golem de pierre, le Dragon volcanique ou le Léviathan pour vous entraîner. Dix attaques esquivées rapportent 3 000 points.

![Iskar aux portes de la cité](screenshots/menu.jpg)

Iskar emporte le cœur solaire de la cité. Le gardien à plumes se réveille. Suivez les pièces jusqu’au pont, sautez au-dessus du vide et suivez la flèche au premier virage.

Le jeu est un endless runner 3D en français. Il fonctionne côté navigateur avec Three.js r180, WebGPU ou WebGL 2, TypeScript strict, Vite et Web Audio. Il n’exige ni compte, ni clé, ni abonnement. Les ressources et les polices sont locales. Privilégiez un navigateur récent avec l’accélération graphique activée.

## Fluidité sur téléphone

Dans **Paramètres**, laissez **Fluidité et résolution auto** activé pour adapter le rendu pendant la course. Sur un écran 120 Hz, si le jeu alterne souvent entre des images de 8 et 17 ms, il vise une image toutes les deux actualisations pour stabiliser la cadence. Une pause ou une nouvelle partie relance la mesure. La vitesse du personnage reste identique.

Le mode **Haute définition mobile** privilégie la netteté. Si les ralentissements persistent, **Priorité fluidité** réduit les effets et la résolution de départ. Le filtrage des décors hors champ fonctionne dans les deux modes.

## Démarrer avec les sources

Installer Node.js 22.12 ou plus récent et npm. Le projet a été vérifié avec Node.js 24.22.3. Depuis le répertoire qui contient `package.json`, exécuter les commandes suivantes.

```sh
npm install
npm run dev
```

Ouvrir l’URL locale indiquée par Vite, généralement [localhost:5173](http://localhost:5173/). `npm ci` permet de réinstaller les versions exactes du verrou. Blender, Python et les téléchargements de modèles sont facultatifs. Les actifs prêts à jouer sont inclus.

Pour générer le dossier statique `dist/` et tester la version de production, utiliser les deux commandes suivantes.

```sh
npm run build
npm run preview
```

L’adresse par défaut est [localhost:4173](http://localhost:4173/). Pour servir directement l’archive de production, la décompresser, entrer dans le dossier contenant `index.html` et exécuter `python3 -m http.server 4173 --bind 127.0.0.1`. La page doit passer par un serveur HTTP local ou HTTPS, car les chargements de modèles et de modules ne fonctionnent pas par double-clic en `file://`. L’hébergeur doit servir `.wasm` en `application/wasm`. Un téléphone qui accède à une adresse IP locale en HTTP peut se limiter à WebGL 2.

## Jouer

Cliquez sur **Jouer** ou appuyez sur **Entrée**. Le personnage court seul. Suivez l’arc des pièces dorées. Une double flèche orientée vers le bas sur une branche ou une porte signale une glissade. Les rochers et les colonnes exigent un changement de voie. À l’approche d’un virage, l’indication en haut de l’écran prend la priorité sur ce changement de voie.

| Action | Clavier | Écran tactile |
|---|---|---|
| Aller à gauche ou à droite | ← ou Q ou A, → ou D | Balayer vers le côté voulu |
| Choisir un chemin | ← ou → à la bifurcation | Toucher le chemin ou balayer dans sa direction |
| Prendre un virage | ← ou → dans la direction affichée | Balayer dans le sens indiqué |
| Sauter | ↑, Z, W ou Espace | Balayer vers le haut |
| Double saut | Appuyer à nouveau sur ↑ ou Espace en vol | Balayer vers le haut une deuxième fois |
| 360° en sautant | ↑ ou Espace avec ← ou → | Toucher Sauter et une direction ensemble |
| Glisser | ↓ ou S | Balayer vers le bas |
| Rouler | ↓ pendant le saut ou à nouveau pendant une glissade | Même geste vers le bas |
| Pause et reprise | Échap | Bouton pause puis Reprendre |
| Recommencer | R | Rejouer ou Recommencer |
| Son et plein écran | M et F | Icônes du menu si prises en charge |
| Diagnostic | F3 | Clavier nécessaire |

Les 144 premiers mètres enseignent les gestes. L’ordre des sauts et glissades varie selon la partie. À 130 m, choisissez entre un bouclier et le doublement du score. Suivez la flèche pour prendre la première courbe à 168 m.

### Les deux chemins du ravin

En mode **Classique**, la bifurcation apparaît à 192 m. Vous avez 30 m pour faire votre choix ou changer d’avis. Sans commande, le personnage prend à gauche.

| Direction | Chemin | Gestes et récompenses |
|---|---|---|
| ← | Ruines du soleil | Glissez sous la herse, changez de voie pour éviter le balancier et sautez par-dessus le rouleau. Revenez au centre pour récupérer le bouclier. |
| → | Pont des nuages | Les planches cèdent derrière vous. Sautez les deux brèches de 6 m et le rouleau entre elles. Suivez la ligne de sept gemmes. |

Après la jonction, les **Montagnes russes** commencent à 432 m. Deux montées alternent avec deux plongeons. La vitesse augmente dans les descentes et diminue légèrement à la montée. Après les expéditions, un relief ondulé revient tous les trois tronçons. Les chevrons dorés indiquent les bords des deux ravins de 9 et 12 m. Sautez au signal. Le personnage allonge automatiquement son saut. Un saut raté coûte un seul cœur si vous êtes sans protection.

### De la corniche à la tyrolienne

À 624 m, montez les marches et suivez la ligne de pièces. De 636 à 708 m, le looping solaire vous entraîne automatiquement dans une boucle verticale complète. À 720 m, restez au centre de la corniche et sautez par-dessus les deux obstacles. À 816 m, la glissade commence automatiquement. Dévalez la pente pendant 48 m puis glissez encore 48 m sur le lac. Suivez les pièces et revenez au centre avant la sortie.

À 912 m, choisissez votre trajectoire. À gauche, sautez au signal pour franchir les planches qui s’effondrent. À droite, appuyez sur ↑ ou balayez vers le haut pour attraper la tyrolienne et récolter trois gemmes. Le pont est choisi par défaut. Plus loin, le même geste permet de saisir la liane. Le lâcher est automatique. Le bouton Commandes donne accès au défi des cimes (`?cimes=1`), dont le record est indépendant. Ce départ place la bifurcation à 48 m et la liane à 144 m.

### Les trois expéditions

Depuis le menu **Univers**, choisissez un départ puis touchez le grand bouton doré. Dans **Classique**, les expéditions commencent à 1 008 m, 1 344 m et 1 680 m. Par exemple, avec `?seed=1403`, vous parcourez la mine, le volcan puis les rapides. Chaque expédition dure 192 m. Les départs directs permettent de la découvrir dès le début de la course. Chaque mode possède son propre record local.

| Univers | Lien direct | Gestes |
|---|---|---|
| Mine de cristal | `?v=15&univers=mine` | Changez de rail devant les barrières. Sautez les rails brisés et baissez-vous sous les poutres. |
| Volcan | `?v=15&univers=volcan` | Sautez quand la dalle s’effondre et changez de voie pour éviter les rochers en fusion. |
| Rapides | `?v=15&univers=rapides` | Sautez sur les quatre tremplins pour survoler les cascades et les troncs. |

Les départs **Mine de cristal** et **Rapides** commencent par 18 m de course à pied. Le personnage saute à bord automatiquement, puis quitte le véhicule au quai suivant. Vous pouvez continuer à le diriger pendant les sauts. La caméra accompagne le mouvement. Les roues du wagonnet marquent les joints des rails et le radeau soulève des embruns.

Dans la seconde galerie de la mine, suivez les trois cristaux turquoise cerclés d’or. Restez sur la voie du premier cristal après la barrière, passez au centre sous la poutre, puis changez de côté pour le troisième. La série complète rapporte 500 points supplémentaires.

À la fin de chaque expédition, revenez au centre pour attraper la clé dorée. La salle suivante contient alors des gemmes sur 48 m. Sans clé, le parcours continue normalement.

Le gardien vous poursuit à mi-chemin de chaque kilomètre, à 500 m, 1 500 m, 2 500 m et ainsi de suite. La vitesse augmente temporairement de 8 % au maximum. Tenez 58 m pour obtenir 500 points, ou 1 500 points lors d’une chasse dorée. Après 600 m, davantage d’obstacles ferment deux voies à la fois.

### Au-delà des expéditions

La course se poursuit sur des tronçons de 288 m comprenant le virage d’entrée et 240 m de piste. Les gorges, les arcades, les jardins, les sources et les terrasses ont des reliefs et des obstacles générés à partir de la graine de la partie. Les décors peuvent partager des motifs. Le jeu ne relance jamais les expéditions ni un duel déjà terminé.

### Virages et poursuites

En mode Classique, les deux premières courbes sont automatiques. La piste descend de huit mètres entre 48 et 90 m. Les virages relevés mesurent 42 m et décrivent un quart de cercle. Le premier, à 168 m, s’incline à 42°. Le deuxième atteint 56° et le troisième 70°. Ensuite le dévers varie entre 56° et 70°. Suivez la flèche une seule fois. Le personnage se penche automatiquement. Désactivez **Caméra dynamique** pour garder l’horizon horizontal dans les virages. Une commande dès l’apparition de la flèche permet de garder de l’avance. Si vous attendez les 0,23 dernières secondes, le gardien se rapproche.

Un obstacle frôlé de justesse ou un choc absorbé par le bouclier peut aussi déclencher une poursuite. Tenez cinq secondes sans nouvelle erreur pour distancer le gardien. Chaque impact sans protection coûte un cœur. Le troisième met fin à la course.

Dans les réglages, désactivez **Caméra dynamique** pour réduire les mouvements. Le jeu tient compte de la préférence système de réduction des animations au premier lancement. Le réglage **Vibrations** apparaît sur les navigateurs compatibles.

### Vitesse et score

Le compteur indique la vitesse instantanée. La vitesse de base passe progressivement de 32 à 76 km/h sur les 2 400 premiers mètres. Le courant ajoute temporairement jusqu’à 14 % de vitesse sur le lac. Ajouter `?seed=1403` à l’URL pour rejouer le parcours des captures. La touche F3 indique la graine en cours.

Le score combine 5 points par mètre, 10 par pièce, 100 par gemme et 30 par bonus, avant application du multiplicateur. Tous les 15 objets, la série augmente le multiplicateur jusqu’à ×5. Une interruption de 2,35 s remet la série à zéro. Le score doublé permet d’atteindre ×10.

| Sceau | Effet |
|---|---|
| Aimant rouge | Attire les pièces des trois voies pendant 8 s |
| Bouclier bleu | Absorbe un impact pendant les 18 s suivantes |
| Éclair orange | Accélère de 18 % et protège pendant 4 s |
| ×2 violet | Double le score pendant 10 s |
| Étoile dorée | Rend invincible pendant 7 s |

La sauvegarde locale utilise `echo_best`, `echo_best_peaks`, `echo_best_mine`, `echo_best_volcano`, `echo_best_rapids` et `echo_options`. Si le navigateur refuse l’enregistrement, on peut continuer à jouer pendant la session. Le son démarre après un geste. Changer d’onglet met la course en pause.

## Rendu et réglages

- Le moteur sollicite un adaptateur WebGPU. En son absence ou avec certains adaptateurs logiciels de repli, il choisit WebGL 2. Ajouter `?gl` pour forcer cette voie. En cas de perte du périphérique WebGPU, la page tente de se recharger sous WebGL 2. La course interrompue est perdue.
- Les profils Basse, Moyenne, Haute et Ultra règlent la profondeur du décor, sa densité, les textures d’ombre et le plafond de densité de pixels. Les ombres, les effets lumineux, la résolution adaptative, le flou de vitesse, la musique, les bruitages et la sensibilité tactile sont indépendants. L’anticrénelage matériel du contexte est choisi au chargement.
- À partir du profil Moyen, l’environnement HDR éclaire les surfaces PBR. Le profil Bas simplifie les matériaux diffus et les plantes et conserve les teintes et les textures. Le profil Ultra ajoute un bloom lorsque les effets lumineux sont actifs. Le flou radial facultatif préserve le centre de la piste.
- Sur un moteur logiciel détecté, le premier démarrage privilégie le profil Bas sans ombres dynamiques. La résolution adaptative peut encore abaisser l’échelle. Un rendu logiciel sur deux cœurs ne suffit pas pour une course fluide. Voir [les mesures et les limites](PERFORMANCE.md).
- F3 indique le moteur effectivement choisi, la résolution, le profil, les images par seconde, le temps moyen par image, les triangles, les appels de rendu, les instances du parcours et les segments actifs. Le compteur de mémoire JavaScript dépend du navigateur. Les compteurs de géométries et textures ne mesurent pas la VRAM.

## Organisation

| Fichier ou dossier | Fonction |
|---|---|
| `src/main.ts`, `config.ts`, `input.ts` | Boucle, états, préférences et contrôles clavier ou tactiles |
| `src/sim.ts` et `src/sim/course.ts` | Simulation à 120 Hz, constantes `RULES`, génération par graine, collisions, inventaire et pilote de test |
| `src/hero.ts` | AnimationMixer, fondus interrompables, inclinaison, réception et foulard |
| `src/render/engine.ts`, `assets.ts` | WebGPURenderer, modèles, matériaux, ombres, gardien, lumière et caméra |
| `src/render/track.ts`, `layout.ts`, `terrain.ts`, `world.ts` | Virages, origine flottante, maillages, placement et réutilisation des instances |
| `src/render/light.ts`, `lens.ts`, `particles.ts`, `canopy.ts` | Shaders TSL, eau, rayons, flou, bloom, poussière, feuilles et papillons |
| `src/audio.ts` et `src/ui/` | Musique et ambiances Web Audio, interface, pictogrammes et styles |
| `public/assets/` | 15 GLB, textures, sonde HDR, décodeur Basis, polices, illustrations et sons |
| `scripts/` et `credits/` | Fabrication des ressources et provenance des fichiers |
| `tests/`, `reports/` et `screenshots/` | Tests, résultats mesurés et vues du jeu |

Chaque tronçon de 12 m repose sur des sections de chaussée de 3 m. Les virages décrivent des quarts de cercle de 24 m. La géométrie est construite autour d’une origine locale qui avance tous les 3 m, avec un paramétrage commun pour le placement, la caméra et les déplacements. La simulation mesure les distances le long de la piste, examine l’intervalle balayé à chaque pas et recycle les objets passés. Les terrains associent jungle, allées de temple, ponts, cascades, falaises, grottes, escaliers, pentes, corniches, lacs, bifurcations, ravins et traversées en liane.

## Vérifier et reproduire les résultats

```sh
npm test
npx playwright install chromium
npm run test:audio
npm run build
npm run test:transitions
npm run preview
```

Garder le serveur ouvert et lancer dans un autre terminal les tests souhaités. Définir `HOST` avec l’URL terminée par une barre oblique si le port est différent. `CHROMIUM` peut pointer sur un navigateur déjà présent, par exemple `/usr/bin/chromium`.

```sh
npm run test:browser
node tests/expeditions.mjs
node tests/transfers.mjs
node tests/mobile.mjs
node tests/rush.mjs
npm run test:live
npm run test:webgpu
npm run captures
```

- `tests/rush.mjs` couvre les courbes, le dévers, une poursuite, la disposition des bonus et les appels simulés aux vibrations en mode tactile.
- `tests/transfers.mjs` suit les embarquements et les sorties en portrait et en paysage, ainsi que la collecte des trois cristaux.
- `tests/expeditions.mjs` vérifie le sélecteur, les commandes tactiles des trois univers, les trésors et la première poursuite. `SHOTS` indique le dossier des captures. Pour tester un départ avec WebGPU, utilisez `UNIVERSE=mine`, `UNIVERSE=volcan` ou `UNIVERSE=rapides` avec `npm run test:webgpu`.
- `test:transitions` lance son propre serveur après la compilation. Il vérifie sur 46 images réparties sur 4 km que WebGL 2 ne crée aucun nouveau programme graphique en course. La durée de soumission affichée exclut l’attente du GPU. Seul un essai en temps réel sur le téléphone permet de mesurer sa fluidité.
- `test:browser` utilise des événements clavier et tactiles Chromium et une horloge contrôlée. Il couvre aussi les redémarrages et six minutes de simulation. `REPORT` permet d’écrire le relevé JSON.
- `test:live` utilise l’URL de jeu ordinaire, le clavier et la cadence réelle de l’onglet avec les réglages automatiques. `SAMPLES` règle le nombre d’intervalles. Les performances sont propres à la machine.
- `test:webgpu` cible le banc Chromium Linux avec Vulkan logiciel. Il lit la texture WebGPU avant présentation et vérifie qu’elle contient une image. Pour tester la voie de post-traitement sous Linux, utiliser `PROFILE=3 BLUR=1 OUTPUT=screenshots/webgpu-ultra.png npm run test:webgpu`. Ces options de test ne sont pas nécessaires pour jouer.
- `captures` enregistre les vues WebGL 2 dans `screenshots/`. Définir `SHOTS` pour conserver les captures livrées. Le pilote choisit seulement des entrées autorisées. Le mode `?qa` avance l’horloge sur commande et dessine les images demandées. Il abrège les mises à jour visuelles entre deux points éloignés. `?qa=live` conserve la boucle réelle. L’interface de test n’est pas exposée dans une partie normale.

## Atelier de création facultatif

Les fichiers distribués sont prêts à utiliser. Pour régénérer les ressources à partir des sources, travailler sur une copie avec Blender 4.3.2, Python 3.12, NumPy, Pillow, SciPy, curl, FFmpeg et Basis Universal 1.16.4. Les téléchargements initiaux exigent Internet. Les scripts écrivent sur les actifs du projet.

```sh
python3 scripts/materials.py .poly
python3 scripts/flora/grow.py .botanic
node scripts/flora/lod.mjs

mkdir -p .build/hero .build/props
(
  cd .build/hero
  python3 ../../scripts/hero/download.py
  python3 ../../scripts/hero/prepare.py
  blender -b --factory-startup --python-exit-code 1 -P ../../scripts/hero/dress.py
  python3 ../../scripts/hero/motion.py ../../public/assets/models/hero.glb
)
(
  cd .build/props
  python3 ../../scripts/props/fetch.py
  python3 ../../scripts/props/obstacles.py
  python3 ../../scripts/props/pickups.py
  python3 ../../scripts/props/guardian.py
)
```

Les commandes de fabrication des ruines et de la bande sonore figurent dans [ASSETS.md](ASSETS.md). Après la fabrication des ruines, exécuter `node scripts/ruins/distance.mjs` pour régénérer les maillages simplifiés des décors éloignés. La sonde HDR 1K provient directement de la fiche Rainforest Trail. L’archive contient les sorties de fabrication et les scripts, sans les caches de téléchargement, ni `node_modules`, ni fichiers de travail Blender. Le [journal de réalisation](PROGRESS.md) décrit les passes de contrôle.

## Périmètre et limites

L’objectif visuel est une aventure 3D stylisée, centrée sur la première traversée de la jungle et du temple. Les variantes réemploient les motifs de la cité. Le gardien intervient à distance fixe et réagit aux erreurs. Les roues ornent les portes mobiles, dont le passage se fait en glissant. Les planches du pont basculent et tombent selon leur position par rapport au joueur. Les débris ne provoquent pas de collisions secondaires. Les cascades longent le parcours. La brume et les rayons reposent sur des effets de transparence et un brouillard exponentiel. L’occlusion est intégrée aux matériaux, aux sommets et aux ombres de contact. L’occlusion écran, la profondeur de champ, la réfraction thermique, les oiseaux lointains et une simulation volumétrique complète restent hors de cette version.

La validation physique d’une grande quantité de parcours ne prouve pas que chaque joueur franchira chaque configuration. Des recouvrements ponctuels du feuillage ou des contacts approximatifs entre les pieds et les marches restent possibles. Le rendu et les gestes ont été testés sous Chromium Linux. Les appareils mobiles physiques, les autres navigateurs et les objectifs de 30 à 120 images par seconde sur GPU matériel restent à vérifier.
