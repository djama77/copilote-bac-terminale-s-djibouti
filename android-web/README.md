# Copilote Bac — Android

Android utilise la même interface et le même lecteur PDF que le site. Les anciens fichiers d’interface Android ont été remplacés par une préparation de la source commune.

## Construire

Avec Node 22 et Java 17 :

1. Installer les dépendances avec `npm install` dans ce dossier.
2. Définir `VITE_TUTOR_API_URL` sur l’URL HTTPS publique du serveur, terminée par `/api/tutor`.
3. Exécuter `npm run build`, puis `npx cap add android` lors de la première construction, ou `npx cap sync android` ensuite.
4. Compiler avec Gradle depuis le dossier Android généré.

`scripts/prepare-web.mjs` copie uniquement l’interface, le rendu, le manifeste et les icônes. Aucune clé API, instruction serveur ou ressource documentaire personnelle n’est embarquée.

Le serveur doit autoriser l’origine Capacitor `https://localhost`. Le lecteur PDF et le tuteur nécessitent une connexion. La compilation CI actuelle fournit un APK debug ; prévoir une signature release stable pour les mises à jour distribuées.

Le fichier de verrouillage Android n’a pas été généré dans l’environnement local sans accès au registre npm. La CI installe les dépendances déclarées avant de contrôler le bundle ; verrouiller ensuite les versions résolues avant une diffusion de production.
