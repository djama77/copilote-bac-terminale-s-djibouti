# Copilote Bac Terminale S — Djibouti

Projet pédagogique open source pour accompagner les élèves de Terminale S à Djibouti en Mathématiques, Physique, Chimie, SVT et Philosophie.

## [Premier bac blanc • Sujets et corrigés](content/premier-bac-blanc.md)

Dans l’application, ouvrir **Préparation au Bac → Premier bac blanc** et choisir une matière. Accès direct via `#premier-bac-blanc`. Les documents externes nécessitent une connexion.

## Préparation au Bac — V2.2

Le tableau de bord comprend un parcours **Préparation au Bac** :
- /preparation-bac : diagnostic, priorités par matière, planning et suivi des progrès ;
- /bac-blanc : simulation d'épreuve avec tentative avant correction ;
- /revision et /revision-espacee : renforcement et mémorisation ;
- /exo-type-bac : entraînement sur des exercices originaux ;
- /fiche-revision, /flashcards et /quiz-cours : consolidation des connaissances.

Le skill `skills/35_bac_preparation_coach/SKILL.md` orchestre les modules existants sans les dupliquer.

## Modèle de correction pédagogique structurée

Le skill `skills/36_correction_pedagogique_structuree/SKILL.md` définit le modèle de référence pour /photo-corrige et /corrige-annale :
- identification de la provenance et du statut du sujet/corrigé ;
- traitement de toutes les questions visibles dans l'ordre, y compris tous les exercices dans une seule réponse lorsque l'élève le demande ;
- méthode, données, formule/propriété, application, calculs détaillés, justification, conclusion encadrée et vérification ;
- bilan final des chapitres, formules à mémoriser et erreurs fréquentes ;
- interdiction d'inventer une donnée illisible, un barème ou une réponse ;
- distinction obligatoire entre corrigé officiel vérifié et « correction proposée par le Copilote — non officielle ».

Le même modèle est injecté dans le prompt système de `api/tutor.js`. Il constitue la référence pédagogique des prochaines corrections, toutes matières confondues, avec adaptation aux méthodes propres à chaque discipline.

### Modèle spécialisé SVT — Bac S Djibouti

