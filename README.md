# CONTRECHAMP

Bibliothèque numérique statique, pensée pour le smartphone. Aucun serveur ni installation n'est nécessaire.

## Publication sur GitHub Pages

1. Créez un dépôt GitHub (par exemple `contrechamp`).
2. Décompressez cette archive et ajoutez **tout le contenu** à la racine du dépôt (`index.html`, `style.css`, `script.js`, `data/`, `livres/`).
3. Dans **Settings → Pages**, choisissez **Deploy from a branch**, sélectionnez `main` et `/ (root)`, puis enregistrez.
4. Ouvrez l'adresse GitHub Pages indiquée par GitHub. Le site fonctionne aussi dans un sous-répertoire de projet.

## Utilisation

- Rechercher par titre ou auteur avec la barre de recherche (raccourci `/` sur clavier).
- Combiner catégorie, niveau et format.
- Ouvrir une catégorie depuis la section « Les catégories ».
- Utiliser « Détails » pour afficher une courte présentation.
- « Télécharger » récupère le véritable fichier EPUB ou PDF.

## Contenu

Le catalogue `data/books.json` contient 56 entrées, les 10 catégories transversales et les niveaux de lecture indicatifs. Les 56 fichiers originaux de l'archive source sont présents dans `livres/`, avec des noms de fichiers simplifiés. Le champ `originalFile` conserve le nom d'origine.

Les descriptions sont volontairement brèves et indicatives. Les niveaux de lecture sont des estimations pratiques, pas des évaluations éditoriales.

## Vérification

Les chemins de téléchargement sont relatifs, pour rester compatibles avec GitHub Pages et les dépôts publiés dans un sous-répertoire. Le site ne dépend d'aucune API ni d'aucun backend. Pour tester localement, ouvrez le site avec un petit serveur HTTP (par exemple `python -m http.server 8000`) puis rendez-vous sur `http://localhost:8000` ; le chargement du JSON par `fetch` ne fonctionne pas de façon fiable via `file://`.
