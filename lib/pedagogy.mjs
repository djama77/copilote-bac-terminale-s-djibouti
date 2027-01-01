import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const modules = new Map();
for(const [,path,id] of read('manifest.yaml').matchAll(/^\s*- (skills\/(\d\d)_\w+\/SKILL\.md)\s*$/gm)){
  modules.set(Number(id),read(path));
}
const commands = JSON.parse(read('config/copilote_commands.json')).commands;
const sources = JSON.parse(read('sources/registry.json')).official_sources
  .filter(item=>typeof item.url==='string').map(item=>item.title+' — '+item.url).join('\n');
const routes={
  '/cours':[0,8], '/photo-corrige':[9,33,36], '/transcription':[9,33],
  '/corrige':[4,10,36], '/corrige-annale':[4,10,36], '/corrige-court':[10],
  '/explique-simple':[17], '/indice':[15], '/verifie':[16,18], '/exo-similaire':[31],
  '/quiz':[5,21], '/mode-devoir':[22], '/bac-blanc':[6,23], '/revision':[7,17],
  '/preparation-bac':[35], '/annales-svt':[3], '/philo':[20], '/analyse-cours':[25],
  '/compare-programme':[26], '/fiche-revision':[27], '/flashcards':[28],
  '/carte-mentale':[29], '/quiz-cours':[30], '/exo-type-bac':[31],
  '/revision-espacee':[32], '/maths-cripen':[11,34]
};
const subjects=[
  [/\bmath/i,[1,11]], [/\bphysique/i,[2,12]], [/\bchimie/i,[13]],
  [/\bsvt\b/i,[3,14]], [/\bphilo/i,[20]]
];

export function pedagogy(message,subject,attached){
  const command=message.trim().split(/\s/)[0].toLowerCase();
  const selected=new Set([19,...(Object.hasOwn(routes,command)?routes[command]:[])]);
  const discipline=subjects.find(([pattern])=>pattern.test(subject)) ||
    subjects.find(([pattern])=>pattern.test(message));
  for(const id of discipline?.[1] || [])selected.add(id);
  if(!Object.hasOwn(routes,command) && (attached || /corrig/i.test(message)))selected.add(36);
  if(selected.has(36) && selected.has(3))selected.add(37);
  const instructions=[...selected].map(id=>{
    if(!modules.has(id))throw new Error('Module pédagogique absent : '+id);
    return modules.get(id);
  });
  return [
    Object.hasOwn(commands,command)?commands[command]:'',
    ...instructions,
    'Références du registre. Les liens seuls ne prouvent pas la consultation des documents.',
    sources,
    'Respecte le mode demandé. Ne dévoile pas le corrigé en mode indice ou avant la tentative en simulation. Ne prétends pas avoir lu un document absent.'
  ].join('\n\n');
}

