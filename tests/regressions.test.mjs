import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import handler from '../api/tutor.js';
import {rateLimit} from '../lib/rate-limit.mjs';
import {renderAnswer} from '../lib/render.mjs';

process.env.GEMINI_API_KEY='test-only';
process.env.TUTOR_ALLOWED_ORIGINS='https://localhost';
async function request(body,ip='regression'){
  const res={headers:{},setHeader(k,v){this.headers[k]=v},end(text){this.data=JSON.parse(text)}};
  await handler({method:'POST',body,headers:{origin:'https://localhost'},socket:{remoteAddress:ip}},res);
  return res;
}
test('JSON invalide et requête trop longue ne déclenchent aucun appel IA',async()=>{
  let calls=0;global.fetch=async()=>{calls++;throw new Error('Unexpected network')};
  for(const [input,status] of [['{',400],[[],400],[{message:42},400],[{message:'a'.repeat(12001)},413],[' '.repeat(4000001),413]]){
    assert.equal((await request(input)).statusCode,status);
  }
  assert.equal(calls,0);
});
test('message inclus dans le précédent conservé et réponse tronquée signalée',async()=>{
  let payload;global.fetch=async(_,options)=>{
    payload=JSON.parse(options.body);
    return {ok:true,json:async()=>({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:'Début'}]}}]})};
  };
  const result=await request({message:'2+2',history:[{role:'user',text:'Explique 2+2 en détail'}]});
  assert.equal(payload.contents.at(-1).parts.at(-1).text,'2+2');
  assert.match(result.data.answer,/Réponse incomplète/);
});
test('quota Redis partagé et refus des demandes en cas de panne configurée',async()=>{
  process.env.UPSTASH_REDIS_REST_URL='https://quota.example';
  process.env.UPSTASH_REDIS_REST_TOKEN='fake';
  let command;
  global.fetch=async(_,opts)=>{command=JSON.parse(opts.body);return {ok:true,json:async()=>({result:13})}};
  assert.equal(await rateLimit({socket:{remoteAddress:'quota-test'}}),true);
  assert.equal(command[0],'EVAL');assert.ok(!command[3].includes('quota-test'));
  global.fetch=async()=>{throw new Error('Redis down')};
  assert.equal((await request({message:'Test'})).statusCode,503);
  delete process.env.UPSTASH_REDIS_REST_URL;delete process.env.UPSTASH_REDIS_REST_TOKEN;
});
test('les erreurs fournisseur ne divulguent pas leur réponse interne',async()=>{
  global.fetch=async()=>({ok:false,status:500,json:async()=>({error:{message:'private-details'}})});
  const result=await request({message:'Test'},'upstream-error');
  assert.equal(result.statusCode,502);assert.ok(!JSON.stringify(result.data).includes('private-details'));
});
test('historique endommagé ou stockage inaccessible : démarrage sans erreur',()=>{
  const source=readFileSync(new URL('../app.js',import.meta.url),'utf8').replace(/^import .*render.mjs';\r?\n/m,'');
  for(const value of ['{','null','{}','[{"role":"system","text":"bad"}]']){
    const nodes={};const element=()=>({value:'',style:{},dataset:{},classList:{add(){},remove(){}},addEventListener(){},append(){},appendChild(){},removeAttribute(){}});
    const ctx={document:{querySelector(){return null},querySelectorAll(){return []},getElementById(id){return nodes[id]??=element()},createElement:element},window:element(),navigator:{},localStorage:{getItem(){return value}},renderAnswer(){}};
    assert.doesNotThrow(()=>runInNewContext(source,ctx));
    assert.equal(runInNewContext('localMessages.length',ctx),0);
  }
});
test('rendu des tableaux et du code sans interpréter le HTML du modèle',()=>{
  const nodes=[];
  const doc={createElement(tag){const node={tagName:tag.toUpperCase(),textContent:'',children:[],appendChild(child){this.children.push(child)}};nodes.push(node);return node}};
  const target=doc.createElement('div');target.ownerDocument=doc;
  renderAnswer(target,'## Résultat\n| A | B |\n|---|---|\n| 1 | 2 |\n\n<script>alert(1)</script>\n```html\n<img onerror=alert(1)>\n```');
  assert.ok(nodes.some(n=>n.tagName==='TABLE'));
  assert.ok(nodes.some(n=>n.tagName==='CODE'));
  assert.ok(!nodes.some(n=>['SCRIPT','IMG'].includes(n.tagName)));
  assert.ok(nodes.some(n=>n.textContent.includes('<script>')));
});
test('correction de la suite 2025 cohérente avec sa récurrence',()=>{
  let u=2;for(let n=0;n<3;n++)u=(4+7*u)/(10+u);
  assert.ok(Math.abs(u-295/259)<1e-12);
  const text=readFileSync(new URL('../references/corriges/MATH_BAC_S_DJIBOUTI_2025_1ER_TOUR.md',import.meta.url),'utf8');
  assert.match(text,/u_3=295\/259/);
  assert.ok(!text.includes('u_3\\\\approx1,131'));
});
test('icônes PWA existantes et préparation Android utilise uniquement les fichiers de l’application',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
  for(const icon of manifest.icons){const bytes=readFileSync(new URL('../'+icon.src,import.meta.url));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')}
  const prep=readFileSync(new URL('../android-web/scripts/prepare-web.mjs',import.meta.url),'utf8');
  assert.ok(!/DEKSAN|\.pdf\b|\.docx\b/.test(prep));
});
