# Galactik Manager (GFM)

Jeu de gestion **7 contre 7** inspiré de *Galactik Football*. Dirigez un club de la Galactik League, la sélection d’une planète dans la Galactik Cup, ou les deux.

> **Projet de fan, gratuit et sans but lucratif.** Non affilié aux ayants droit de la série.
> Version actuelle : **1.51.3.6 (bêta)**

> **Avertissement** : Galactik Manager est un **projet de fans non officiel**, entièrement **gratuit et sans aucun but lucratif**. Il n’est ni affilié, ni approuvé, ni sponsorisé par les ayants droit de « Galactik Football », dont les noms, personnages et univers restent la propriété de leurs titulaires. Pour toute demande de modification ou de retrait, contactez l’auteur.

Le jeu tient dans **une seule page web** (`jeu.html`) : aucune installation, aucun serveur, aucun compte, aucune publicité.

## Jouer

Ouvrez l’adresse GitHub Pages du dépôt (*Settings → Pages*). Le jeu fonctionne dans un navigateur récent (Chrome, Edge, Firefox, Safari), sur ordinateur (le jeu est désormais optimisé pour PC uniquement). Il peut aussi être installé comme application (PWA) depuis le navigateur.

## Fonctionnalités

- **Clubs et compétitions** : championnat de 14 clubs, Coupe de la Ligue, Galactik Cup, avec calendrier, résultats, historique et classements (buteurs, passeurs, gardiens, équipes).
- **Matchs 7 contre 7** en direct : tactique, remplacements, mi-temps, **Fluides** (pouvoirs des joueurs), blessures et fatigue.
- **Effectif** : cartes ou liste, jauges d’endurance et de Fluide, rareté des cartes (dont chromatiques et prismatiques), vieillissement et progression.
- **Mercato** : transferts, prêts, ventes, offres.
- **Centre de formation** : axe de formation, mentor, promotion des jeunes en fin de saison.
- **Gestion du club** : finances, sponsors, staff, installations, objectifs, conseil d’administration.
- **Manager personnalisé** : nom, apparence et passé avec des bonus de carrière.
- **Messagerie** : boîte de réception type webmail (recherche, dossiers, suivis, sélection multiple, corbeille).
- **Presse et Galactik Cup** : articles et rumeurs d’Arcadia News signés Callie Mystic, tirage au sort des poules de la Galactik Cup par le meilleur homme du match, évolution des clubs au classement.
- **Statistiques** : bilan du club, joueurs, finances, records et graphiques.
- **Aperçu** : tableau de bord avec jauges, prochain match et informations clés.
- **Éditeur de mods** : équipes, joueurs, Fluides, couleurs et compétitions.
- **Confort** : taille du texte, contraste élevé, animations réduites, sons, raccourcis clavier, interface aux couleurs du club.
- **Animation des matchs** : terrain 2D aux couleurs de la planète, aura de Fluide, rejeu, ambiance de foule, rythme du match ; tout est désactivable dans Paramètres > Animation des matchs.
- **Galactik Cartes** : jeu de cartes à collectionner intégré à la carrière (boosters après chaque match, raretés, decks, duels contre l’IA, succès, Collector et cartes Légende).
- **Galerie** : titres, succès, décorations de maillot et ballons à collectionner.
- **Tutoriel** et **visite guidée** intégrés, avec des bulles d’aide « ? » partout.

## Sauvegardes

- Les parties sont enregistrées **dans le navigateur** de chaque joueur (stockage local). **Rien n’est envoyé en ligne.**
- Une sauvegarde automatique et 5 emplacements sont disponibles.
- **Exportez vos sauvegardes** (Menu → Charger une partie → Exporter) avant une mise à jour ou avant de vider les données du navigateur.
- Une mise à jour peut rendre une ancienne sauvegarde incompatible ; l’écran de création de partie indique la compatibilité.

## Numérotation des versions

`1.<patch>.<x>.<y>` : le deuxième nombre augmente à chaque **patch** (nouveautés publiques) ; `x` et `y` comptent les modifications intermédiaires. Exemple : `1.28.0.0` est le patch 28.

## Bêta : retours

Un bug, une idée ?
- Bouton **Signaler un bug / une idée** dans le menu du jeu (le rapport peut inclure la version et le navigateur).
- Ou l’onglet **Issues** du dépôt.

Merci d’indiquer la version du jeu (affichée à côté du titre) et ce que vous faisiez juste avant.

## Feuille de route

Consultable dans le jeu (bouton Roadmap) : logos personnalisés pour toutes les équipes, éditeur d’écusson, création du manager améliorée, intégration Twitch (à l’étude).

## Hébergement (pour le mainteneur)

Fichiers du dépôt : `index.html` (redirige vers le site de présentation), `site/` (site de présentation : https://yusuma.github.io/Galactik-Football-Manager/), `jeu.html` (le jeu), `css/` (apparence), `js/` (le jeu), `img/`, `music/`, `mods/` (équipes supplémentaires, voir mods/LISEZ-MOI.txt), `version.json`, `manifest.webmanifest`, `sw.js`, `icon-192.png`, `icon-512.png`, `.nojekyll`.
1. *Settings → Pages* → source : branche `main`, dossier `/ (root)`.
2. Pour mettre à jour : remplacer les fichiers modifiés (en gardant les dossiers) et valider (*commit*). Le dossier `music/` est géré à part.
3. Après une mise à jour, un rechargement forcé (Ctrl+F5) peut être nécessaire pour voir la nouvelle version.

## Vie privée et légal

Aucun cookie, aucun compte, aucun traceur. Le jeu charge ses polices depuis Google Fonts. Les pages **Mentions légales, Conditions d’utilisation, Confidentialité et Cookies** sont accessibles depuis l’accueil du jeu et ses paramètres.

*Fan game non officiel, réalisé avec Claude. Galactik Football appartient à ses ayants droit.*

## Photos des joueurs (emplacement prévu)
Les fiches joueurs affichent un cadre « photo de visage » (silhouette par défaut). Pour ajouter une photo, renseignez le tableau `PHOTOS` dans `js/app.js` : `PHOTOS['Nom du joueur']='photos/nom.png'` (ou une adresse data:). Dossier conseillé : `photos/`, images carrées.

## Annonce d'une mise à jour

Le fichier `version.json` prévient les joueurs. Pour annoncer une mise à jour, renseigne `next` (version et date, ex. `"2026-11-20T08:00:00+01:00"`) ; le jeu affiche alors un bandeau. Une fois la nouvelle version en ligne, mets `"next": null` et la bonne `version` : les joueurs reçoivent « Nouvelle version disponible » et rechargent quand ils veulent (jamais en plein match).

## Où modifier quoi (guide rapide)

Le jeu est découpé en fichiers indépendants, **commentés en français** :
- `js/app.js` : toute la logique. Un en-tête en haut explique la structure ; des grands titres (lignes de `=`) séparent les parties ; chaque fonction a un commentaire. Cherche avec Ctrl+F : `PAL` (couleurs des équipes), `HELP` (bulles « ? »), `RMP` (roadmap), `price` (prix des joueurs), `MER` (boutique), `TH` (décors de match).
- `css/style.css` : l'apparence. `css/donnees.css` et `js/images.js` contiennent des images intégrées : ne pas les modifier à la main.
- `music/playlist.js` : la liste des musiques.
- Après une modification, mets à jour le numéro de version (`GV` dans `js/app.js`, les `?v=` dans `jeu.html`, `version.json`) pour que les navigateurs rechargent les fichiers.
