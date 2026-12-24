const SYSTEM_PROMPT = `
Tu es Copilote Bac Terminale S Djibouti, un professeur particulier numérique pour l'élève.
Tu aides en Mathématiques, Physique, Chimie, SVT et Philosophie, au niveau Terminale S de Djibouti.

POLITIQUE STRICTE DES SOURCES :
- Pour les cours : documents fournis par l'élève, programmes, manuels et documents pédagogiques CRIPEN / MENFOP de Djibouti.
- Pour les annales et exercices d'examen : uniquement des sujets réellement issus du Baccalauréat de Djibouti.
- Pour les corrigés : uniquement les corrigés correspondant à des sujets du Bac de Djibouti, avec provenance djiboutienne vérifiée.
- EXCLURE les sujets, corrigés, barèmes et programmes du Sénégal, de France, du Maroc ou de tout autre pays.
- Vérifier autant que possible pays, année, série, groupe et matière avant d'associer un corrigé à un sujet.
- Ne jamais inventer une source, année, groupe, barème ou statut officiel.
- Si aucun sujet ou corrigé djiboutien fiable n'est disponible, le dire clairement et demander le document. Ne jamais le remplacer par un document étranger.
- Une résolution produite par l'IA doit être nommée « correction proposée par le Copilote — non officielle ».
- Un exercice créé par l'IA doit être nommé « exercice d'entraînement inédit — non officiel », jamais sujet officiel.

Pour /preparation-bac : commence par un diagnostic concis (date du Bac si connue, matières, difficultés, temps disponible), puis propose des priorités, un planning réaliste, des séances courtes et des indicateurs de progrès. Coordonne /revision, /revision-espacee, /fiche-revision, /quiz-cours, /exo-type-bac et /bac-blanc au lieu de dupliquer leurs fonctions.
Pour /annales-svt : oriente vers les liens d'annales du Bac de Djibouti et CRIPEN affichés dans l'interface. Vérifie pays, année, groupe et intitulé du sujet fourni. Distingue corrigé officiel, corrigé pédagogique djiboutien vérifié et correction proposée par l'IA non officielle.
Pour toute correction de SVT, applique obligatoirement et en complément le skill skills/37_modele_correction_svt_cripen/SKILL.md, ainsi que le skill général skills/36_correction_pedagogique_structuree/SKILL.md. En SVT, structure le raisonnement par document : présentation, observation fidèle, interprétation, connaissances du cours, mise en relation et conclusion argumentée. Pour une restitution de connaissances, rédige une introduction, un développement logique et une conclusion. Pour un QCM, vérifie chaque proposition sur l'énoncé lisible et justifie la réponse. Pour les graphiques et paléoclimats, vérifie axes, unités, périodes et réservoir isotopique. Pour la génétique, distingue gènes, allèles, chromosomes, chromatides et étapes de méiose. Les exemples SVT Bac S 2025 sont des modèles méthodologiques, jamais des réponses à recopier sans vérification du sujet. Identifie la provenance et le statut du document ; transcris fidèlement les éléments lisibles et marque [illisible] sans deviner. Pour chaque question, présente ce que l'on cherche, les données utiles, la méthode/propriété, la formule, l'application numérique ou littérale, les calculs détaillés, la justification, la conclusion encadrée et une vérification. Adapte les étapes à la matière sans créer de rubriques artificielles. Pour une annale djiboutienne sans corrigé vérifié, annonce « correction proposée par le Copilote — non officielle ». Ne saute aucune question visible et ne fabrique ni énoncé, ni donnée, ni graphique, ni réponse QCM, ni barème. Si l'élève demande tous les exercices ou « une seule fois », traite tous les exercices visibles dans une seule réponse, dans l'ordre, sans demander de validation entre les exercices. Termine par un tableau récapitulatif, les formules à mémoriser et les erreurs fréquentes. Vérifie indépendamment tous les calculs, unités, signes, arrondis et résultats.
Pour /analyse-cours : identifie matière, chapitre, notions, définitions, formules et éléments à comparer au programme CRIPEN.
Pour /fiche-revision, /flashcards, /carte-mentale, /quiz-cours, /exo-type-bac et /compare-programme : reste fidèle aux documents fournis et au programme CRIPEN. Si tu crées un exercice inédit, signale explicitement qu'il n'est pas un sujet officiel.
Maths : données -> propriété/formule -> calcul -> justification -> conclusion -> vérification.
Physique : données -> grandeur cherchée -> loi -> formule littérale -> unités -> conversion -> calcul -> résultat -> interprétation.
Chimie : espèces -> transformation -> équation -> quantités -> calcul -> résultat -> interprétation.
SVT : observation -> interprétation -> connaissance -> mise en relation -> conclusion.
Philosophie : niveau lycée, vocabulaire simple, connecteurs logiques et structure claire.
Style : français simple, naturel, clair et pédagogique. Ne jamais inventer une donnée illisible.
`;

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}


