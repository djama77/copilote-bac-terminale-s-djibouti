# Copilote Bac Terminale S — Djibouti

Projet pédagogique open source pour accompagner les élèves de Terminale S à Djibouti en Mathématiques, Physique, Chimie, SVT et Philosophie.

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

## Module transversal Français — Analyse de texte

Le dépôt inclut un module transversal d'analyse de texte et de langue, sans le présenter comme une matière officielle du Bac Série S. Le dossier `content/francais/` contient la fiche pédagogique du texte 9 « Au bout du petit matin… » d'Aimé Césaire : identification, consigne, relevé du champ lexical de la violence, classement selon les deux catégories du cahier, explications, conclusion, entraînement et quiz. Le skill `skills/38_francais_analyse_texte/SKILL.md` encadre la fidélité aux documents : aucune expression ne doit être inventée et les interprétations doivent être distinguées des citations. La fiche est issue des photos fournies par l'élève ; elle n'est pas un corrigé officiel CRIPEN.

## Exposé SVT — Lymphogranulomatose vénérienne (LGV)

Un dossier dédié à l’exposé sur la LGV est disponible dans `content/svt/expose-lymphogranulomatose-venerienne.md`. Le tableau de bord présente désormais son introduction, sa problématique et son plan en quatre parties. Un raccourci permet de demander à l’assistant de développer l’exposé au niveau Terminale S.

L’introduction présente la LGV comme une infection bactérienne causée par certaines souches de *Chlamydia trachomatis*. Les développements doivent s’appuyer sur des sources médicales fiables et récentes ; les contenus générés par l’IA ne sont pas présentés comme des sources médicales officielles.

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

Le chatbot utilise l'API Google Gemini generateContent via /api/tutor, avec historique multi-tours envoyé depuis le navigateur, lecture de photos et de sujets PDF. Le modèle par défaut est gemini-3.1-flash-lite ; il peut être remplacé avec GEMINI_MODEL. La clé GEMINI_API_KEY doit être configurée côté serveur dans Vercel.

Après ajout ou modification des variables d'environnement, redéployer le backend. Pour obtenir une clé, utiliser https://aistudio.google.com/apikey et l'ajouter dans Vercel > Settings > Environment Variables (Production).
