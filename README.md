# MABNA Holding — site corporate

Site statique bilingue (HTML/CSS/JS, **aucune dépendance**, aucun serveur requis) :
une page d'accueil pour le holding et une page de présentation complète pour chacune des 7 sociétés,
en **anglais (par défaut)** et en **persan** (mise en page de droite à gauche).

## Ce que contient le site

**Accueil (`index.html`, `fa/index.html`)**
- Diaporama plein écran des 5 métiers (barres de progression, glissement au doigt sur mobile)
- À propos : 3 piliers, définition de « مبنا », chiffres clés animés
- Métiers : chaîne de valeur en 5 étapes, contenu et sociétés de chaque métier
- Les 7 sociétés en cartes, projet phare (acier et solaire à Tiran)
- Atlas des projets : carte vectorielle de l'Iran, sites cliquables, filtres par métier
- Catalogue produits filtrable, fiche détaillée en tiroir, demande de devis pré-remplie
- Développement durable, contact (cartes rapides + formulaire), pied de page

**Pages société (`companies/*.html`, `fa/companies/*.html`)** : bandeau, chiffres clés, navigation interne,
présentation + « en bref », compétences, galerie et citation, position dans la chaîne de valeur,
projets avec mini-carte, produits, contact, société précédente / suivante.

Également : sélecteur de langue (en-tête, menu mobile, pied de page) qui conserve la section en cours,
thème clair / sombre / automatique, menus déroulants, responsive avec images recadrées en portrait pour
les téléphones, accessibilité (clavier, `prefers-reduced-motion`), SEO (`hreflang`, Open Graph, JSON-LD,
`sitemap.xml` bilingue, `robots.txt`), page `404.html`.

## Identité visuelle

- **Emblème** : une pyramide en trois strates (la « base », sens du mot مبنا) au sommet laiton, avec une
  porte en arc persan découpée à sa base. Dessiné en SVG dans `tools/brand.py` (`EMBLEM_APEX`, `EMBLEM_BODY`).
  Fichiers générés dans `assets/img/brand/` : `logo.svg`, `logo-light.svg`, `logo.png`, `favicon.svg`,
  `favicon-32.png`, `apple-touch-icon.png`, ainsi que l'image de partage `assets/img/og-image.jpg`.
  L'ancien logo `assets/img/logos/mabna-mark.png` est conservé mais n'est plus utilisé.
- **Couleurs** : une gamme de dix bleus, du bleu glacier (`#f3f6fb`) au bleu nuit (`#0c1a30`), avec
  bleu acier (`#4677b0`) et bleu roi (`#234a7a`) ; fonds porcelaine et bleu glacier (`#f7f9fc`, `#edf2f8`) ;
  sections sombres en dégradés de bleus éclairés d'une lumière froide. Le laiton (`#8a6328` pour le texte,
  `#b38a4d`, `#c9a467`, champagne `#dcc398`) reste la couleur d'accent. Couleurs des métiers : ambre
  (énergie), terre cuite (production), turquoise persan (investissement), sable (mines).
  Contrastes conformes WCAG AA.
- **Typographies** (Google Fonts) : *Newsreader* (titres, italique pour les mots mis en valeur) et *Geist*
  (texte, interface) en anglais ; *Markazi Text* (titres) et *Vazirmatn* (texte) en persan.
- **Motif** : étoile à huit branches et croix (khatam), utilisé en filigrane (bandeaux sombres, pied de page,
  cartes) et en ornement des sur-titres.
- **Icônes** : jeu sur mesure, trait fin, deux tons (le détail en laiton), dans `tools/brand.py` (`ICONS`).
- Mise en valeur d'un titre : entourer les mots d'astérisques dans `content/ui.json` ou l’administration (`*one value chain.*`).

## Effets 3D

- **Emblème en volume** (section « À propos » et page 404) : la pyramide du logo est dessinée en 3D dans un
  `<canvas>` par `assets/js/main.js` (moteur maison, sans bibliothèque). Les trois strates descendent et
  s'emboîtent quand la section apparaît, puis l'emblème tourne lentement ; on peut le faire pivoter à la
  souris ou au doigt.
- **Cartes inclinables** : piliers, sociétés, produits, contacts et grandes images s'inclinent en suivant la
  souris, avec un reflet lumineux, une ombre qui se déplace et des éléments intérieurs en profondeur.
- **Relief** : cadres d'icônes octogonaux biseautés, boutons à reflet, carte de l'Iran posée sur un socle
  avec des provinces en nuances de bleu, cartes qui se redressent en 3D à l'apparition, photo du bandeau
  d'accueil qui suit légèrement la souris.
- Les effets au survol sont réservés aux souris ; tout est désactivé si le visiteur a demandé de réduire
  les animations (`prefers-reduced-motion`).

## Effets de mouvement et traitement photo

- **Étalonnage photo unifié** : toutes les photos (`assets/img/business`, `hero`, `m`) partagent le même grade (ombres bleutées, hautes lumières champagne, saturation légèrement réduite). Pour une nouvelle image : `python3 tools/grade_images.py chemin/vers/image.webp` (une seule fois par image, l'effet est cumulatif).
- **Chaîne de valeur racontée au défilement** : sur grand écran, la section « Métiers » reste fixe pendant que le défilement fait avancer les cinq étapes ; la ligne laiton se remplit et les photos se fondent. Les onglets, le clavier et les liens `#biz-*` continuent de fonctionner. Sur mobile, ou si l'écran est trop bas, la section reste en onglets classiques.
- **Transition carte → page société** : la photo de la carte « s'envole » vers le bandeau de la page société (View Transitions, Chrome, Edge et Safari récents ; les autres navigateurs changent de page normalement).
- **Icônes dessinées trait par trait**, **rideau marine** qui découvre les photos et **titres révélés mot à mot** à l'apparition.
- **Reflet laiton** qui parcourt la ligne de la chaîne de valeur.
- **Carte des projets** : colonnes de lumière au-dessus de chaque site (hauteur = nombre de projets) et zoom animé vers le site choisi.
- **Étincelles** de métal en fusion sur la diapositive « Production industrielle » du bandeau d'accueil (grand écran uniquement).
- **Arc persan** repris sur les cadres photo (développement durable, galeries).
- **Grain photographique** discret sur les fonds sombres.
- **Bandeau défilant** des cinq métiers (anglais et persan).
- **Boutons laiton magnétiques** à la souris.

Tous ces effets sont désactivés si le visiteur a demandé moins d'animations dans son système (`prefers-reduced-motion`).

## Version persane

- Pages générées dans `fa/` avec `lang="fa"` et `dir="rtl"`, polices Markazi Text et Vazirmatn, chiffres persans,
  année du calendrier persan dans le pied de page.
- Mise en page en miroir grâce aux propriétés CSS logiques (flèches, menus, carte, tiroir, diaporama).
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
   (*Publication → Changer de branche*).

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
- **Contenus à confirmer** (depuis l'administration) : périmètre et activités de chaque société,
  rattachement des produits, localisation de Neystanak et d'Arna Nano Faravar, adresse e-mail.
- **Noms persans des sociétés** : faire confirmer l'orthographe officielle.
- **Formulaire** : il ouvre la messagerie du visiteur (`mailto:`). Brancher un service d'envoi si besoin.
