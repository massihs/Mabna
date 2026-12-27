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

## Version persane

- Pages générées dans `fa/` avec `lang="fa"` et `dir="rtl"`, police Vazirmatn, chiffres persans,
  année du calendrier persan dans le pied de page.
- Mise en page en miroir grâce aux propriétés CSS logiques (flèches, menus, carte, tiroir, diaporama).
- Typographie : lettres persanes (ی ک), demi-espaces (می‌شود، شرکت‌ها), « هٔ » pour l'ezafe,
  ponctuation persane (، ؛ « »), aucun espacement de lettres (il casse les liaisons).
- Textes : `tools/content_fa.py` (contenus) et `tools/i18n.py` (interface, y compris les textes JavaScript).

## Structure

```
index.html, companies/*.html             pages anglaises (générées)
fa/index.html, fa/companies/*.html       pages persanes (générées)
404.html, sitemap.xml, robots.txt        générés
assets/css/style.css                     design system (clair, sombre, RTL, mobile)
assets/js/main.js                        interactions
assets/img/                              images WebP, logos PNG ; assets/img/m/ = recadrages mobiles
tools/content.py                         contenu anglais (textes, sociétés, projets, produits)
tools/content_fa.py                      contenu persan (mêmes clés)
tools/i18n.py                            textes d'interface EN / FA
tools/build.py                           génère toutes les pages
tools/make_mobile.py                     génère les recadrages portrait de assets/img/m/
tools/map_data.json                      tracés de la carte (Natural Earth, domaine public)
tools/make_map.py                        régénère map_data.json
tools/process_images.py                  extraction + super-résolution (EDSR) des images
```

## Modifier le contenu

```bash
python3 tools/build.py        # après toute modification de content.py, content_fa.py ou i18n.py
python3 tools/make_mobile.py  # si une image de assets/img/business/ change
```

## Avant la mise en ligne

- **Images** : extraites des captures d'écran puis agrandies par super-résolution. Pour un rendu optimal,
  remplacer les fichiers de `assets/img/` par les originaux haute définition (mêmes noms, format WebP),
  puis relancer `make_mobile.py`.
- **Contenus marqués `VERIFY`** dans `tools/content.py` : périmètre et activités de chaque société,
  rattachement des produits, localisation de Neystanak et d'Arna Nano Faravar, adresse e-mail.
- **Noms persans des sociétés** (`tools/content_fa.py`) : faire confirmer l'orthographe officielle.
- **Formulaire** : il ouvre la messagerie du visiteur (`mailto:`). Brancher un service d'envoi si besoin.
