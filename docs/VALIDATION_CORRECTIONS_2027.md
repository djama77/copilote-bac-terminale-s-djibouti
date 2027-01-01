# Corrections fonctionnelles — 1er janvier 2027

Cette évolution ne contient aucun fichier du dossier DEKSAN.

## Changements
- Pièces jointes : lecture des images et de 1 à 6 pages PDF, texte et figures conservés.
- Instructions pédagogiques : chargement effectif du manifeste et des 37 modules ; sélection par commande et matière.
- Discussion : annulation des réponses tardives, pièces jointes effacées, brouillon conservé après erreur, historique corrompu ignoré.
- Configuration unique Google Gemini : GEMINI_API_KEY, GEMINI_MODEL et GEMINI_VISION_MODEL côté serveur.
- Android : construction depuis la même interface que le site, avec URL API injectée au moment de la compilation.
- Limites : 4 Mo par requête, 12 demandes par minute par adresse et instance ; compteur partagé facultatif via Upstash Redis REST.
- Les échecs du compteur partagé configuré bloquent l’appel au fournisseur.
- Rendu des listes, tableaux et formules sans insertion de HTML fourni par le modèle.
- PWA : icônes PNG, cache de l’interface ; le tuteur IA et les documents externes nécessitent une connexion.
- Mathématiques 2025 : correction numérique de u3, avec réserve sur le PDF source.

## Configuration
Copier les noms de .env.example dans les variables serveur, sans publier les valeurs.
TUTOR_ALLOWED_ORIGINS accepte des origines exactes supplémentaires. L’origine du site et les origines Capacitor par défaut sont prises en charge.
UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN sont facultatives mais doivent être renseignées ensemble pour un quota distribué. Aucun service n’est créé par le code.
Configurer un plafond de dépense chez le fournisseur. CORS ne constitue pas une authentification.
L’URL Android est publique ; elle ne doit contenir aucun secret.

## Vérifications locales et CI
Les tests simulent les services IA et Redis : ils ne facturent aucun appel.
La construction Android est vérifiée en CI avec le lecteur web partagé.
Avant une diffusion générale, vérifier sur un appareil : photo lisible, graphique, PDF scanné, pages choisies, installation et mise à jour de l’APK.
Les APK de ce workflow sont des versions debug. Une distribution de production exige une signature release stable.

## Limites explicites
Les documents et images ne restent pas joints aux tours suivants ; les joindre à nouveau pour une nouvelle question visuelle.
Les URL du registre sont des références, pas une recherche documentaire dans leur contenu.
PDF.js et le rendu mathématique facultatif sont chargés depuis des CDN en ligne ; le texte reste visible si le rendu mathématique échoue.
Les modes quiz, simulation et révision sont pédagogiques : ils ne constituent pas un tableau de suivi structuré.
