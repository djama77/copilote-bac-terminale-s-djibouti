# Copilote Bac avec Google Gemini

## Fonctionnement

Le tuteur appelle directement `generateContent` de Google. Les instructions pédagogiques sont transmises dans `systemInstruction`. Les échanges deviennent des messages `user` et `model` ; les photos et pages PDF sont transmises en `inlineData` avec leur type MIME.

Le site et Android conservent le même point d’entrée `/api/tutor`. Aucun document DEKSAN n’est embarqué et aucune clé n’est placée dans le navigateur ou l’APK.

## Configuration serveur

- `GEMINI_API_KEY` : clé Google AI Studio, côté serveur uniquement.
- `GOOGLE_API_KEY` : alias accepté si la variable principale est absente.
- `GEMINI_MODEL` : modèle texte, par défaut `gemini-3.1-flash-lite`.
- `GEMINI_VISION_MODEL` : facultatif, pour un modèle Gemini visuel distinct.

Les restrictions de la clé doivent permettre l’API Generative Language. Le modèle doit être disponible pour le projet Google associé. Le code ne change pas automatiquement de fournisseur et n’active aucune facturation.

Compatibilité de migration : si les variables Google sont absentes, une clé de format Google `AIza...` enregistrée sous l’ancien nom `XAI_API_KEY` peut être utilisée. Une clé xAI n’est jamais envoyée à Google. Renommer ensuite cette variable en `GEMINI_API_KEY` dans Vercel ; il n’est pas nécessaire de publier sa valeur.

Après une modification des variables, redéployer le projet Vercel. Les anciens noms `GROK_MODEL` et `GROK_VISION_MODEL` ne sont plus utilisés.

## Réponses et erreurs

Seuls les fragments de réponse textuels sont renvoyés ; les éventuels fragments internes marqués `thought` sont ignorés. Une réponse bloquée est signalée, une réponse interrompue par la limite de sortie porte un avertissement et une erreur de quota renvoie HTTP 429.

Les journaux contiennent uniquement le modèle, le statut HTTP et une catégorie d’erreur. Ils ne contiennent ni les messages des élèves, ni la clé, ni le texte brut des erreurs Google.

## Validation

Les tests locaux utilisent un fournisseur simulé. Vérifier ensuite en ligne une question écrite, l’historique et une image de test non personnelle. La création d’une clé seule ne confirme pas sa disponibilité dans les variables de production.

Références : https://ai.google.dev/api/generate-content et https://ai.google.dev/gemini-api/docs/image-understanding
