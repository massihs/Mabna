# MABNA Holding — site corporate

Site statique haut de gamme (HTML/CSS/JS, **aucune dépendance**, aucun serveur requis) :
une page d'accueil pour le holding et une page de présentation complète pour chacune des 7 sociétés.

## Ce que contient le site

**Accueil (`index.html`)**
- Bandeau d'accueil avec relief topographique animé (généré en temps réel, réagit à la souris) et galerie d'arches inspirée de l'architecture persane
- Manifeste « مبنا — foundation » avec révélation du texte au défilement, chiffres clés animés
- Chaîne de valeur en 5 étapes, défilement horizontal épinglé (de l'extraction au marché)
- Index interactif des 7 sociétés avec aperçu d'image qui suit le curseur
- Atlas des projets : carte vectorielle de l'Iran (31 provinces), sites cliquables, filtres par métier, panneau de détails synchronisé
- Catalogue produits filtrable par famille, fiche détaillée en tiroir latéral, demande de devis pré-remplie
- Responsabilité, formulaire de contact (sujets, société destinataire), pied de page

**Pages société (`companies/*.html`)** : bandeau plein écran, navigation interne collante, présentation,
4 compétences illustrées, galerie, position dans la chaîne de valeur, projets avec mini-carte zoomée,
produits, contact, navigation vers la société suivante.

Également : thème clair / sombre / automatique, responsive (mobile → grand écran), accessibilité
(navigation clavier, `prefers-reduced-motion`), SEO (Open Graph, JSON-LD, `sitemap.xml`, `robots.txt`), page `404.html`.

## Structure

```
index.html, companies/*.html, 404.html   pages générées
assets/css/style.css                     design system
assets/js/main.js                        interactions
assets/img/                              images WebP, logos PNG, image de partage
tools/content.py                         TOUT le contenu (textes, sociétés, projets, produits)
tools/build.py                           génère les pages depuis content.py
tools/map_data.json                      tracés de la carte (Natural Earth, domaine public)
tools/make_map.py                        régénère map_data.json
tools/process_images.py                  extraction + super-résolution (EDSR) des images
```

## Modifier le contenu

```bash
python3 tools/build.py      # après toute modification de tools/content.py
```

## Avant la mise en ligne

- **Images** : extraites des captures d'écran puis agrandies par super-résolution. Pour un rendu optimal,
  remplacer les fichiers de `assets/img/` par les originaux haute définition (mêmes noms, format WebP).
- **Contenus marqués `VERIFY`** dans `tools/content.py` : périmètre et activités de chaque société,
  rattachement des produits, localisation de Neystanak et d'Arna Nano Faravar, adresse e-mail.
- **Formulaire** : il ouvre la messagerie du visiteur (`mailto:`). Brancher un service d'envoi si besoin.
- Version persane (RTL) non incluse.
