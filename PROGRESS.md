# Journal de réalisation

## 1 · Environnement et recherche

- Identification de Linux, du quota de deux cœurs, des 8 Gio de RAM, de l’absence de périphérique `/dev/dri`, de Blender 4.3.2, de Node.js 24, de Python 3.12 et de Chromium.
- Consultation de la documentation et des exemples de Three.js r180 pour les chargeurs, les ombres, les nœuds graphiques et le post-traitement. Recherche de bases humaines animées, de plantes, de ruines et de surfaces photographiées.
- L’accès aux téléchargements de Sketchfab et de Mixamo demandait une authentification. Sélection des modèles et animations CC0 de Quaternius et de matériaux et scans CC0 de Poly Haven. Archivage des licences, des références et des scripts de préparation.

## 2 · Traversée de référence

- Construction d’une ouverture de 144 m en trois zones de 48 m. La jungle, le sanctuaire et le pont introduisent successivement le tronc, la branche, le rocher et la brèche. Première courbe à 90° centrée sur 168 m.
- Adaptation du corps de l’explorateur dans Blender, création de sa tenue et transfert des mouvements sur le squelette habillé. Contrôle du contact des bottes au fil des poses et des fondus. Animation secondaire du foulard sur quatre os.
- Construction des portes, piliers, idoles et sanctuaires en terrasses par script Blender. Occlusion aux sommets et compression Meshopt. Génération des feuillages détaillés, des reliefs de chaussée et des montants du pont. Matériaux PBR, image HDR, KTX2 et chargement intégralement local.
- Première inspection des vues du menu, du départ, du saut, du temple, du pont et du virage. Défauts repérés dans l’éclairage du dos de l’explorateur, le débordement des berges, la perspective de la vallée et les arêtes de la cascade.

## 3 · Corrections de la scène et du cadrage

- Reprise des lumières d’appoint, du contraste des matières et de la pose de la caméra. Ajout de crêtes dans la brume pour fermer la vallée, de deux nappes d’eau animées aux contours irréguliers et d’une base rocheuse sous le sanctuaire lointain.
- Réduction des recouvrements dans les courbes et déplacement des falaises. À 323 m, une paroi recouvrait la caméra. Après correction, le passage, les deux idoles et l’explorateur sont visibles à la sortie de la grotte.
- Nouveau contrôle géométrique des deux sens de courbe et échantillonnage de l’enveloppe de la caméra sur trois parcours de 6 048 m. Le contrôle utilise les placements réels et une approximation des volumes rocheux. Il ne couvre pas chaque feuille ou chaque pose.

## 4 · Parcours, animation, musique et interface

- Génération procédurale par graine, difficulté croissante, origine locale mobile, objets recyclés et simulation à pas fixe. Vérification des demi-tours de voie rapides, de la tolérance au bord du vide et des intervalles de collision à grande vitesse.
- Ajout des cinq bonus, des séries de ramassage et du record local. Introduction commune puis nouvelle graine par course, sauf dans les scénarios explicitement reproductibles.
- Création du gardien articulé, des sceaux gravés et des obstacles. Sur une première prise, les ailes cachaient le choc et la consigne de saut restait visible. Correction de la trajectoire, cadrage depuis le côté opposé et arrêt des consignes à la défaite. Le masque et l’explorateur sont visibles ensemble après l’impact.
- Composition des pistes mélodique et rythmique synchronisées, boucles de forêt et d’eau, pas par surface, enveloppes d’écho et bruitages. Vérification du signal dans Web Audio.
- Interface française, menus, reprise après pause, tactile et diagnostic. Le bouton de départ et les pieds ont été séparés en portrait. Ajustement des indications pour une réponse immédiate ou décalée de 400 ms.

## 5 · Optimisation et effets

- Regroupement des objets répétés par matériau et géométrie, recyclage des instances et mise à jour des volumes de visibilité. Niveau de détail secondaire des plantes exporté avec Meshopt. Première compilation des matériaux du menu avant la prise de contrôle.
- Profils de qualité et échelle dynamique. Réduction de la portée de la scène et de l’anisotropie sous rendu logiciel. Désactivation initiale des ombres dynamiques pour un premier lancement sur ce moteur. Maintien de l’ombre de contact. Le rendu logiciel demeure sous les objectifs de cadence.
- Ajout de roues liées à la porte mobile, de braises, de papillons et de feuilles entraînées par le vent. Contrôle des obstacles, des médaillons et du gardien avec glTF Validator. Zéro erreur et zéro avertissement sur ces trois fichiers. Les informations sur les dimensions de texture non puissances de deux sont conservées.

## 6 · Exécution et preuves

- Correction d’une erreur de typage du nouveau test de caméra. Vérification de TypeScript strict et de la compilation Vite. Treize tests réussis, avec 24 000 segments échantillonnés et 30 km parcourus par un pilote sans protections.
- Playwright a exercé le clavier, les gestes tactiles, les paramètres, la pause, la défaite, le retour en jeu et le stockage. La vérification de cinq minutes de simulation échantillonne le tas JavaScript après collecte. Un essai séparé mesure la boucle réelle sur l’URL ordinaire.
- Deux chemins graphiques exercés dans Chromium. Sur la machine Linux, le compositeur pouvait restituer la couche WebGPU en noir. Lecture directe de la texture de présentation pour les deux PNG WebGPU. Les JPEG montrent le navigateur complet avec son interface intégrée au jeu.
- Inspection des 18 vues WebGL 2, dont deux au format portrait. Nouvelle prise du bilan après achèvement de la transition. Les résultats, le périmètre des tests et les réserves sont regroupés dans [PERFORMANCE.md](PERFORMANCE.md).

## 7 · État de livraison et suite recommandée

La production est un site statique. Le projet source contient les ressources, les scripts, les tests et la documentation de reconstruction. Le serveur personnel exécute la production Vite. Les versions et commandes figurent dans [README.md](README.md).

La priorité suivante est une campagne sur des GPU physiques, en particulier sur Android et iOS, avec mesure du temps de trame par centiles, des changements de résolution et de la mémoire graphique. Il faudra ensuite adapter les budgets de géométrie et d’ombres aux appareils mesurés. Pour la suite artistique, varier les silhouettes des édifices lointains et enrichir les passages autour des cascades en conservant la lisibilité des trois voies.
