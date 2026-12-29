# MABNA Holding — site corporate

Site statique bilingue (HTML/CSS/JS, **aucune dépendance**, aucun serveur requis) :
une page d'accueil pour le holding et une page de présentation complète pour chacune des 7 sociétés,
en **anglais (par défaut)** et en **persan** (mise en page de droite à gauche).

## Ce que contient le site

**Accueil (`index.html`, `fa/index.html`)**
- Diaporama des 5 métiers : un titre, un texte et deux boutons par diapositive ; onglets avec barre de
  progression, flèches précédent / suivant, bouton pause, clavier (← →) et glissement au doigt ; pause
  automatique au survol du texte, au focus clavier et quand la page n'est pas visible
- Chiffres clés, puis « À propos » (définition de « مبنا », 3 piliers)
- Produits : 10 fiches avec leurs **caractéristiques techniques indicatives** (2 sur la carte, toutes dans la
  fiche détaillée), filtre par famille, demande de devis pré-remplie
- Métiers en onglets, avec les sociétés de chaque métier
- Les 7 sociétés en cartes, projet phare (acier et solaire à Tiran)
- Atlas des projets : carte vectorielle de l'Iran, sites cliquables, filtres par métier
- Recherche et développement durable côte à côte, contact (cartes rapides + formulaire), pied de page
- Sur téléphone, les sociétés et les produits défilent en carrousel (glissement, flèches, barre de position)

**Pages société (`companies/*.html`, `fa/companies/*.html`)** : bandeau, chiffres clés, navigation interne,
présentation + « en bref », compétences, galerie et phrase de synthèse, position dans la chaîne de valeur,
projets avec mini-carte, produits, contact, société précédente / suivante.

Également : sélecteur de langue (en-tête, menu mobile, pied de page) qui conserve la section en cours,
thème clair / sombre / automatique, menus déroulants, responsive avec images recadrées en portrait pour
les téléphones, accessibilité (clavier, `prefers-reduced-motion`), SEO (`hreflang`, Open Graph, JSON-LD,
`sitemap.xml` bilingue, `robots.txt`), page `404.html`.

## Identité visuelle

Direction : un site d'entreprise industrielle sobre, sans ornements ni effets démonstratifs.

- **Emblème** : une pyramide en trois strates (la « base », sens du mot مبنا) au sommet cuivre, avec une
  porte en arc persan découpée à sa base. Dessiné en SVG dans `tools/brand.py`.
  Fichiers générés dans `assets/img/brand/` : `logo.svg`, `logo-light.svg`, `logo.png`, `favicon.svg`,
  `favicon-32.png`, `apple-touch-icon.png`, ainsi que l'image de partage `assets/img/og-image.jpg`.
- **Couleurs** : bleu acier et cuivre. Bleu marine `#0e2340` (sections sombres, aplats sans dégradé ni grain),
  gamme de bleus acier de `#f2f5f9` à `#142c47` ; fonds gris froids `#f6f7f9`, `#edf1f5` ; texte `#0f1d30`.
  Accent cuivre : `#9a4a1c` (texte sur clair), `#b65a26` (traits, icônes), `#e0884e` (sur marine),
  boutons `#a84f1c` avec texte blanc. Couleurs des métiers sur la carte : ambre, orange, turquoise, sable.
  Contrastes conformes WCAG AA (vérifiés).
- **Typographies** (Google Fonts) : *Libre Franklin* pour tout le texte latin (titres en graisse 600) et
  *Vazirmatn* pour tout le persan.
- **Icônes** : jeu sur mesure, trait fin, dans `tools/brand.py` (`ICONS`), posées sur un carré teinté.

## Mouvement

- Apparition discrète des blocs au défilement, fondu enchaîné et léger zoom lent sur les photos du diaporama.
- Transition carte → page société : la photo de la carte rejoint le bandeau de la page société
  (View Transitions, navigateurs récents).
