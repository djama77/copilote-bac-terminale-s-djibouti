import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/tutor.js';
process.env.GEMINI_API_KEY='test-secret';
process.env.GEMINI_MODEL='gemini-3.1-flash-lite';
process.env.TUTOR_ALLOWED_ORIGINS='https://localhost';
async function call(message='Test',ip='gemini'){
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(s){this.data=JSON.parse(s)}};
  await handler({method:'POST',body:{message},headers:{origin:'https://localhost'},socket:{remoteAddress:ip}},res);
  return res;
}
test('requête native Google : clé dans un en-tête, jamais dans l’URL',async()=>{
  let request;
  global.fetch=async(url,opts)=>{request={url,opts};return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'4'}]}}]})}};
  const response=await call('Combien font 2+2 ?');
  assert.equal(response.data.answer,'4');
  assert.match(request.url,/^https:\/\/generativelanguage.googleapis.com\/v1beta\/models\/gemini-3.1-flash-lite:generateContent$/);
  assert.ok(!request.url.includes('test-secret'));
  assert.equal(request.opts.headers['x-goog-api-key'],'test-secret');
  assert.ok(!('Authorization' in request.opts.headers));
});
test('seul le texte de la réponse est rendu',async()=>{
  global.fetch=async()=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'private internal data'},{text:'Réponse publique'}]}}]})});
  assert.equal((await call()).data.answer,'Réponse publique');
});
test('réponse bloquée : ne pas afficher de texte partiel',async()=>{
  global.fetch=async()=>({ok:true,json:async()=>({candidates:[{finishReason:'SAFETY',content:{parts:[{text:'partial blocked answer'}]}}]})});
  const r=await call();assert.equal(r.statusCode,422);assert.ok(!JSON.stringify(r.data).includes('partial blocked answer'));
});
test('clé refusée et quota atteints : erreurs distinctes sans détails privés',async()=>{
  for(const [status,code,expected] of [[400,'API_KEY_INVALID',503],[429,'RESOURCE_EXHAUSTED',429],[403,'PERMISSION_DENIED',503],[404,'NOT_FOUND',503]]){
    global.fetch=async()=>({ok:false,status,json:async()=>({error:{status:code,message:'private-provider-details'}})});
    const r=await call('Test',code);assert.equal(r.statusCode,expected);assert.ok(!JSON.stringify(r.data).includes('private-provider-details'));
  }
});
test('aucun appel réseau avec un modèle mal configuré',async()=>{
  const previous=process.env.GEMINI_MODEL;process.env.GEMINI_MODEL='../../other';
  let sent=false;global.fetch=async()=>{sent=true;throw new Error('Unexpected')};
  assert.equal((await call()).statusCode,503);assert.equal(sent,false);process.env.GEMINI_MODEL=previous;
});
