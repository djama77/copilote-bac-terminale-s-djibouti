import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const code=readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import .*render.mjs';\r?\n/m,'');
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function setup(){
  const nodes={};
  function element(){
    return {value:'',dataset:{},listeners:{},focus(){},removeAttribute(){},
      classList:{toggle(){},add(){},remove(){}},append(){},appendChild(){},
      scrollIntoView(){this.scrolled=true},addEventListener(k,v){this.listeners[k]=v}};
  }
  const home=element(),subject=element();
  home.dataset.scroll='home';
  subject.dataset.subject='SVT';
  const ctx={renderAnswer(node,text){node.textContent=text},document:{
    getElementById(id){assert.ok(html.includes('id="'+id+'"'));return nodes[id]??=element()},
    querySelector(){return null},
    querySelectorAll(q){return q==='[data-scroll]'?[home]:q==='[data-subject]'?[subject]:[]},
    createElement:element
  },localStorage:{getItem(){},setItem(){},removeItem(){}},window:element(),navigator:{},URL,Blob,AbortController};
  runInNewContext(code,ctx);
  return {nodes,ctx,home,subject};
}
test('plages valides et refus des omissions silencieuses',()=>{
  const {ctx}=setup();
  assert.deepEqual([...ctx.pageNumbers('',4)],[1,2,3,4]);
  assert.deepEqual([...ctx.pageNumbers('7-8',8)],[7,8]);
  for(const range of ['','0','2-1','1-7','9','a']) assert.throws(()=>ctx.pageNumbers(range,8));
});
test('navigation, consigne conservée et pièce jointe effacée',()=>{
  const {nodes,home,subject,ctx}=setup();
  home.listeners.click();
  assert.ok(nodes.home.scrolled);
  nodes.promptInput.value='Brouillon';
  subject.listeners.click();
  assert.equal(nodes.promptInput.value,'Brouillon');
  nodes.pdfInput.listeners.change({target:{files:[{name:'Sujet.pdf',size:100,type:'application/pdf'}]}});
  assert.equal(nodes.attachmentPreview.hidden,false);
  nodes.newChatBtn.listeners.click();
  assert.equal(nodes.attachmentPreview.hidden,true);
  assert.equal(runInNewContext('selectedPdf',ctx),null);
});
test('une réponse tardive ne revient pas après effacement',async()=>{
  const {ctx,nodes}=setup();
  let finish;
  ctx.fetch=()=>new Promise(resolve=>{finish=resolve});
  nodes.promptInput.value='Test';
  const job=nodes.sendBtn.listeners.click();
  nodes.newChatBtn.listeners.click();
  finish({ok:true,json:async()=>({answer:'Ancienne réponse'})});
  await job;
  assert.equal(runInNewContext('localMessages.length',ctx),0);
});
test('un échec conserve le brouillon sans polluer la discussion',async()=>{
  const {ctx,nodes}=setup();
  ctx.fetch=async()=>({ok:false,json:async()=>({error:'Échec'})});
  nodes.promptInput.value='Test';
  await nodes.sendBtn.listeners.click();
  assert.equal(nodes.promptInput.value,'Test');
  assert.equal(runInNewContext('localMessages.length',ctx),0);
  assert.equal(nodes.sendBtn.disabled,false);
});
test('22 accès aux sujets et corrigés',()=>{
  assert.equal(new Set([...html.matchAll(/href="([^"]+)"[^>]+aria-label="(?:Sujet|Corrigé) •/g)].map(a=>a[1])).size,22);
});

test('PDF mixte, texte et page scannée conservés dans l’ordre',async()=>{
  const drawn=[];
  let released=false;
  const pdf={numPages:2,getPage:async n=>({
    getViewport:()=>({width:600,height:800}),
    render:()=>({promise:Promise.resolve(drawn.push(n))}),
    getTextContent:async()=>({items:n===1?[{str:'Houle'}]:[]}),
    cleanup(){}
  })};
  const context={
    importPdf:async()=>({GlobalWorkerOptions:{},getDocument:()=>({
      promise:Promise.resolve(pdf),destroy(){released=true}
    })}),
    document:{createElement:()=>({getContext(){},toDataURL(){return 'image'+drawn.length}})}
  };
  const reader=code.slice(code.indexOf('function pageNumbers'),code.indexOf('async function fileToDataUrl'));
  runInNewContext(reader.replace('await import(','await importPdf('),context);
  const result=await context.readPdf({arrayBuffer:async()=>new ArrayBuffer(1)},'',new AbortController().signal);
  assert.deepEqual([...result.images],['image1','image2']);
  assert.match(result.pdfText,/Page 1 : Houle\nPage 2/);
  assert.ok(released);
});

