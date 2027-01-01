import {renderAnswer} from './lib/render.mjs';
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

const nativeApp=Boolean(window.Capacitor?.isNativePlatform?.());
const tutorUrl=nativeApp ? (document.querySelector('meta[name="tutor-api-url"]')?.content || '') : '/api/tutor';
let selectedSubject="";
let selectedFile=null;
let selectedPdf=null;
const pages=document.getElementById("pages");
const pageRange=document.getElementById("pageRange");
let pending=null;
let previewUrl=null;
let localMessages=[];
try{
  const saved=JSON.parse(localStorage.getItem("copiloteMessages") || "[]");
  if(Array.isArray(saved)) localMessages=saved.filter(m=>m && ["user","assistant"].includes(m.role) && typeof m.text==="string").slice(-40);
}catch{ /* Navigation privée ou ancien format. */ }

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
    label.textContent=msg.role==="user" ? "Moi" : "Copilote";
    const text=document.createElement(msg.role==="assistant" ? "div" : "p");
    if(msg.role==="assistant") renderAnswer(text,msg.text); else text.textContent=msg.text;
    bubble.append(label,text);
    chatHistory.appendChild(bubble);
  });
  if(localMessages.length) chatHistory.scrollTop=chatHistory.scrollHeight;
}
renderMessages();

newChatBtn?.addEventListener("click",()=>{
  pending?.abort();
  pending=null;
  sendBtn.disabled=false;
  sendBtn.textContent="Envoyer";
  clearAttachment();
  selectedSubject="";
  subjectButtons.forEach(b=>b.classList.remove("selected"));
  localMessages=[];
  try{
    localStorage.removeItem("copiloteConversationId");
    localStorage.removeItem("copiloteMessages");
  }catch{ /* Le stockage peut être désactivé. */ }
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
    promptInput.value=`${command} — `;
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
    if(!promptInput.value.trim()) promptInput.value="/cours — ";
    statusText.textContent=`Matière : ${selectedSubject}`;
    promptInput.focus();
  });
});

