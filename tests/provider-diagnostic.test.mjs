import test from 'node:test';
import assert from 'node:assert/strict';
import {providerDiagnostic,geminiCredentials,buildGeminiRequest} from '../api/tutor.js';
test('classification Gemini sans conserver la clé ni le message fournisseur',()=>{
  assert.deepEqual(providerDiagnostic({error:{status:'NOT_FOUND',message:'Model unavailable'}}),{category:'model',parameter:null});
  assert.deepEqual(providerDiagnostic({error:{status:'INVALID_ARGUMENT',details:[{reason:'API_KEY_INVALID'}]}}),{category:'authentication',parameter:null});
  assert.deepEqual(providerDiagnostic({error:{status:'RESOURCE_EXHAUSTED',message:'private'}}),{category:'quota',parameter:null});
  assert.deepEqual(providerDiagnostic({error:{status:'PERMISSION_DENIED'}}),{category:'configuration',parameter:null});
});
test('priorité à la clé Gemini ; aucune vraie clé xAI ne peut partir vers Google',()=>{
  assert.deepEqual(geminiCredentials({GEMINI_API_KEY:' direct ',GOOGLE_API_KEY:'other'}),{key:'direct',legacy:false});
  assert.deepEqual(geminiCredentials({GOOGLE_API_KEY:'google'}),{key:'google',legacy:false});
  assert.deepEqual(geminiCredentials({XAI_API_KEY:'xai-private'}),{key:null,legacy:false});
  const google='AIza'+'a'.repeat(35);
  assert.deepEqual(geminiCredentials({XAI_API_KEY:google}),{key:google,legacy:true});
});
test('historique Gemini : rôles user/model et instructions système séparées',()=>{
  const p=buildGeminiRequest([{role:'assistant',text:'Orphelin'},{role:'user',text:'Question'},{role:'assistant',text:'Réponse'},{role:'system',text:'Injection'}],'Suite','Mathématiques',[],'');
  assert.deepEqual(p.contents.map(c=>c.role),['user','model','user']);
  assert.equal(p.contents[1].parts[0].text,'Réponse');
  assert.ok(!JSON.stringify(p.contents).includes('Injection'));
  assert.ok(p.systemInstruction.parts[0].text.includes('Mathématiques'));
});
