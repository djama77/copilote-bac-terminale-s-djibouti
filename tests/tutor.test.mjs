import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/tutor.js';

process.env.GEMINI_API_KEY='test-only';
process.env.TUTOR_ALLOWED_ORIGINS='https://localhost';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
let sent;
global.fetch=async (_,opts)=>{
  sent=JSON.parse(opts.body);
  return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'OK'}]}}]})};
};
async function call(body,method='POST',origin='https://localhost',ip='test'){
  sent=null;
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(s){this.data=JSON.parse(s)}};
  await handler({method,body,headers:{origin},socket:{remoteAddress:ip}},res);
  return res;
}
test('texte web et historique Android sans doublon',async()=>{
  assert.equal((await call({message:'ABC',history:[{role:'user',text:'ABC'}]})).statusCode,200);
  assert.equal(sent.contents.length,1);
  assert.ok(sent.systemInstruction.parts[0].text);
  assert.equal(sent.contents[0].parts[0].text,'ABC');
});
test('photo jointe et texte extrait accompagnés de toutes les pages',async()=>{
  await call({imageDataUrl:png});
  assert.equal(sent.contents.at(-1).parts[1].inlineData.data,png.split(',')[1]);
  assert.equal(sent.contents.at(-1).parts[1].inlineData.mimeType,'image/png');
  await call({images:[png,png],pdfText:'Exercice 2',message:'Corrige'});
  const parts=sent.contents.at(-1).parts;
  assert.match(parts[0].text,/Exercice 2/);
  assert.equal(parts.length,3);
});
test('entrées invalides bloquées avant envoi',async()=>{
  for(const [body,code] of [[{},400],[{pdfDataUrl:'old'},400],[{images:Array(7).fill(png)},400],
    [{imageDataUrl:'data:image/png;base64,AAAA'},400],[{message:'a'.repeat(12001)},413],['{',400]]){
    assert.equal((await call(body)).statusCode,code);
    assert.equal(sent,null);
  }
});
test('origine autorisée et origine inconnue',async()=>{
  const key='Access-Control-Allow-Origin';
  assert.equal((await call({},'OPTIONS')).headers[key],'https://localhost');
  assert.equal((await call({},'OPTIONS','https://example.org')).statusCode,403);
});
test('quota par instance',async()=>{
  for(let i=0;i<12;i++)assert.equal((await call({message:'ok'},'POST','','quota')).statusCode,200);
  assert.equal((await call({message:'ok'},'POST','','quota')).statusCode,429);
  assert.equal(sent,null);
});
test('clé absente',async()=>{
  delete process.env.GEMINI_API_KEY;
  assert.equal((await call({message:'test'})).statusCode,503);
});

test('chargement des modules et sélection SVT, indice, simulation',async()=>{
  const {pedagogy}=await import('../lib/pedagogy.mjs');
  const {readFileSync}=await import('node:fs');
  const commands=JSON.parse(readFileSync('config/copilote_commands.json','utf8')).commands;
  const all=[...Object.keys(commands),'/corrige-annale'].flatMap(c=>
    ['Mathématiques','Physique','Chimie','SVT','Philosophie'].map(s=>pedagogy(c,s,false)));
  const modules=[...readFileSync('manifest.yaml','utf8').matchAll(/- (skills\/\S+)/g)];
  assert.equal(modules.length,37);
  for(const [,path] of modules){
    const content=readFileSync(path,'utf8');
    assert.ok(content.trim() && all.some(prompt=>prompt.includes(content)),path);
  }
  const svt=readFileSync(modules.find(m=>m[1].includes('/37_'))[1],'utf8');
  assert.ok(pedagogy('/corrige-annale','SVT',true).includes(svt));
  assert.ok(!pedagogy('/indice','SVT',true).includes(svt));
  assert.match(pedagogy('/bac-blanc','Physique',false),/MODE BAC BLANC/);
});

