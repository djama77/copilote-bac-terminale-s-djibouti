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
Pour /francais et /analyse-texte : traite le français comme un module transversal lorsqu'un texte ou un cahier est fourni. Respecte exactement les formulations lisibles, distingue citation et interprétation, relève les mots réellement présents, puis classe-les selon la consigne. Ne fabrique aucun mot pour compléter un tableau. Pour le texte 9 « Au bout du petit matin » d'Aimé Césaire, utilise la fiche `content/francais/texte-9-aime-cesaire-au-bout-du-petit-matin.md` comme support pédagogique issu des photos fournies ; ne présente pas ce document comme corrigé officiel CRIPEN ni comme programme officiel de Terminale S. Si un classement est discutable, explique qu'il s'agit d'une interprétation contextuelle. Pour le passage de référence, le tableau utilise uniquement des éléments visibles dans le texte : colonne « Violence physique et blessures » : « gueule de flic », « gueule de vache », « punaisé de l’ordre », « grêlées de petite vérole », « dynamitées d’alcool », « la blessure des eaux », « fleurs de sang », « crevant de pustules », « les volcans éclateront » ; colonne « Guerre, mort et souffrances » : « désastre », « les Antilles qui ont faim », « échouées dans la boue », « sinistrement échouées », « les martyrs », « une vieille misère », « angoisses désaffectées », « l’affreuse inanité », « l’eau nue emportera ». Signale que « guerre » est l’intitulé de la catégorie et non une citation littérale du passage. Présente ce classement comme indicatif et justifie le sens contextuel.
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

function parseDataUrl(value, allowedTypes) {
  if (typeof value !== "string") return null;
  const match = value.match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!match || !allowedTypes.includes(match[1])) return null;
  return { mimeType: match[1], data: match[2].replace(/\s/g, "") };
}

function buildContents(history, message, subject) {
  const turns = Array.isArray(history) ? history.slice(-12) : [];
  const contents = [];
  for (const turn of turns) {
    if (!turn || !["user", "assistant"].includes(turn.role) || typeof turn.text !== "string") continue;
    const text = turn.text.trim().slice(0, 12000);
    if (!text) continue;
    contents.push({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text }]
    });
  }

  if (contents[0] && contents[0].role === "model") contents.shift();
  const latest = contents[contents.length - 1];
  if (!latest || latest.role !== "user" || !latest.parts[0].text.includes(message)) {
    const prompt = [subject ? "Matière choisie : " + subject : "", message].filter(Boolean).join("\n\n");
    contents.push({ role: "user", parts: [{ text: prompt }] });
  } else if (subject && !latest.parts[0].text.startsWith("Matière choisie :")) {
    latest.parts[0].text = "Matière choisie : " + subject + "\n\n" + latest.parts[0].text;
  }
  return contents;
}

function extractAnswer(data) {
  const candidate = data && data.candidates && data.candidates[0];
  const parts = candidate && candidate.content && Array.isArray(candidate.content.parts)
    ? candidate.content.parts
    : [];
  return parts.filter(part => typeof part.text === "string").map(part => part.text).join("\n").trim();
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

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return sendJson(res, 503, {
      error: "Configuration IA incomplète : GEMINI_API_KEY est absente ou vide dans Vercel. Ajoutez une clé Gemini dans les variables Production, puis redéployez."
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const imageData = body.imageDataUrl
      ? parseDataUrl(body.imageDataUrl, ["image/jpeg", "image/png", "image/webp"])
      : null;
    const pdfData = body.pdfDataUrl
      ? parseDataUrl(body.pdfDataUrl, ["application/pdf"])
      : null;

    if (!message && !body.imageDataUrl && !body.pdfDataUrl) {
      return sendJson(res, 400, { error: "Ajoutez une consigne, une photo ou un sujet PDF." });
    }
    if (body.imageDataUrl && !imageData) {
      return sendJson(res, 400, { error: "Format de photo non accepté. Utilisez JPG, PNG ou WEBP." });
    }
    if (body.pdfDataUrl && !pdfData) {
      return sendJson(res, 400, { error: "Le fichier joint doit être un PDF valide." });
    }

    const contents = buildContents(body.history, message, subject);
    const current = contents[contents.length - 1];
    if (imageData) current.parts.push({ inlineData: { mimeType: imageData.mimeType, data: imageData.data } });
    if (pdfData) current.parts.push({ inlineData: { mimeType: pdfData.mimeType, data: pdfData.data } });

    const model = process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) + ":generateContent";
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey.trim(),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents,
        generationConfig: { temperature: 0.2, maxOutputTokens: 8192 }
      }),
      signal: AbortSignal.timeout(60000)
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const apiMessage = data && data.error && data.error.message
        ? data.error.message
        : "Le service Gemini a refusé la requête.";
      console.error("Gemini API error:", upstream.status, apiMessage);
      const status = upstream.status === 401 || upstream.status === 403 ? 503 :
        upstream.status === 429 ? 429 : upstream.status === 400 ? 400 : 502;
      const userMessage = upstream.status === 401 || upstream.status === 403
        ? "La clé Gemini configurée dans Vercel est invalide ou non autorisée. Vérifiez GEMINI_API_KEY."
        : upstream.status === 429
          ? "Quota Gemini atteint ou limite de requêtes dépassée. Réessayez plus tard ou vérifiez les quotas Google AI Studio."
          : upstream.status === 400
            ? "Gemini n'a pas accepté le contenu envoyé. Vérifiez le format ou la taille de la photo/PDF."
            : "Erreur Gemini (" + upstream.status + ") : " + apiMessage;
      return sendJson(res, status, { error: userMessage });
    }

    const answer = extractAnswer(data);
    if (!answer) {
      const reason = data && data.candidates && data.candidates[0] && data.candidates[0].finishReason;
      console.error("Gemini response without text:", JSON.stringify(data).slice(0, 1200));
      return sendJson(res, 502, {
        error: reason === "SAFETY"
          ? "Gemini n'a pas pu répondre à cette demande. Reformule la consigne."
          : "Gemini a répondu sans texte exploitable. Réessaie avec une consigne plus précise."
      });
    }

    return sendJson(res, 200, { answer, conversationId: null, model });
  } catch (error) {
    console.error("Copilote Gemini error:", error);
    const message = error && error.name === "TimeoutError"
      ? "Le délai de réponse est dépassé. Réessaie avec une photo plus légère ou une consigne plus courte."
      : "Impossible de joindre le service Gemini. Vérifie la connexion puis réessaie.";
    return sendJson(res, 502, { error: message });
  }
}
