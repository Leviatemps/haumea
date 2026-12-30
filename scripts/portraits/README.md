# Firenze · Atelier des portraits

Ouvrir **Firenze-Atelier.html** à la racine du projet dans un navigateur compatible WebGL 2. Le fichier contient les deux versions du moteur de foule, les polices et les modèles. Il fonctionne hors connexion. Sur un téléphone dont le lecteur de fichiers bloque les scripts, ouvrir le fichier avec un navigateur compatible.

Les flèches font défiler six passants. Faire glisser le personnage permet de le voir sous plusieurs angles. **Animer** lance les deux versions à la même horloge. **Pause** immobilise le geste. **En pied** montre les volumes du costume et les mains. Sur petit écran, basculer entre **V22** et **Essai** pour conserver le cadrage.

![Une passante du quai avant et après l’essai sur les matières et les visages](../../reports/firenze-quai.jpg)

## Comparer avec la course

L’atelier utilise les vrais modèles dans un éclairage de studio commun et écarte les figures voisines du champ. En course, la caméra se tient à plus de quatre mètres derrière le messager. Sur un écran de 393 × 852, une tête de 24 cm à 10 m devant le joueur représente environ 10 pixels de haut. Les plis des étoffes et la silhouette restent alors plus faciles à distinguer que les yeux.

![Les Jardins pendant une course en format mobile simulé](../../reports/firenze-jardins.jpg)

Pour observer les scènes en situation, lancer la version locale du jeu avec `npm run dev`, puis ouvrir `/?univers=firenze&essai=jardins`. Les coiffes, les expressions et les doigts restent des approximations animées. Les enfants et les passants lointains utilisent des volumes simplifiés.

## Régénérer la comparaison

Après `npm ci`, lancer `npm run atelier` avec Git, tar et l’historique contenant la révision `c1bd150`. Le script extrait la V22 dans le dossier de travail ignoré par Git, puis crée `Firenze-Atelier.html`. Ce fichier de diagnostic reste séparé de la PWA. La commande `npm run build` produit aussi la page `dist/Firenze-Atelier.html` lorsque la révision est disponible. La page en ligne réutilise les textures et le modèle 3D du jeu. Elle reste en dehors du cache de la PWA.

Les crédits des modèles de base et des matériaux se trouvent dans [ASSETS.md](../../ASSETS.md).
