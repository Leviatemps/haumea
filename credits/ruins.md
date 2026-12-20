## Architecture de la dynastie solaire

Les quatre modèles sont des créations originales réalisées pour *Echoes of the Lost Kingdom*. Leurs sources sont les générateurs locaux dans `scripts/ruins`. Aucun modèle tiers ni aucune géométrie de Sketchfab ne sont inclus. La redistribution de la géométrie relève des conditions du projet, sans obligation d’attribution externe pour cette géométrie. Les licences des deux textures sources figurent ci-dessous.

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