function clearAttachment(){
  selectedPdf=selectedFile=null;
  for(const input of [photoInput,cameraInput,pdfInput]) input.value="";
  if(previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl=null;
  preview.removeAttribute("src");
  preview.hidden=pageRange.hidden=attachmentPreview.hidden=true;
  pdfPreviewName.textContent=pages.value="";
}

pdfInput.addEventListener("change",e=>{
  const file=e.target.files[0];
  if(!file)return;
  clearAttachment();
  if(file.type!=="application/pdf" || file.size>15000000){
    statusText.textContent="Choisis un PDF de 15 Mo maximum.";
    return;
  }
  selectedPdf=file;
  pageRange.hidden=attachmentPreview.hidden=false;
  pdfPreviewName.textContent=file.name;
  statusText.textContent="Toutes les pages si le PDF en contient 6 ou moins.";
});

function handlePhotoSelection(e){
  const file=e.target.files[0];
  if(!file)return;
  clearAttachment();
  if(!file.type.startsWith("image/") || file.size>10000000){
    statusText.textContent="Choisis une image de 10 Mo maximum.";
    return;
  }
  selectedFile=file;
  preview.src=previewUrl=URL.createObjectURL(file);
  preview.hidden=attachmentPreview.hidden=false;
  statusText.textContent="Photo prête";
}
photoInput.addEventListener("change",handlePhotoSelection);
cameraInput.addEventListener("change",handlePhotoSelection);
removeImage.addEventListener("click",()=>{
  clearAttachment();
  statusText.textContent="Document retiré";
});

function pageNumbers(range,total){
  const match=/^(\d+)(?:\s*-\s*(\d+))?$/.exec(range.trim() || "1-"+total);
  const start=Number(match?.[1]), end=Number(match?.[2] || start);
  if(!match || start<1 || end<start || end>total || end-start>=6)
    throw new Error("Ce PDF contient "+total+" page(s). Choisis 1 à 6 pages consécutives, par exemple 1-"+Math.min(total,6)+".");
  return Array.from({length:end-start+1},(_,i)=>i+start);
}

async function readPdf(file,range,signal){
  const base="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/";
  const pdfjs=await import(/* @vite-ignore */ base+"pdf.min.mjs").catch(()=>{
    throw new Error("Lecteur PDF indisponible. Vérifie ta connexion ou envoie une photo.");
  });
  pdfjs.GlobalWorkerOptions.workerSrc=base+"pdf.worker.min.mjs";
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false});
  const images=[],texts=[];
  try{
    const pdf=await task.promise;
    for(const n of pageNumbers(range,pdf.numPages)){
      signal.throwIfAborted();
      const page=await pdf.getPage(n);
      const original=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:1800/Math.max(original.width,original.height)});
      const canvas=document.createElement("canvas");
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      try{
        await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
        images.push(canvas.toDataURL("image/jpeg",0.83));
        const content=await page.getTextContent().catch(()=>({items:[]}));
        const text=content.items.map(item=>item.str || "").join(" ");
        texts.push("Page "+n+" : "+text.slice(0,4900)+(text.length>4900?" [suite sur image]":""));
      }finally{
        canvas.width=canvas.height=0;
        page.cleanup();
      }
    }
    return {images,pdfText:texts.join("\n")};
  }finally{
    await task.destroy();
  }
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
  if(pending)return;
  const text=promptInput.value.trim();
  if(!text && !selectedFile && !selectedPdf){
    promptInput.focus();
    return;
  }

  if(!tutorUrl){
    setResponse('Copilote Bac','Le tuteur Android est indisponible. Installe une version configurée de l’application.');
    return;
  }
  const photo=selectedFile, pdf=selectedPdf, range=pages.value;
  const userText=text || (pdf ? "/corrige-annale" : "/photo-corrige")+" — Corrige toutes les questions dans l’ordre.";
  const controller=new AbortController();
  pending=controller;
  sendBtn.disabled=true;
  sendBtn.textContent="Envoi…";
  statusText.textContent=pdf?"Lecture du PDF…":"Analyse en cours…";
  demoResponse.hidden=true;
  const payload={message:userText,subject:selectedSubject,history:localMessages.slice(-12)};
  try{
    if(pdf) Object.assign(payload,await readPdf(pdf,range,controller.signal));
    if(photo) payload.imageDataUrl=await fileToDataUrl(photo);
    if(pending!==controller)return;
    const body=JSON.stringify(payload);
    if(new Blob([body]).size>4000000) throw new Error("Envoi trop lourd. Choisis moins de pages ou une photo plus petite.");
    statusText.textContent="Copilote réfléchit…";
    const response=await fetch(tutorUrl,{
      method:"POST", headers:{"Content-Type":"application/json"},body,signal:controller.signal
    });
    const data=await response.json().catch(()=>({}));
    if(pending!==controller)return;
    if(!response.ok || !data.answer)throw new Error(data.error || "Réponse indisponible. Réessaie.");
    const label=pdf?" [PDF • "+(range || "toutes les pages")+"]":photo?" [Photo]":"";
    localMessages.push({role:"user",text:userText+label},{role:"assistant",text:data.answer});
    localMessages=localMessages.slice(-40);
    renderMessages();
    statusText.textContent="Réponse reçue";
    try{saveMessages()}catch{statusText.textContent="Réponse reçue, historique non enregistré."}
    if(promptInput.value.trim()===text)promptInput.value="";
    if(selectedFile===photo && selectedPdf===pdf && pages.value===range)clearAttachment();
  }catch(error){
    if(pending!==controller)return;
    statusText.textContent="Envoi interrompu";
    setResponse("Copilote Bac",error.message,"La consigne reste disponible pour réessayer.");
  }finally{
    if(pending===controller){
      pending=null;
      sendBtn.disabled=false;
      sendBtn.textContent="Envoyer";
    }
  }
});

promptInput.addEventListener("keydown",e=>{
  if((e.ctrlKey || e.metaKey) && e.key==="Enter") sendBtn.click();
});

document.querySelectorAll("[data-scroll]").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll("[data-scroll]").forEach(item=>item.classList.toggle("active",item===btn));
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

if(!nativeApp && "serviceWorker" in navigator){
  window.addEventListener("load",()=>navigator.serviceWorker.register(new URL("./sw.js", document.baseURI).href).catch(()=>{}));
}

