# Mode d'emploi : modifier le site du Centre Sembana Mijoro

Ce guide explique comment changer les textes et les photos du site, sans connaissances techniques.

## 1. Première connexion (une seule fois)

1. Allez sur **app.pagescms.org**.
2. Cliquez sur **Sign in with GitHub** et connectez-vous avec le compte GitHub du Centre.
3. Pages CMS demande d'installer son application sur GitHub. Acceptez, et choisissez **uniquement le dépôt CSM** (« Only select repositories »).
4. Ouvrez le dépôt **CSM** dans la liste.

Les fois suivantes, il suffit d'aller sur app.pagescms.org : le dépôt CSM apparaît dans les projets récents.

## 2. Ce que vous trouvez dans le menu de gauche

| Rubrique | Ce qu'elle permet |
|---|---|
| **Photos : descriptions et galerie** | décrire chaque photo et choisir si elle apparaît dans la galerie |
| **Textes des pages** | tous les textes du site, rangés page par page |
| **Photos** et **Vidéos** | les fichiers eux-mêmes : ajouter, voir, supprimer |

## 3. Modifier un texte

1. Ouvrez **Textes des pages**, puis la page concernée (par exemple **Accueil**).
2. Les rubriques sont repliées : cliquez sur une rubrique pour l'ouvrir.
3. Modifiez le texte dans sa case.
4. Cliquez sur **Save** (« Enregistrer ») en haut à droite.

Dans les grands textes, **une ligne vide crée un nouveau paragraphe**.

## 4. Ajouter une photo dans la galerie

1. Ouvrez **Photos : descriptions et galerie**.
2. Cliquez sur le bouton d'ajout. Dans la galerie, les photos s'affichent dans l'ordre de cette liste : placez les plus récentes en haut.
3. Dans **Photo**, déposez la nouvelle photo (format JPG, PNG ou WebP).
4. Écrivez la **description** : ce que montre la photo, pour les personnes aveugles ou malvoyantes.
5. Écrivez la **légende**, affichée sous la photo agrandie.
6. Cochez **Afficher dans la galerie** pour la montrer dans l'onglet Photos. Sans cette case cochée, la photo n'apparaît pas dans la galerie, mais elle peut servir ailleurs dans les pages.
7. Cliquez sur **Save**.

Le site réduit et optimise les photos tout seul : vous pouvez déposer les photos de votre téléphone telles quelles.

## 5. Après chaque enregistrement

- Chaque **Save** envoie la modification sur GitHub. Netlify reconstruit alors le site tout seul : la modification est en ligne **environ 8 minutes plus tard**.
- **Chaque enregistrement coûte 15 jetons Netlify** sur les 300 offerts chaque mois, soit environ 20 enregistrements par mois. Préparez vos changements, puis enregistrez-les en une fois plutôt qu'en plusieurs petites fois.
- Si une modification pose problème, le site ne casse pas : l'ancienne version reste en ligne, et Netlify affiche l'erreur dans son espace.

## 6. Ce qu'il vaut mieux ne pas toucher

- Les cases grisées **Identifiant** : elles servent aux liens du menu.
- Le fichier `.pages.yml` : il décrit les formulaires de l'espace d'édition.
- Le dossier `src` : c'est le code du site (mise en page, couleurs, animations).

## 7. Les vidéos

Les vidéos de la galerie se gèrent dans **Textes des pages**, puis **Galerie (onglets et vidéos)**. Chaque vidéo a un fichier MP4, une photo d'aperçu, une légende et une description. Gardez des vidéos légères, de moins de 30 Mo : chaque visionnage consomme des jetons Netlify.

## 8. Les photos de la fondatrice

Les photos de la page « Les mots de la fondatrice » sont rangées dans le dossier **fondatrice** des photos :

- `fondatrice-portrait.jpg` : la grande photo à côté du texte ;
- `fondatrice-arche-gauche.jpg`, `fondatrice-arche-centre.jpg`, `fondatrice-arche-droite.jpg` : les trois photos en haut de la page.

Pour en changer une, déposez la nouvelle photo dans ce dossier avec **exactement le même nom**, à la place de l'ancienne.