- Les effets au survol sont réservés aux souris. Si le visiteur a demandé moins d'animations
  (`prefers-reduced-motion`), le diaporama ne défile pas tout seul (bouton lecture disponible) et rien ne bouge.
- **Profondeur (3D)**, sobre et physique, sans bibliothèque :
  - cartes (sociétés, produits, piliers, contacts, galerie, photos) qui s'inclinent sous la souris
    avec un léger reflet, le logo ou la photo restant en retrait ; sur écran tactile, légère pression au toucher ;
  - bandeau d'accueil et bandeau des pages sociétés : parallaxe à la souris, le contenu recule en profondeur
    au défilement ;
  - diaporama d'accueil (PC et mobile) : les photos changent comme les lamelles d'un panneau rotatif
    (prismes 3D qui pivotent en vague, côté d'où arrive la nouvelle photo, avec ombre et lumière), la caméra
    tourne lentement autour des photos et chaque photo se pose pendant son affichage ; le passage se fait sans
    saut car les lamelles reprennent exactement le cadrage à l'écran. Les photos voisines et celle d'un onglet
    survolé sont chargées à l'avance ; si une photo n'est pas encore chargée, le changement se fait en fondu ;
  - blocs et listes qui se déplient en perspective à l'apparition, onglets métiers qui pivotent,
    cartes de produits filtrées qui se retournent, carrousels en « cover-flow » sur téléphone ;
  - carte des projets inclinée en plan-relief (clic et survol des sites conservés), menu déroulant,
    menu mobile et tiroir produit qui s'ouvrent en rotation ;
  - sur téléphone et tablette (iPhone compris), la profondeur suit le doigt : les blocs se redressent
    en montant dans l'écran, articulés sur le bord de l'écran (sans laisser de vide ni pâlir), puis se
    replient en passant sous l'en-tête ; les photos bougent moins vite que leur cadre, comme vues par une
    fenêtre ; les titres de section se séparent en plans ; les diapositives d'accueil pivotent comme les
    faces d'un carrousel au glissé ; la carte des projets se redresse en passant ;
  - sur PC comme sur mobile : caméra qui se déplace en 3D sur les photos du bandeau, onglets métiers
    qui tournent comme les faces d'un cube, produits qui pivotent lentement sur leur socle, logos des
    sociétés qui tournent comme une pièce, photo du projet phare qui bascule au passage ; sur Android,
    le bandeau suit aussi l'inclinaison du téléphone (l'iPhone demanderait une autorisation : non utilisé) ;
  - réglages dans le bloc « 3D depth » de `style.css` et le module « 3D depth » de `main.js`.
- **Effets visuels** (PC et mobile, bloc « visual effects » de `style.css` et de `main.js`) :
  - les photos se dévoilent depuis le bas en entrant dans l'écran, puis se posent dans leur cadre ;
  - les titres de section montent mot à mot derrière leur ligne (anglais et persan) ;
  - les icônes au trait se dessinent (piliers, contacts, listes, onglets métiers) ;
  - sur les pages sociétés, le cuivre coule le long de la chaîne de valeur, de la mine au marché ;
  - une fine ligne cuivrée sous l'en-tête indique la progression de la lecture ;
  - une ligne cuivrée se trace sous les cartes sociétés et produits au survol (ou sur la carte de devant
    des carrousels sur téléphone), et les liens se soulignent depuis le début du texte.
- La 3D et les effets visuels sont désactivés si le visiteur a demandé moins d'animations (sur iPhone :
  Réglages › Accessibilité › Mouvement › Réduire les animations) ; seule la ligne de progression reste.
- **En-tête** : transparent sur la photo d'accueil avec un léger voile pour la lisibilité ; il se compacte
  au défilement, s'efface quand on lit vers le bas et revient dès qu'on remonte (jamais quand un menu est
  ouvert, ni après un clic sur un lien de section) ; la barre de sections des pages sociétés le suit.
  La section en cours est soulignée dans le menu, y compris « Métiers » et « Sociétés », et mise en
  couleur dans le menu mobile.