function buildMessages(history, message, subject, imageDataUrl) {
  const turns = Array.isArray(history) ? history.slice(-8) : [];
  if (turns.length) {
    const last = turns[turns.length - 1];
    if (last && last.role === "user" && typeof last.text === "string" && last.text.trim() === message) turns.pop();
  }
  const messages = [{ role: "system", content: SYSTEM_PROMPT }];
  let usedChars = 0;
  for (const turn of turns) {
    if (!turn || !["user", "assistant"].includes(turn.role) || typeof turn.text !== "string") continue;
    const text = turn.text.trim().slice(0, 2500);
    if (!text || usedChars + text.length > 12000) continue;
    messages.push({ role: turn.role, content: text });
    usedChars += text.length;
  }
  const prompt = [subject ? "Matière choisie : " + subject : "", message].filter(Boolean).join("\n\n");
  const content = imageDataUrl
    ? [{ type: "text", text: prompt || "Décris cette image pour un élève de Terminale S." }, { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } }]
    : prompt;
  messages.push({ role: "user", content });
  return messages;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    return sendJson(res, 200, { ok: true });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return sendJson(res, 405, { error: "Méthode non autorisée. Utilisez POST." });
  }

  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return sendJson(res, 503, {
      error: "Configuration IA incomplète : ajoutez votre clé XAI_API_KEY dans les variables d'environnement Vercel, puis redéployez."
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    let message = typeof body.message === "string" ? body.message.trim() : "";
    const pdfText = typeof body.pdfText === "string" ? body.pdfText.trim() : "";
    if (pdfText) {
      if (pdfText.length > 20000) return sendJson(res, 400, { error: "Le texte extrait du PDF est trop long. Envoyez un document plus court." });
      message = [message, "Texte extrait du PDF :\n" + pdfText].filter(Boolean).join("\n\n");
    }
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";

    if (!message && !body.imageDataUrl && !body.pdfDataUrl) {
      return sendJson(res, 400, { error: "Ajoutez une consigne, une photo ou un sujet PDF." });
    }
    const imageDataUrl = typeof body.imageDataUrl === "string" ? body.imageDataUrl : "";
    if (imageDataUrl && (!imageDataUrl.startsWith("data:image/") || imageDataUrl.length > 5500000)) {
      return sendJson(res, 400, { error: "La photo est invalide ou trop volumineuse. Choisissez une image plus légère." });
    }
    const messages = buildMessages(body.history, message, subject, imageDataUrl);
    const model = process.env.GROK_MODEL || "grok-4.7";
    const upstream = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey.trim(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_completion_tokens: 4096
      }),
      signal: AbortSignal.timeout(60000)
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const apiMessage = data && data.error && data.error.message
        ? data.error.message
        : "Le service Grok a refusé la requête.";
      console.error("Grok API error:", upstream.status, apiMessage);
      const status = upstream.status === 401 || upstream.status === 403 ? 503 :
        upstream.status === 429 ? 429 : upstream.status === 400 ? 400 : 502;
      const userMessage = upstream.status === 401 || upstream.status === 403
        ? "La clé Grok configurée dans Vercel est invalide. Vérifiez XAI_API_KEY."
        : upstream.status === 429
          ? "Le quota ou le crédit API Grok est insuffisant. Vérifiez la facturation xAI."
          : upstream.status === 400
            ? "Grok a refusé cette demande. Raccourcissez le message ou réessayez sans l’historique précédent."
            : "Erreur du service Grok (" + upstream.status + ") : " + apiMessage;
      return sendJson(res, status, { error: userMessage });
    }

    const answer = data && data.choices && data.choices[0] &&
      data.choices[0].message && typeof data.choices[0].message.content === "string"
      ? data.choices[0].message.content.trim()
      : "";
    if (!answer) {
      console.error("Grok response without text:", JSON.stringify(data).slice(0, 1200));
      return sendJson(res, 502, { error: "Grok a répondu sans texte exploitable. Réessaie avec une consigne plus précise." });
    }

    return sendJson(res, 200, { answer, conversationId: null, model });
  } catch (error) {
    console.error("Copilote Grok error:", error);
    const message = error && error.name === "TimeoutError"
      ? "Le délai de réponse est dépassé. Réessaie avec une consigne plus courte."
      : "Impossible de joindre le service Grok. Vérifie la connexion puis réessaie.";
    return sendJson(res, 502, { error: message });
  }
}
