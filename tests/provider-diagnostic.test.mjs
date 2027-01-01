import test from 'node:test';
import assert from 'node:assert/strict';
import {providerDiagnostic} from '../api/tutor.js';
test('diagnostic du fournisseur sans conserver le texte des erreurs',()=>{
  assert.deepEqual(providerDiagnostic({error:{message:'The model grok-example does not exist'}}),{category:'model',parameter:null});
  assert.deepEqual(providerDiagnostic({error:'temperature is not supported'}),{category:'parameter',parameter:'temperature'});
  assert.deepEqual(providerDiagnostic({error:'Credit balance insufficient'}),{category:'quota',parameter:null});
  assert.deepEqual(providerDiagnostic({error:{message:'private details'}}),{category:'request',parameter:null});
});