Le skill `skills/37_modele_correction_svt_cripen/SKILL.md` complète le modèle général pour toutes les corrections de SVT. Il formalise :
- la restitution organisée des connaissances (introduction, mécanismes expliqués dans l'ordre, conclusion) ;
- l'analyse de chaque document : présentation, observation, interprétation, connaissances, mise en relation et conclusion ;
- la justification des QCM à partir des propositions réellement lisibles ;
- les méthodes propres aux graphiques et paléoclimats, à la génétique, à la méiose, aux caryotypes et aux problèmes biologiques ;
- la correction intégrale des sujets dans leur ordre, sans inventer de données ni de réponses.

Le modèle s'inspire notamment de la structure du Bac S SVT 2025 (méiose, paléoclimats, syndrome de De La Chapelle), sans réutiliser de réponses sans vérification du sujet et des documents originaux.

## Annales et corrigés SVT — Djibouti

La rubrique « Sujets et corrigés de SVT » donne accès directement à la page d'annales SVT de Djibouti, au portail Annales Bac Série S du CRIPEN et aux documents de correction SVT 2025 et 2023 référencés.

**Important :** la page CRIPEN est une source institutionnelle. La page DJIBSVT est une ressource pédagogique SVT associée à l'Inspection/MENFOP. Les fichiers Google Drive sont hébergés par un tiers. Leur provenance doit être vérifiée sur chaque document ; ils ne sont pas automatiquement qualifiés de corrigés officiels CRIPEN. Les liens externes peuvent changer ou demander une connexion.

## Exposé SVT — Lymphogranulomatose vénérienne (LGV)

Un dossier complet consacré à l’exposé sur la LGV est disponible dans `content/svt/expose-lymphogranulomatose-venerienne.md`. Il comprend l’introduction générale, la problématique, les quatre parties développées et leurs sous-parties, la conclusion, une bibliographie institutionnelle, une fiche de révision et des questions de compréhension. Le contenu est adapté au niveau Terminale S et s’appuie notamment sur l’OMS, le CDC et l’ECDC.

Le document présente la LGV comme une infection bactérienne causée par les sérovars L1, L2 et L3 de *Chlamydia trachomatis*. Les données épidémiologiques sont contextualisées et ne sont pas extrapolées à Djibouti en l’absence de données locales vérifiées. Les contenus pédagogiques ne remplacent pas un avis médical et les traitements ne doivent pas être entrepris sans professionnel de santé.

## Annales et corrigés Mathématiques — Bac S 2025

La rubrique « Mathématiques — Baccalauréat 2025 » de l'application donne accès aux sujets et corrigés du premier et du second tour publiés dans la rubrique Série S du CRIPEN. Les quatre PDF sont enregistrés dans le registre des sources avec leur tour et leur type (sujet / corrigé). Les deux sessions restent distinctes.

## Skills et commandes

Le dossier skills contient maintenant 37 modules déclarés dans `manifest.yaml`.

Commandes principales : /preparation-bac · /annales-svt · /bac-blanc · /revision · /revision-espacee · /exo-type-bac · /photo-corrige · /fiche-revision · /quiz-cours · /compare-programme

## Sources et règles

Priorité : documents fournis par l'utilisateur ; programme et ressources officielles CRIPEN/MENFOP ; annales CRIPEN et ressources pédagogiques SVT référencées avec provenance explicitée ; manuels et corrigés autorisés ; connaissances générales en complément.

Ne jamais prétendre qu'un contenu est CRIPEN officiel s'il ne vient pas d'une source CRIPEN/MENFOP vérifiable. Les PDF ne sont pas redistribués dans ce dépôt public.

## Interface web

- index.html : tableau de bord mobile-first, Préparation au Bac et Annales SVT ;
- styles.css : design responsive ;
- app.js : navigation, commandes, photo et ajout de sujet PDF ;
- manifest.webmanifest et sw.js : base PWA installable ;
- api/tutor.js : intégration Google Gemini API côté serveur.

La clé API reste exclusivement côté serveur. Ne jamais placer GEMINI_API_KEY dans le navigateur, GitHub Actions publiques ou l'APK.

Le chatbot utilise l'API Google Gemini via /api/tutor, avec historique multi-tours envoyé depuis le navigateur. Le modèle par défaut est gemini-3.1-flash-lite ; il peut être remplacé avec GEMINI_MODEL. La clé GEMINI_API_KEY doit être configurée exclusivement côté serveur dans Vercel.

### Questions, photos et PDF

Le web et l’application Android utilisent PDF.js 4.10.38 chargé depuis cdnjs. Le lecteur nécessite une connexion et un navigateur moderne. Sélectionner jusqu’à 6 pages consécutives d’un PDF de 15 Mo maximum. Chaque page est rendue en JPEG avec un extrait de texte si disponible. La requête totale est limitée à 4 Mo. En cas de dépassement, réduire la plage. Les images ne sont pas conservées dans l’historique. Les joindre à nouveau pour une question visuelle ultérieure.

Le fournisseur doit accepter les images sur generateContent. Configurer GEMINI_VISION_MODEL si le modèle visuel diffère du modèle texte. TUTOR_ALLOWED_ORIGINS est une liste séparée par des virgules pour les origines autorisées de l’application mobile. Le quota local limite chaque adresse à 12 appels par minute et par instance. Pour partager le compteur entre les instances, configurer ensemble UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN. Si ce service configuré est indisponible, l’appel IA est bloqué. Sans ces variables, le quota reste local et ne couvre pas les redémarrages. Configurer aussi un plafond de dépense chez le fournisseur.

Le serveur lit le manifeste, les modules, les commandes et les URL du registre au démarrage. Il sélectionne les instructions par commande et matière. Une URL référencée ne fournit pas le contenu du document au tuteur.

### Vérifications

Depuis la racine avec Node 22.12 ou supérieur, exécuter `node --test tests/*.test.mjs`. Les tests simulent les appels IA. En prévisualisation, vérifier une photo, un PDF texte avec graphique, une page scannée et un PDF de plus de 6 pages. Contrôler la lisibilité des axes et les numéros de page. Tester également le retour Accueil, la remise à zéro et les liens d’annales. L’APK utilise la même interface et le même lecteur PDF que le site. La compilation exige une URL API HTTPS définie par VITE_TUTOR_API_URL.

Pour obtenir une clé, créer un compte sur https://aistudio.google.com/api-keys puis générer une clé dans la rubrique API Keys. Ajouter cette clé dans Vercel > Settings > Environment Variables sous le nom GEMINI_API_KEY (Production), puis redéployer le backend. Ne jamais publier la clé dans GitHub ni dans le navigateur.

## Corrections fonctionnelles 2027

Consulter [les changements, la configuration et les limites](docs/VALIDATION_CORRECTIONS_2027.md). Les fichiers DEKSAN ne font pas partie de cette évolution. Les APK et les échanges réels avec le fournisseur doivent être vérifiés sur appareil avant une diffusion générale.
