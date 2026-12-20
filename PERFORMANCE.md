# Performances et validation

**La machine de test ne permet pas une course fluide.** En lancement ordinaire sur Chromium Linux, le jeu a rendu en moyenne **1,64 image par seconde** sur le court intervalle observé. Il utilisait un rasteriseur logiciel. Les cadences visées de 30 à 120 images par seconde sur appareils équipés de GPU restent à mesurer.

## Conditions

- Machine Cloud Linux, quota de 2 cœurs, 8 Gio de RAM, aucun périphérique `/dev/dri`. Chromium 156.0.8078.79 sans interface visible, Playwright 1.66.0. ANGLE a identifié Vulkan SwiftShader Device (Subzero). Aucun téléphone physique ni GPU matériel n’a été testé.
- Production locale servie par Vite, 15 GLB et 24,86 Mo de fichiers statiques, hors archives et galerie de livraison. Le paquet JavaScript de 1 015,77 ko représente environ 298 ko après gzip selon Vite. La taille sur disque n’est pas le trafic réseau. Le son est demandé après la première interaction.
- La commande `npm run build` a exécuté TypeScript en mode strict puis Vite 7.3.8. Voir le [journal de compilation](reports/build.txt).

## Mesure sur la page du jeu

Le test `npm run test:live` n’active ni le pilote ni l’horloge de test. Il ouvre la page de production, vérifie l’absence d’interface de test, ouvre F3, appuie sur Entrée et attend la progression du compteur. Après préchauffage, il mesure les intervalles réels entre rappels `requestAnimationFrame` avec `performance.now()`. Il vérifie ensuite la pause et le retour au menu.

| Indicateur | Valeur observée |
|---|---:|
| Navigation jusqu’au bouton Jouer visible, serveur local | 17,63 s |
| Fenêtre Chromium | 800 × 500 |
| Backend et profil automatique | WebGL 2, Basse |
| Résolution interne après adaptation | 338 × 211 |
| Ombres dynamiques | Désactivées |
| Intervalles mesurés | 12 |
| Moyenne par image | 609,6 ms |
| Cadence sur l’intervalle | 1,64 i/s |
| Dernier diagnostic | 217 378 triangles, 63 appels |
| Dernier diagnostic de scène | 162 instances du parcours, 5 segments |

Le compteur F3 recalcule une moyenne sur une fenêtre courte. Sa dernière valeur peut différer de la moyenne des douze intervalles. La simulation utilise des pas de 1/120 s et limite le rattrapage à 125 ms par image de jeu. Ce choix protège les fenêtres de réaction lors d’un blocage et ralentit le temps du jeu quand le navigateur se trouve durablement sous 8 i/s. [Données de la boucle réelle](reports/live.json).

## Mesure avec synchronisation du rendu

Le test `npm run test:browser` simule un pas de 1/60 s, demande l’image et attend `waitForGPU()` avant la mesure suivante. Il mesure le coût séquentiel du calcul et du rendu de la jungle. Le menu est déjà chargé, le profil est réglé sur Basse, les ombres sont actives et l’adaptation est désactivée. Cette mesure exclut la cadence de présentation du compositeur.

| Indicateur | Valeur |
|---|---:|
| Résolution interne | 384 × 240 |
| Images chronométrées | 10 |
| Coût moyen | 729,04 ms |
| Médiane | 686,15 ms |
| Débit séquentiel | 1,372 i/s |
| Dernière image | 330 025 triangles, 83 appels |
| Ressources déclarées par Three.js | 48 textures, 72 géométries |

Les deux protocoles ont des réglages et des modes de présentation différents. Le petit nombre d’images et la variabilité de la charge CPU limitent la précision. [Résultats et échantillons](reports/browser.json).

## Mémoire et endurance

Sur cinq minutes **simulées** et 5 305 m, le tas JavaScript utilisé, relevé avec le protocole de débogage Chromium après collecte explicite, varie de 10,81 à 11,12 Mio. Le pilote commande le personnage en suivant la trajectoire prévue. L’horloge rapide saute la plupart des rendus et limite l’actualisation visuelle à la fin de chaque tranche. Ces mesures permettent de repérer une accumulation importante des données de parcours. Elles ne démontrent ni la stabilité de la VRAM ni celle du rendu continu sur une longue session.

