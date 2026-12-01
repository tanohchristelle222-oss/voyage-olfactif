# Parcours de démonstration Horizon

1. Décrire un savon à la vanille pour la France, avec un volume de 500 savons.
2. Dire « J’aimerais plutôt un savon qui sent du chocolat » : l’intention change, le marché et le volume restent conservés.
3. Ouvrir le résumé et modifier une réponse si nécessaire.
4. Cliquer sur « Faire étudier mon projet », relire le brief et confirmer la demande simulée.
5. Dans « Mes projets », consulter le statut et le brief enregistré.
6. Déplier « Tester la suite du parcours » : simuler la prise en charge, puis la validation de la solution.
7. Demander l’échantillon simulé, puis simuler son expédition et sa réception.
8. Ouvrir « Mes échantillons » et donner un avis (« J’aime », « À ajuster », ou évaluation à poursuivre). Le commentaire peut être modifié.
9. Revenir au projet : l’avis y apparaît. Modifier le brief nécessite une nouvelle demande ; le brief précédent et l’échantillon restent inchangés.

Le laboratoire 3D suit le même cycle. Les quatre étapes se débloquent progressivement, les étapes terminées restent modifiables et une modification demande de revalider les étapes suivantes. Les repères 3D affichent un numéro et un court libellé d’action, également accessibles au clavier. Les cartes sous la scène ne s’affichent que si la vue 3D ne peut pas se charger.

## Vérifications

- `node tests/journey-store.mjs` : transitions autorisées, champs requis, échantillon lié à une version du projet, conservation des briefs précédents.
- `node tests/three-model.mjs` : géométries des quatre stations et six familles de produits.
- Vérifications DOM complémentaires dans l’environnement de développement : scénario complet, sauvegarde et reprise, modification des avis, français/anglais, navigation et progression du laboratoire.
- Le rendu visuel et l’audio réel doivent être vérifiés dans le navigateur de présentation.

## Limites de la démonstration

Les données sont enregistrées dans le navigateur. Aucun commercial, laboratoire ni transporteur n’est connecté. Les étapes sont simulées sur action explicite de l’utilisateur ; les délais ne déclenchent pas de validation automatique. Les réponses d’Échanti reposent sur des règles locales, sans modèle IA connecté. Les images jointes ne sont pas analysées automatiquement. Le projet n’établit aucune conformité ni compatibilité technique.

## Brief enrichi et questions adaptatives

Les deux parcours guidés conservent quatre étapes : produit, univers olfactif, projet, résumé. Le type de produit, le caractère, l’intensité, les odeurs à éviter, le public, le positionnement, le budget et le calendrier sont séparés. Les boutons « Je ne sais pas encore » permettent de laisser un point à préciser. Le budget, le calendrier et les exigences sont facultatifs ; dans la conversation, ils sont proposés sur demande.

Les règles locales reprennent les informations reconnues dans l’idée initiale et posent les questions manquantes. Exemple : « savon solide aux agrumes, frais, modéré, pour adultes en France, premium, 500 savons ». Une odeur à éviter n’est pas ajoutée à la note recherchée. Le volume de produits finis reste distinct de la quantité de fragrance à commander. Toutes les précisions figurent dans le résumé, l’export et les nouvelles versions des demandes.

`node tests/adaptive-brief.mjs` vérifie l’extraction de ces informations en français et en anglais. Les tests de versions couvrent aussi les demandes enregistrées avant cet enrichissement.

Pour une crème, la question de détail porte sur l’usage (visage, corps, mains ou autre), avec trois choix illustrés. Aucune connaissance de la composition ou d’une base technique n’est demandée. Le choix est repris dans la conversation, les deux parcours et le résumé.

## Explorer avec Échanti, puis préparer le brief

Le parcours guidé sert à structurer une idée déjà précise. La conversation commence en exploration : le client n’a pas besoin de connaître une note. Pour une crème, Échanti demande l’usage, puis la texture souhaitée. Une envie sucrée ouvre quatre pistes illustrées (vanille, caramel, pistache, chocolat). Le caramel ouvre ensuite trois nuances illustrées. La texture physique et le caractère olfactif sont deux champs distincts. Le client peut comparer d’autres pistes sans perdre les réponses sur son produit.

Les questions sur le public, le marché, le positionnement et le volume arrivent après l’action « Préparer mon brief ». Cette étape peut aussi être demandée par écrit. L’utilisateur peut toujours consulter son résumé. Ce comportement reste une exploration fondée sur des choix préparés et des règles locales.

## Village 3D animé

La vue 3D du parcours représente désormais un village isométrique : serre des produits, boutique de senteurs, maison du projet et boutique du résumé. Les quatre bâtiments et leurs repères ouvrent les mêmes étapes et gardent le verrouillage progressif. Six personnages parcourent des chemins, une camionnette circule et des volutes parfumées s’animent. Le bouton pause fige l’animation ; la préférence de mouvement réduit démarre la vue en pause. Les cartes de secours restent disponibles si WebGL est absent.

`node tests/living-village.mjs` vérifie les déplacements, les trajets hors des bâtiments et les géométries. La prévisualisation navigateur n’était pas disponible pendant cette modification : le rendu visuel WebGL est à vérifier sur le navigateur de présentation.

Le village utilise des façades turquoise, corail, lavande et jaune. Les bâtiments restent cliquables, sans noms ni numéros affichés sur la scène. Les noms accessibles sont conservés pour la navigation au clavier. La fumée est composée de particules translucides qui montent, s’élargissent et disparaissent progressivement ; elle remplace les anciennes courbes décoratives.

Le rendu conserve les maisons miniatures et la camionnette, avec une direction plus architecturale : enduit, pavés, asphalte et bois texturés, vitrines réfléchissantes, châssis de serre en volume, carrosserie arrondie et personnages articulés. La caméra utilise une perspective adaptée à la largeur de l’écran. Les noms et numéros restent masqués.
