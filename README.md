# MABNA Holding — site vitrine

Site statique (HTML/CSS/JS, sans dépendance) : page d'accueil du holding + une page de présentation par société.

```
index.html                 Accueil : hero, chiffres clés, 5 métiers, sociétés, atlas des projets, produits, contact
companies/*.html           7 pages société (générées)
assets/css/style.css       Design system (thème clair / sombre / auto)
assets/js/main.js          Interactions (menu mobile, thème, filtres projets + carte, fiche produit, formulaire)
assets/img/                Images, logos (PNG transparents, inversés automatiquement en mode sombre)
tools/content.py           TOUT le contenu (textes, sociétés, projets, produits)
tools/build.py             Génère index.html et companies/*.html depuis content.py
tools/crop_assets.py       Découpe les images depuis les captures d'écran de référence
```

## Modifier le contenu

1. Éditer `tools/content.py`
2. `python3 tools/build.py`
3. Ouvrir `index.html` dans un navigateur (aucun serveur requis)

## À faire avant mise en ligne

- **Images** : elles ont été extraites des captures d'écran (résolution limitée). Remplacer les fichiers
  de `assets/img/` par les originaux haute définition, en gardant les mêmes noms.
- **Contenus marqués `VERIFY`** dans `content.py` : rattachement des produits et métiers à chaque société,
  localisation de *Neystanak Copper Mine* et *Arna Nano Faravar*, adresse e‑mail de contact.
  Les textes de présentation des sociétés sont des propositions rédigées à partir de leur nom et de leur métier.
- **Formulaire** : il ouvre la messagerie du visiteur (`mailto:`). Brancher un service d'envoi
  (Formspree, backend…) si un envoi direct est souhaité.
- Version persane (Fa) non incluse.