| Temps simulé | Distance | Instances de parcours | Segments | Tas JS après collecte |
|---:|---:|---:|---:|---:|
| 50 s | 620 m | 151 | 5 | 10,85 Mio |
| 100 s | 1 494 m | 137 | 5 | 10,82 Mio |
| 150 s | 2 420 m | 177 | 5 | 10,81 Mio |
| 200 s | 3 379 m | 168 | 5 | 10,83 Mio |
| 250 s | 4 341 m | 161 | 5 | 10,85 Mio |
| 300 s | 5 305 m | 204 | 5 | 11,12 Mio |

## Rendus inspectés

- Les [18 captures WebGL 2](reports/captures.txt) sont prises dans la scène de jeu, horloge contrôlée et profil Moyen, avec les mouvements légaux du pilote ou une course sans action pour la collision. Les dimensions sont de 1 152 × 704 en paysage et de 390 × 844 en portrait. Le bilan a été repris après la transition. Les captures n’entrent pas dans les mesures de cadence.
- [WebGPU, Basse](screenshots/webgpu.png) et [WebGPU, Ultra](screenshots/webgpu-ultra.png) sont deux images 768 × 448 du WebGPURenderer sous Vulkan logiciel. Le test vérifie le backend, copie la texture courante avant présentation, corrige l’ordre des canaux si nécessaire et enregistre le PNG. Le compositeur Linux avait rendu la couche WebGPU noire sur les captures ordinaires. Ces PNG montrent le contenu du moteur 3D sans interface HTML, vignette CSS ni surimpression. Le chemin de présentation sur écran matériel reste à vérifier.
- Le test Ultra a été réalisé lors de la passe sur le bloom et le flou, avant l’ajout des dernières particules et des roues. Ses compteurs indiquent 942 207 triangles et 131 appels. Le profil Bas a été revérifié sur le code livré avec 360 223 triangles et 89 appels. Les compteurs de Three.js peuvent inclure plusieurs passes. Aucun chiffre n’est présenté comme un débit matériel.

## Validation fonctionnelle

| Domaine | Résultat et portée |
|---|---|
| [Simulation et géométrie](reports/simulation.txt) | 13 tests réussis. Pas fixe, variations de cadence, changements de voie, tampon de saut, glissade, roulade, collisions balayées, chutes, bonus, virages réussis ou manqués, reprise et génération déterministe. |
| Génération | 24 000 segments de 12 m sur 12 graines, plus de 1 000 virages et 8 000 rangées d’obstacles. Test du franchissement de 30 km sur cinq graines sans bonus protecteur. Aucune garantie exhaustive sur toutes les graines. |
| Caméra | Raccords circulaires vérifiés sur les deux bords et l’axe, volumes des parois contrôlés sur 18 144 m. Contrôle visuel séparé dans la grotte, sur le pont et dans la courbe. |
| Navigateur | Clavier, quatre balayages tactiles Chromium, bouton pause, reprise, redimensionnement 390 × 844 et 844 × 390, pièces, aimant, score, virage, fin, record lu dans le stockage et quinze redémarrages. Les quatre profils ont été sélectionnés. Aucune erreur JavaScript, réponse HTTP en échec ou requête interrompue parmi les chargements observés. |
| [Web Audio](reports/audio.txt) | Déclenchement par clic, quatre boucles de 48, 48, 28 et 9 s et banque de 18,2 s. Analyse à 32 kHz, crête du mixage de 0,364 et silence de 0 en mode muet. La qualité perçue sur haut-parleurs n’a pas été évaluée. |
| Réglages | État persistant des réglages et du record lu dans localStorage. L’expérience d’un écran tactile physique, le plein écran selon l’appareil et Safari restent à valider. |

Le résultat visuel est une aventure stylisée à base de modèles texturés et de matériaux PBR. Le niveau de finition et les performances d’une production AAA ne sont pas établis. La priorité pour la suite est de mesurer l’affichage matériel sur ordinateur et téléphone, puis d’ajuster les budgets de rendu sur ces appareils.
