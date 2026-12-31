# Hauméa · Origine des ressources

Les ressources du jeu sont stockées dans `public/assets/`. Après compilation, on les retrouve dans `dist/assets/`. Le chargement et le son ne font appel à aucun serveur tiers. Les références en ligne servent à vérifier les sources ou à reconstruire les éléments. Dans les tableaux, les chemins commençant par `models/`, `hdri/`, `textures/`, `ui/` ou `fonts/` partent de `public/assets/`.

Les actifs d’origine externe conservent leurs licences. Cette liste ne place pas le reste du projet sous une licence ouverte. Pour une redistribution de la version compilée, garder le répertoire `credits/` et ses notices avec le jeu.

## Iskar, l’explorateur

[Quaternius](https://quaternius.com) est l’auteur des trois collections Standard utilisées sous [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.fr). Attribution facultative. Les fichiers proviennent de la [copie archivée par NafisRayan](https://github.com/NafisRayan/Animate-Rigged-Humanoid-No-Blender/tree/5821923af517ac5fdc82505faa92a0d575fc1b1a). Les [URL de téléchargement](credits/quaternius-sources.txt) sont attachées à cette révision. Les licences d’origine sont conservées.

| Collection et preuve de licence | Adaptation dans `models/hero.glb` |
|---|---|
| [Universal Base Characters Standard](credits/License_Standard.txt) | Corps `Superhero_Male_FullBody`, cheveux `Hair_SimpleParted`, barbe `Hair_Beard` et textures associées. Chapeau, foulard, chemise, ceinture, gants, bottes, sac et insigne sculptés et ajustés dans Blender. Matières de tissu et de cuir générées localement. |
| [Universal Animation Library Standard](credits/UAL1_License.txt) et [Universal Animation Library 2 Standard](credits/UAL2_License.txt) | Sélection de 15 actions, transfert des rotations et de la translation du bassin, correction de la hauteur des contacts et suppression de l’avancement global. Le moteur gère les fondus, les appuis et les quatre os du foulard. |

Le modèle livré compte 33 241 triangles et 69 articulations. Les 15 clips sont conservés dans le fichier, dont certains réservés à l’extension du jeu. Les scripts sont `scripts/hero/download.py`, `prepare.py`, `dress.py` et `motion.py`. Aucun fichier de Mixamo ou de Sketchfab n’est distribué.

## Sol, éclairage, végétation et accessoires

Les liens renvoient à chaque fiche [Poly Haven](https://polyhaven.com/). Pour toutes les lignes de ce tableau, la [licence des ressources est CC0](https://polyhaven.com/license) avec attribution facultative. Auteurs relevés dans les métadonnées de l’API officielle. Les images du site et le contenu de ses pages ne font pas partie du jeu.

| Ressource et URL | Auteurs | Emplacement et transformation |
|---|---|---|
| [Monastery Stone Floor](https://polyhaven.com/a/monastery_stone_floor) | Amal Kumar | `textures/slate.ktx2`, `slate-n.jpg`, `slate-arm.jpg`. Dallage 2K compressé avec Basis Universal, mipmaps, normales et canaux de surface. |
| [Mossy Sandstone](https://polyhaven.com/a/mossy_sandstone) | Dimitrios Savva | `textures/wall*.jpg` et `models/obstacles.glb`. Grès des bordures, lampes, piliers et portes. Éclaircissement, redimensionnement et empaquetage des cartes. |
| [Mossy Cobblestone](https://polyhaven.com/a/mossy_cobblestone) | Sơn Nguyễn | `textures/moss*.jpg`. Assise sous les pierres du chemin, fusion de l’occlusion et de la rugosité. |
| [Cliff Side](https://polyhaven.com/a/cliff_side) | James Ray Cock, Jenelle van Heerden, Dario Barresi | `textures/cliff*.jpg`. Falaises, normales et perturbation des filets d’eau. |
| [Rough Wood](https://polyhaven.com/a/rough_wood) | Rob Tuytel | `textures/planks*.jpg`. Planches et montants du pont, UV adaptés aux lattes. |
| [Forest Ground 05](https://polyhaven.com/a/forest_ground_05) | Charlotte Baglioni | `textures/soil*.jpg`. Terre des talus, modulation de couleur par sommet. |
| [Rainforest Trail](https://polyhaven.com/a/rainforest_trail) | Dimitrios Savva, Jarod Guest | `hdri/rainforest_trail.hdr`. Panorama 1K conservé en HDR, filtré par le moteur pour la lumière indirecte et les reflets. |
| [Fern 02](https://polyhaven.com/a/fern_02) | Rob Tuytel, Rico Cilliers | `models/fern.glb`. Géométrie glTF réindexée, détourage des frondes, correction colorimétrique et normales réduites. |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | `models/plant.glb` et `models/vine.glb`. Découpe de feuilles avec leur masque, atlas avec nervures de bananier ou écorce. |
| [Island Tree 01](https://polyhaven.com/a/island_tree_01) | Rob Tuytel, Rico Cilliers | `models/tree.glb`. Feuillage détouré, retouché puis projeté sur la ramure du ceiba. |
| [Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark) | Charlotte Baglioni | `models/tree.glb` et `models/vine.glb`. Teinte d’écorce et résolution adaptées, atlas pour les lianes. |
| [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark) | Dimitrios Savva, Rico Cilliers | `models/palm.glb`. Normales et albédo de l’écorce sur le tronc annelé, mise à l’échelle. |
| [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01) | Kless Gyzen | `models/obstacles.glb`. Extraction de la roche 04 du relevé 2K, recadrage des cartes, recalage UV et renforcement de la mousse. |
| [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) | Rob Tuytel | `models/obstacles.glb`. Tronc, branchages et racines, réglage de la teinte et des normales. |

Les cartes `-n` utilisent les normales OpenGL. Dans `-arm`, le rouge porte l’occlusion, le vert la rugosité et le bleu la métallicité, nulle pour ces matériaux. Le fichier `scripts/materials.py` réalise ces conversions.

## Créations du projet

Les éléments suivants ont été conçus pour le jeu. Leurs sources sont les fichiers locaux indiqués. Les matériaux et bases repris de tiers sont identifiés dans les autres sections. La géométrie et les effets spécifiques au jeu n’imposent pas de mention d’un auteur externe supplémentaire.

| Production | Source et fichiers livrés |
|---|---|
| Canopée et sous-bois | `scripts/flora/grow.py` génère les ramures, les racines, les palmes, les lianes, les héliconias et les nervures. `models/flowers.glb` contient les héliconias originaux. `scripts/flora/lod.mjs` simplifie et compresse le ceiba, les palmiers, les bananiers et les fougères dans `models/flora_lod.glb`. Ce second niveau de détail réutilise les matériaux des modèles voisins. |
| Gardien à plumes | `scripts/props/guardian.py` et `mesh.py` produisent `models/guardian.glb`. Serpent ailé à masque doré, 15 828 triangles, neuf articulations et animation « Veille » des ailes, de la mâchoire et de la queue. |
| Accidents du parcours | `scripts/props/obstacles.py`, `fetch.py` et `mesh.py` produisent `models/obstacles.glb`. Sculpture du bois, poteaux brisés, plaques de jade, porte en mouvement et roues solaires, 29 151 triangles pour la bibliothèque. Vérification visuelle avec `scripts/props/review.py` dans Blender. |
| Sceaux | `scripts/props/pickups.py` produit `models/pickups.glb`. Sept types de médaillons avec pictogrammes, biseaux, gravure, patine et normales. |
| Surfaces et lumière | `src/render/terrain.ts`, `layout.ts` et `track.ts` façonnent la chaussée, les marches, les falaises, les berges et les cordages. `light.ts`, `assets.ts`, `particles.ts`, `canopy.ts` et `lens.ts` traitent l’eau, les effets optiques, le vent, les feuilles, les insectes et le post-traitement. |
| Interface | `ui/jade.svg`, `ui/sun.svg`, `src/ui/art.ts` et `style.css`. Emblème, icônes et bordures dessinés pour le jeu. `ui/arrival.jpg` provient d’une capture du jeu en développement, visible uniquement pendant le chargement. Les captures du dossier `screenshots/` proviennent des deux moteurs graphiques testés. |

## Architecture de la dynastie solaire

Les quatre modèles sont des créations originales réalisées pour *Hauméa*. Leurs sources sont les générateurs locaux dans `scripts/ruins`. Aucun modèle tiers ni aucune géométrie de Sketchfab ne sont inclus. La redistribution de la géométrie relève des conditions du projet, sans obligation d’attribution externe pour cette géométrie. Les licences des deux textures sources figurent ci-dessous.

| Modèle | Fichier dans `public/assets/models/` | Triangles | Détails |
|---|---|---:|---|
| Porte du soleil | `gate.glb` | 17 830 | Deux gardiens, contreforts, disques de jade, frises, lierre sculpté |
| Pilier votif | `pillar.glb` | 2 534 | Tambours biseautés, incrustations, couronnement, lierre |
| Idole de la pluie | `idol.glb` | 6 220 | Visage taillé, coiffe, yeux émissifs et pendentifs |
| Temple en terrasses | `temple.glb` | 12 852 | Neuf niveaux, escalier axial, sanctuaire et flèches |

### Textures et licences

| Source | Auteur | Licence et attribution | Modifications et emplacement |
|---|---|---|---|
| [Rock Boulder Cracked](https://polyhaven.com/a/rock_boulder_cracked) | Dimitrios Savva, photographie. Dario Barresi, traitement. | [CC0](https://polyhaven.com/license), attribution facultative | Pierre éclaircie, fissures accentuées, combinaison avec la mousse, création d’une patine pour le laiton. Cartes `pierre*.jpg`, `laiton.jpg` et `laiton_orm.jpg` |
| [Concrete Moss](https://polyhaven.com/a/concrete_moss) | Rob Tuytel | [CC0](https://polyhaven.com/license), attribution facultative | Masque de végétation, teinte du lichen, rugosité et perturbation de surface. Cartes `pierre*.jpg` et `laiton*.jpg` |

Les six cartes locales partagées sont dans `public/assets/models/ruins/`. La couleur de base est en sRGB. Les suffixes `_n` et `_orm` désignent respectivement les normales OpenGL et les canaux linéaires d’occlusion, de rugosité et de métallicité. Les quatre GLB référencent ce sous-dossier par des chemins relatifs.

### Reproduction des modèles

Depuis la racine du jeu, avec Blender 4.3.2, Python 3, Pillow, NumPy et les modules Node du projet installés. Seule la régénération des textures a besoin d’Internet. Les fichiers prêts à jouer sont livrés.

```sh
python scripts/ruins/textures.py .poly
blender -b --factory-startup --python-exit-code 1 --python scripts/ruins/forge.py
node scripts/ruins/pack.mjs
```

Le script Blender assemble les profils sculptés, projette les UV et précalcule une occlusion de proximité par lancer de rayons aux sommets. La dernière étape décode et vérifie la précision des attributs après compression Meshopt avec `meshoptimizer` 0.22.0. Les quatre modèles ont été chargés et inspectés dans une scène de contrôle Three.js avec GLTFLoader et MeshoptDecoder. L’export Blender de ces modèles ne requiert pas Draco.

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


## Typographies et code redistribué

| Ressource et auteur | Emplacement et modifications | Licence et mention |
|---|---|---|
| [Cinzel](https://github.com/NDISCOVER/Cinzel), The Cinzel Project Authors | `fonts/cinzel-latin-600-normal.woff2` et `fonts/cinzel-latin-800-normal.woff2`, fichiers latins inchangés du paquet [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/cinzel/v/5.3.1) | [SIL OFL 1.1](credits/cinzel-LICENSE.txt). Conserver le copyright et la licence. |
| [Montserrat](https://github.com/JulietaUla/Montserrat), The Montserrat Project Authors | `fonts/montserrat-latin-600-normal.woff2`, fichier latin inchangé de [Fontsource 5.3.1](https://www.npmjs.com/package/@fontsource/montserrat/v/5.3.1) | [SIL OFL 1.1](credits/montserrat-LICENSE.txt). Conserver le copyright et la licence. |
| [Three.js r180](https://github.com/mrdoob/three/tree/r180), contributeurs Three.js | `three@0.180.0`, rendu WebGPU et WebGL 2, TSL, AnimationMixer, chargeurs, bloom. Modules assemblés et minifiés par Vite. | [MIT](credits/three-LICENSE.txt). Conserver la notice et le texte de la licence. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer), Arseny Kapoulkine | Version 0.22, encodage local et décodeur de Three.js intégré au paquet JavaScript de production. | [MIT](credits/meshopt-LICENSE.md). Conserver la notice et le texte de la licence. |
| [Basis Universal](https://github.com/BinomialLLC/basis_universal), Binomial LLC et contributeurs | Version du transcodeur [incluse dans r180](https://github.com/mrdoob/three/tree/r180/examples/jsm/libs/basis), copiée sans modification dans `public/assets/basis/`, JS et WASM. | [Apache 2.0](credits/basis-LICENSE.txt). Conserver la licence et les notices applicables, signaler toute modification. |

Les outils de compilation, Blender et les logiciels de test ne font pas partie du jeu compilé. Pour la liste verrouillée des versions de développement, voir `package-lock.json`.


## Bande sonore de la version 11.7

Les quatre bruitages de Firenze dans `audio/firenze/` ont été créés avec Sound pour ce jeu. Le murmure du marché, les pas sur les pavés, le chant du coq et la poulie de la tyrolienne sont filtrés et encodés en MP3 mono à 32 kHz.

Pour la V29.1, dix ambiances de quartiers ont été créées avec Sound à partir de quinze prises originales. Les fichiers `tetti`, `arti`, `mercato`, `arno`, `giardino`, `mura`, `cantiere`, `duomo`, `discesa` et `palazzo` sont des boucles MP3 mono à 32 kHz. Le jeu applique les fondus, la position stéréo et les réflexions sous les voûtes en temps réel.

Pour la V29.2, le fichier `audio/firenze/courier.mp3` regroupe dix prises originales de bruitages créées avec Sound, découpées, filtrées et mixées en mono à 32 kHz. Il contient seize appuis, deux mouvements de cape, deux impacts de réception et quatre frottements de glissade.

Pour la V29.3, les prises originales des ateliers, des roues et de la cloche ont été remontées en trois fichiers mono à 32 kHz. `martello.mp3` contient quatre frappes, `carro.mp3` accompagne les charrettes aux croisements et `campana.mp3` sonne ponctuellement sur les toits et près du Duomo. Les fonds `arti.mp3` et `duomo.mp3` ont été rééquilibrés en conséquence.

Pour la V29.4, `cane.mp3` rassemble trois aboiements courts créés avec Sound, montés et normalisés en mono à 32 kHz. Un chien peut émettre une seule de ces trois prises à son passage.

Pour la V30, `arti-strada.mp3` réunit six bruitages originaux créés avec Sound, découpés et mixés en mono à 32 kHz. Les trois claquements de mains, les deux froissements de soie et le coup de pinceau sont déclenchés séparément par les gestes des artistes. Le tableau de l’Arno et le lys de la bannière sont dessinés par le jeu dans `streetArt.ts`.

Pour la chevauchée, `audio/firenze/galop.mp3` regroupe huit impacts de sabots issus d’une prise originale créée avec Sound. Les impacts sont isolés, égalisés et renforcés par une courte résonance, puis encodés en mono à 32 kHz. Le jeu les déclenche au contact de chaque sabot.

La musique de Firenze est « New Renaissance » (artarea_studio), fournie par le propriétaire du projet sous le nom `artarea_studio-new-renaissance-226759.mp3` et intégrée sans modification sous le nom `new-renaissance.mp3`. La musique de Hauméa est le morceau fourni par le propriétaire du projet, `monume-gameplay-shorts-636280.mp3`, intégré sous le nom `monume.mp3`. Les fichiers `aurore.mp3` et `fuite.mp3` correspondent à l’ancienne musique. Le fichier `foret.mp3` est une version filtrée de `canopee.mp3`. Les droits de chaque ressource restent ceux de son auteur.

### Firenze · étude des personnages

Les planches `firenze-visages.webp` (douze portraits fictifs), `firenze-draperie.webp` (quatre tissus) et `firenze-seta.webp` (cape brodée, velours, brocart et lin de la V23) ont été générées pour Firenze avec OpenAI Image. Les volumes des têtes, coiffures, mains et chaussures des passants proches sont des adaptations du modèle Quaternius cité plus haut. Ils sont extraits en mémoire de la pose de référence de `hero.glb` et partagés entre les instances. Les autres coupes et textures procédurales sont créées dans le moteur.

### Shanghai · traversée du Huangpu

Le fichier `shanghai/rotor.mp3` est un bruitage original généré avec Sound, converti en mono avec un fondu croisé pour une boucle de 7,5 secondes. L’hélicoptère, les deux héliports, les enseignes et le mobilier des commerces sont modélisés ou dessinés par le jeu.

### Shanghai · personnages

Les textures `shanghai/lin.webp` (héros fictif) et `shanghai/cast.webp` (24 visages fictifs supplémentaires) ont été créées avec OpenAI Image pour Shanghai. Les passants proches réutilisent des éléments du modèle Quaternius cité plus haut. Le jeu échantillonne son animation `Walk_Loop` au chargement, puis adapte les appuis, les gestes et la posture à chaque passant.
