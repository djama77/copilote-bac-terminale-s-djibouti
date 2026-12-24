const actionCards=document.querySelectorAll("[data-command]");
const subjectButtons=document.querySelectorAll("[data-subject]");
const promptInput=document.getElementById("promptInput");
const sendBtn=document.getElementById("sendBtn");
const photoInput=document.getElementById("photoInput");
const cameraInput=document.getElementById("cameraInput");
const pdfInput=document.getElementById("pdfInput");
const preview=document.getElementById("previewImage");
const pdfPreviewName=document.getElementById("pdfPreviewName");
const attachmentPreview=document.getElementById("attachmentPreview");
const removeImage=document.getElementById("removeImage");
const demoResponse=document.getElementById("demoResponse");
const demoText=document.getElementById("demoText");
const responseTitle=document.getElementById("responseTitle");
const responseNote=document.getElementById("responseNote");
const statusText=document.getElementById("statusText");
const chatHistory=document.getElementById("chatHistory");
const newChatBtn=document.getElementById("newChatBtn");

let selectedSubject="";
let selectedFile=null;
let selectedPdf=null;
let conversationId=localStorage.getItem("copiloteConversationId") || null;
let localMessages=JSON.parse(localStorage.getItem("copiloteMessages") || "[]");

function saveMessages(){
  localStorage.setItem("copiloteMessages", JSON.stringify(localMessages.slice(-40)));
}

function renderMessages(){
  if(!chatHistory)return;
  chatHistory.innerHTML="";
  localMessages.forEach(msg=>{
    const bubble=document.createElement("div");
    bubble.className=`chat-bubble ${msg.role}`;
    const label=document.createElement("strong");
    label.textContent=msg.role==="user" ? "Deksan" : "Copilote";
    const text=document.createElement("p");
    text.textContent=msg.text;
    bubble.append(label,text);
    chatHistory.appendChild(bubble);
  });
  if(localMessages.length) chatHistory.scrollTop=chatHistory.scrollHeight;
}
renderMessages();

newChatBtn?.addEventListener("click",()=>{
  conversationId=null;
  localMessages=[];
  localStorage.removeItem("copiloteConversationId");
  localStorage.removeItem("copiloteMessages");
  renderMessages();
  demoResponse.hidden=true;
  statusText.textContent="Nouvelle conversation";
  promptInput.value="";
  promptInput.focus();
});

actionCards.forEach(card=>{
  card.addEventListener("click",()=>{
    const command=card.dataset.command;
    const title=card.querySelector(".title")?.textContent?.trim()||"";
    promptInput.value=`${command} ${selectedSubject ? "— "+selectedSubject+" — " : "— "}`;
    promptInput.focus();
    statusText.textContent=title;
    document.getElementById("assistantPanel").scrollIntoView({behavior:"smooth",block:"center"});
  });
});

subjectButtons.forEach(btn=>{
  btn.addEventListener("click",()=>{
    subjectButtons.forEach(b=>b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedSubject=btn.dataset.subject;
    promptInput.value=`/cours — ${selectedSubject} — `;
    statusText.textContent=`Matière : ${selectedSubject}`;
    promptInput.focus();
  });
});

pdfInput?.addEventListener("change",e=>{
  selectedPdf=e.target.files?.[0]||null;
  if(!selectedPdf)return;
  if(selectedPdf.type!=="application/pdf" || selectedPdf.size>2_700_000){
    selectedPdf=null;
    pdfInput.value="";
    statusText.textContent="Choisir un PDF de moins de 2,7 Mo";
    return;
  }
  selectedFile=null;
  photoInput.value="";
  preview.removeAttribute("src");
  attachmentPreview.hidden=false;
  preview.style.display="none";
  attachmentPreview.dataset.pdfName=selectedPdf.name;
  if(pdfPreviewName)pdfPreviewName.textContent=`PDF sélectionné : ${selectedPdf.name}`;
  statusText.textContent=`PDF prêt : ${selectedPdf.name}`;
  if(!promptInput.value.trim()) promptInput.value="/corrige-annale — Corrige toutes les questions du sujet, étape par étape.";
});

function handlePhotoSelection(e){
  const file=e.target.files?.[0]||null;
  if(!file)return;
  if(!file.type.startsWith("image/") || file.size > 4_000_000){
    statusText.textContent="Choisir une image de moins de 4 Mo";
    photoInput.value="";
    if(cameraInput)cameraInput.value="";
    selectedFile=null;
    return;
  }
  selectedFile=file;
  selectedPdf=null;
  if(pdfInput)pdfInput.value="";
  if(pdfPreviewName)pdfPreviewName.textContent="";
  attachmentPreview.dataset.pdfName="";
  preview.style.display="";
  const url=URL.createObjectURL(selectedFile);
  preview.src=url;
  preview.onerror=()=>{preview.style.display="none";statusText.textContent="Aperçu indisponible, mais la photo peut être envoyée.";};
  preview.onload=()=>{preview.style.display="";};
  attachmentPreview.hidden=false;
  if(!promptInput.value.trim()) promptInput.value="/photo-corrige — ";
  statusText.textContent="Photo prête";
}
photoInput.addEventListener("change",handlePhotoSelection);
cameraInput?.addEventListener("change",handlePhotoSelection);

removeImage.addEventListener("click",()=>{
  selectedFile=null;
  selectedPdf=null;
  photoInput.value="";
  if(cameraInput)cameraInput.value="";
  if(pdfInput)pdfInput.value="";
  preview.src="";
  preview.style.display="";
  attachmentPreview.dataset.pdfName="";
  if(pdfPreviewName)pdfPreviewName.textContent="";
  attachmentPreview.hidden=true;
});

async function extractPdfText(file){
  if(!window.pdfjsLib) throw new Error("Le lecteur PDF n’est pas chargé. Rechargez la page avec une connexion Internet.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf=await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  if(pdf.numPages>20) throw new Error("Le PDF contient plus de 20 pages. Envoyez-le en plusieurs parties.");
  const pages=[];
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n);
    const content=await page.getTextContent();
    const line=content.items.map(item=>item.str||"").join(" ").trim();
    if(line) pages.push("Page "+n+" : "+line);
  }
  const text=pages.join("\n\n").slice(0,20000);
  if(!text.trim()) throw new Error("Ce PDF semble être un scan sans texte sélectionnable. Envoyez des photos nettes de ses pages.");
  return text;
}

