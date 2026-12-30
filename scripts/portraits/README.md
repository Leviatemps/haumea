# Firenze · Atelier des portraits

Ouvrir **Firenze-Atelier.html** à la racine du projet dans un navigateur compatible WebGL 2. Le fichier contient les deux versions du moteur de foule, les polices et les modèles. Il fonctionne hors connexion. Sur un téléphone dont le lecteur de fichiers bloque les scripts, ouvrir le fichier avec un navigateur compatible.

Les flèches font défiler quatre vues. Le messager apparaît d’abord de face puis, après le marchand et la Florentine, de dos avec sa cape. Faire glisser le modèle permet de l’observer sous tous les angles. **Animer** lance les deux versions à la même horloge. **Pause** immobilise le geste. **En pied** montre les volumes du costume et les mains. Sur petit écran, basculer entre **V22** et **V23** pour conserver le cadrage.

![Comparaison du visage et du costume du messager](../../reports/firenze-messager.jpg)

![Comparaison du marchand sur le quai](../../reports/firenze-marchand.jpg)

![Comparaison de la Florentine sur le quai](../../reports/firenze-quai.jpg)

![Comparaison des deux capes](../../reports/firenze-cape.jpg)

## Comparer avec la course

L’atelier utilise les vrais modèles dans un éclairage de studio commun et écarte les figures voisines du champ. En course, la caméra se tient à plus de quatre mètres derrière le messager. Sur un écran de 393 × 852, une tête de 24 cm à 10 m devant le joueur représente environ 10 pixels de haut. Les plis des étoffes et la silhouette restent alors plus faciles à distinguer que les yeux.

<img src="../../reports/firenze-v23-mobile.jpg" width="300" alt="Le messager en course sur les toits, sur écran mobile simulé de 393 × 852">

Pour voir le duo en situation, lancer la version locale avec `npm run dev`, puis ouvrir `/?univers=firenze`. Suivre la course complète jusqu’au premier quai. Dès la sortie de la tyrolienne, regarder à droite vers 205 à 215 m. Les deux personnages marchent ensemble près du repère des 222 m. Leur allure et le sens de leur marche varient entre les parties. La comparaison utilise la variante 1, au même instant dans les deux versions. La stature des deux personnes a changé, ce qui décale la hauteur de leur visage.

Les trois costumes de référence sont réservés au messager et à ces deux adultes. Les autres passants proches partagent le travail sur les traits du visage. Les enfants et les passants lointains utilisent des volumes simplifiés.

## Régénérer la comparaison

Après `npm ci`, lancer `npm run atelier` avec Git, tar et l’historique contenant la révision `ddc2349`. Le script extrait la V22 dans le dossier de travail ignoré par Git, puis crée `Firenze-Atelier.html`. Ce fichier de diagnostic reste séparé de la PWA. La commande `npm run build` produit aussi la page `dist/Firenze-Atelier.html` lorsque la révision est disponible. La page en ligne réutilise les textures et le modèle 3D du jeu. Elle reste en dehors du cache de la PWA.

Les crédits des modèles de base et des matériaux se trouvent dans [ASSETS.md](../../ASSETS.md).