- Les liens vers `style.css` et `main.js` portent une empreinte du fichier (`?v=…`), recalculée par
  `tools/build.py` : après une modification, les navigateurs (Safari en particulier) chargent la nouvelle version.
- Étalonnage photo unifié : pour une nouvelle image, `python3 tools/grade_images.py chemin/vers/image.webp`
  (une seule fois par image, l'effet est cumulatif).

## Version persane

- Pages générées dans `fa/` avec `lang="fa"` et `dir="rtl"`, police Vazirmatn, chiffres persans,
  année du calendrier persan dans le pied de page.
- Mise en page en miroir grâce aux propriétés CSS logiques (flèches, menus, carte, tiroir, diaporama, carrousels ;
  sur téléphone, glisser vers la droite affiche la diapositive suivante).
- Typographie : lettres persanes (ی ک), demi-espaces (می‌شود، شرکت‌ها), « هٔ » pour l'ezafe,
  ponctuation persane (، ؛ « »), aucun espacement de lettres (il casse les liaisons).
- Textes : côté `fa` de `content/site.json` (contenus) et de `content/ui.json` (interface, y compris les textes JavaScript).

## Structure

```
index.html, companies/*.html             pages anglaises (générées)
fa/index.html, fa/companies/*.html       pages persanes (générées)
404.html, sitemap.xml, robots.txt        générés
assets/css/style.css                     design system (clair, sombre, RTL, mobile)
assets/js/main.js                        interactions
assets/img/                              images WebP, logos PNG ; assets/img/m/ = recadrages mobiles
assets/img/uploads/                      images ajoutées depuis l'administration
content/site.json                        tout le contenu, en anglais et en persan
content/ui.json                          textes d'interface EN / FA
admin/                                   page d'administration (index.html, admin.js, admin.css)
admin/i18n-fa.js                         textes persans de l'administration (clés = textes anglais)
admin/meta.json                          icônes et provinces pour l'administration (généré)
.github/workflows/build-site.yml         reconstruit les pages à chaque publication
tools/store.py, content.py, content_fa.py, i18n.py   lisent content/*.json pour build.py
tools/check_content.py                   vérifie le contenu (identifiants, images, références, persan)
tools/build.py                           génère toutes les pages
tools/brand.py                           emblème, icônes, motif (SVG)
tools/make_brand.py                      génère logos, favicons et image de partage (assets/img/brand/)
tools/render_brand.js                    rendu PNG/JPG des logos (Node + Playwright)
tools/make_mobile.py                     génère les recadrages portrait de assets/img/m/
tools/map_data.json                      tracés de la carte (Natural Earth, domaine public)
tools/make_map.py                        régénère map_data.json
tools/process_images.py                  extraction + super-résolution (EDSR) des images
```

## Administration du site

La page **/admin/** (par exemple `https://mabnasteel.com/admin/`) permet de gérer tout le site sans toucher au code :
sociétés, métiers, produits, projets et sites de la carte, diaporama, chiffres clés, photos, textes de l'interface,
en anglais et en persan. Elle n'est pas référencée par Google (`noindex`, exclue dans `robots.txt`).

**Comment ça marche.** Le contenu est enregistré dans `content/site.json` et `content/ui.json`.
L'administration lit et écrit ces fichiers directement dans le dépôt GitHub. Chaque publication est un commit ;
le workflow « Build site » vérifie le contenu (`check_content.py`), régénère les pages (`build.py`) et les commite ;
l'hébergeur (Cloudflare) met ensuite le site à jour. Compter une à deux minutes.

**Se connecter.** Il faut un jeton d'accès GitHub (« fine-grained personal access token ») :

1. GitHub → *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*.
2. *Repository access* : « Only select repositories » → le dépôt du site.
3. *Repository permissions* : **Contents : Read and write**, **Actions : Read-only** (pour suivre la mise en ligne).
4. Sur `/admin/`, saisir `propriétaire/dépôt` et le jeton. Choisir ensuite la branche que l'hébergeur publie
   (*Publish → Change branch*).

**Langue de l'administration.** Anglais par défaut ; le bouton « فارسی » (écran de connexion et bas du menu)
passe toute l'interface en persan, de droite à gauche, avec chiffres persans et dates du calendrier persan.
Le choix est gardé sur l'appareil. Les textes anglais sont écrits dans `admin.js` et `index.html` ;
leur traduction persane est dans `admin/i18n-fa.js` (un texte sans traduction s'affiche en anglais).

**Sur téléphone.** L'administration s'utilise aussi sur mobile : menu latéral avec bouton de fermeture,
formulaire en premier dans l'éditeur (état au-dessus, actions en dessous), listes compactes, médiathèque
sur trois colonnes, onglets qui défilent horizontalement, champs en 16 px (l'iPhone ne zoome plus à la saisie)
et boutons à la taille du doigt.

Sans jeton valide, personne ne peut rien modifier : la page est publique mais toutes les écritures passent par GitHub.
Le jeton reste dans le navigateur (onglet en cours, ou appareil si « Rester connecté » est coché) ; il n'est envoyé
qu'à `api.github.com`. Révoquer le jeton sur GitHub suffit à couper l'accès.

**Fonctions.**

- Tableau de bord : état de la publication, de la dernière reconstruction, liste des points à vérifier.
- Ajout, modification, duplication, suppression et réordonnancement de chaque élément ; champs anglais et persan
  côte à côte. En persan, ي et ك sont corrigés automatiquement en ی et ک ; bouton « نیم‌فاصله » pour la demi-espace.
- Les identifiants se créent à partir du nom anglais ; renommer un identifiant met à jour les références.
  Une suppression qui casserait une autre page (ex. une société qui a encore des produits) est bloquée.
- Médiathèque : envoi d'images par glisser-déposer, redimensionnées et converties en WebP dans le navigateur,
  avec l'étalonnage photo MABNA en option ; suppression des images inutilisées.
- Textes de l'interface : tous les titres, boutons et messages, classés par section, avec recherche.
- Les modifications non publiées sont gardées dans le navigateur ; bouton Annuler (Ctrl+Z) ;
  contrôle avant publication (mêmes règles que `check_content.py`) ; alerte si quelqu'un a publié entre-temps.

## Modifier le contenu à la main

```bash
python3 tools/check_content.py   # vérifie content/site.json et content/ui.json
python3 tools/build.py           # régénère les pages (fait automatiquement par GitHub Actions)
python3 tools/make_mobile.py     # si une image de assets/img/business/ change
python3 tools/make_brand.py      # si l'emblème change (nécessite Node et Playwright)
```

Dans `content/site.json`, chaque texte a la forme `{"en": "…", "fa": "…"}` ; un texte persan vide affiche l'anglais.

## Avant la mise en ligne

- **Logo** : l'emblème et le logotype sont une proposition. Les faire valider par la direction
  (ou les remplacer par le logo officiel dans `tools/brand.py`, puis relancer `make_brand.py`).

- **Images** : extraites des captures d'écran puis agrandies par super-résolution. Pour un rendu optimal,
  remplacer les fichiers de `assets/img/` par les originaux haute définition (mêmes noms, format WebP),
  puis relancer `make_mobile.py`.
- **Caractéristiques des produits** : ce sont des valeurs typiques du marché (teneurs, dimensions, nuances),
  pas des valeurs certifiées. Les faire confirmer par les sociétés et les corriger dans l'administration
  (Produits → fiche → Caractéristiques techniques).
- **Contenus à confirmer** (depuis l'administration) : périmètre et activités de chaque société,
  rattachement des produits, localisation de Neystanak et d'Arna Nano Faravar, adresse e-mail.
- **Noms persans des sociétés** : faire confirmer l'orthographe officielle.
- **Formulaire** : il ouvre la messagerie du visiteur (`mailto:`). Brancher un service d'envoi si besoin.