async function fileToDataUrl(file){
  if(file.type.startsWith("image/") && "createImageBitmap" in window){
    try{
      const bitmap=await createImageBitmap(file);
      const maxSide=1800;
      const scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const context=canvas.getContext("2d");
      context.drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close?.();
      return canvas.toDataURL("image/jpeg",0.82);
    }catch(error){
      console.warn("Compression photo impossible, envoi du fichier original.",error);
    }
  }
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;
    reader.readAsDataURL(file);
  });
}

function setResponse(title,text,note=""){
  responseTitle.textContent=title;
  demoText.textContent=text;
  responseNote.textContent=note;
  demoResponse.hidden=false;
}

sendBtn.addEventListener("click",async()=>{
  const text=promptInput.value.trim();
  if(!text && !selectedFile && !selectedPdf){
    promptInput.focus();
    return;
  }

  const userText=text || "/photo-corrige — Corrige cet exercice étape par étape.";
  localMessages.push({role:"user",text:userText});
  saveMessages();
  renderMessages();

  sendBtn.disabled=true;
  sendBtn.textContent="Envoi…";
  statusText.textContent="Grok prépare la réponse…";
  setResponse("Copilote Bac","Analyse en cours…","");

  try{
    const imageDataUrl=selectedFile ? await fileToDataUrl(selectedFile) : null;
    const pdfText=selectedPdf ? await extractPdfText(selectedPdf) : "";
    const response=await fetch("/api/tutor",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        message:userText,
        imageDataUrl,
        pdfText,
        subject:selectedSubject || null,
        history:localMessages.slice(-12).map(({role,text})=>({role,text}))
      })
    });

    const data=await response.json().catch(()=>({}));
    if(!response.ok){
      throw new Error(data.error || "Impossible de joindre le service Grok.");
    }

    conversationId=null;
    localStorage.removeItem("copiloteConversationId");

    const answer=data.answer || "Aucune réponse.";
    localMessages.push({role:"assistant",text:answer});
    saveMessages();
    renderMessages();

    setResponse("Réponse du Copilote",answer,`Modèle : ${data.model || "Grok"}`);
    statusText.textContent="Réponse reçue";
    promptInput.value="";
    selectedFile=null;
    selectedPdf=null;
    photoInput.value="";
    if(cameraInput)cameraInput.value="";
    if(pdfInput)pdfInput.value="";
    preview.src="";
    preview.style.display="";
    attachmentPreview.dataset.pdfName="";
    if(pdfPreviewName)pdfPreviewName.textContent="";
    attachmentPreview.hidden=true;
  }catch(error){
    const msg=error?.message || "Une erreur est survenue.";
    localMessages.push({role:"assistant",text:`Erreur : ${msg}`});
    saveMessages();
    renderMessages();
    setResponse("Erreur du Copilote",msg,"Le service utilisé est Grok. Vérifiez XAI_API_KEY dans Vercel si le problème persiste.");
    statusText.textContent="Erreur";
  }finally{
    sendBtn.disabled=false;
    sendBtn.textContent="Envoyer";
  }
});

promptInput.addEventListener("keydown",e=>{
  if((e.ctrlKey || e.metaKey) && e.key==="Enter") sendBtn.click();
});

document.querySelectorAll("[data-scroll]").forEach(btn=>{
  btn.addEventListener("click",()=>{
    const id=btn.dataset.scroll;
    const target=id==="subjects"?document.querySelector(".subjects"):document.getElementById(id);
    target?.scrollIntoView({behavior:"smooth",block:"start"});
  });
});

let deferredPrompt;
const installBtn=document.getElementById("installBtn");
window.addEventListener("beforeinstallprompt",e=>{
  e.preventDefault();
  deferredPrompt=e;
  installBtn.hidden=false;
});
installBtn.addEventListener("click",async()=>{
  if(!deferredPrompt)return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt=null;
  installBtn.hidden=true;
});

if("serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register(new URL("./sw.js", document.baseURI).href).catch(()=>{}));
}
