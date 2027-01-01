// Only DOM text nodes are used for model output: never insert model HTML.
let mathLibrary;
function inline(node,text,doc) {
  const parts=text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  for(const part of parts){
    const bold=part.startsWith('**') && part.endsWith('**');
    const code=part.startsWith('`') && part.endsWith('`');
    const span=doc.createElement(bold?'strong':code?'code':'span');
    span.textContent=bold?part.slice(2,-2):code?part.slice(1,-1):part;
    node.appendChild(span);
  }
}
const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(s=>s.trim());

export function renderAnswer(container,text) {
  const doc=container.ownerDocument || document;
  container.className='answer';
  container.textContent='';
  const lines=String(text).replace(/\r/g,'').split('\n');
  let list=null, fence=null;
  for(let i=0;i<lines.length;i++){
    let line=lines[i];
    if(/^\s*```/.test(line)){
      if(fence){fence=null;continue;}
      const pre=doc.createElement('pre');fence=doc.createElement('code');pre.appendChild(fence);container.appendChild(pre);list=null;continue;
    }
    if(fence){fence.textContent+=line+'\n';continue;}
    const blockStart=line.includes('\\[')?'\\[':line.includes('$$')?'$$':null;
    if(blockStart){
      const end=blockStart==='\\['?'\\]':'$$';
      const rest=line.slice(line.indexOf(blockStart)+blockStart.length);
      if(!rest.includes(end)){
        while(i+1<lines.length){line+='\n'+lines[++i];if(lines[i].includes(end))break;}
      }
    }
    if(!line.trim()){list=null;continue;}
    if(line.includes('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i+1] || '')){
      const table=doc.createElement('table');
      const addRow=(value,heading)=>{const row=doc.createElement('tr');for(const cell of cells(value)){const td=doc.createElement(heading?'th':'td');inline(td,cell,doc);row.appendChild(td)}table.appendChild(row)};
      addRow(line,true);i++;
      while(i+1<lines.length && lines[i+1].includes('|') && lines[i+1].trim())addRow(lines[++i],false);
      container.appendChild(table);list=null;continue;
    }
    const item=/^\s*(?:([-*])|(\d+)[.)])\s+(.+)$/.exec(line);
    if(item){
      const kind=item[2]?'ol':'ul';
      if(!list || list.tagName.toLowerCase()!==kind){list=doc.createElement(kind);if(item[2])list.start=Number(item[2]);container.appendChild(list)}
      const li=doc.createElement('li');inline(li,item[3],doc);list.appendChild(li);continue;
    }
    list=null;
    const heading=/^#{1,6}\s+(.+)$/.exec(line);
    const p=doc.createElement(heading?'h3':'p');inline(p,heading?heading[1]:line,doc);container.appendChild(p);
  }
  // Formulas remain readable as text if the optional renderer cannot load.
  if(/\\\(|\\\[|\$\$/.test(text))renderMath(container,doc).catch(()=>{});
}

async function renderMath(container,doc){
  if(!doc.createTreeWalker)return;
  if(!mathLibrary){
    const base='https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/';
    const css=doc.createElement('link');css.rel='stylesheet';css.href=base+'katex.min.css';doc.head.appendChild(css);
    mathLibrary=import(/* @vite-ignore */ base+'katex.mjs').catch(error=>{mathLibrary=null;throw error});
  }
  const {default:katex}=await mathLibrary;
  const walker=doc.createTreeWalker(container,4);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
    if(node.parentElement?.closest('code,pre'))continue;
    const matches=[...node.textContent.matchAll(/\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$/g)];
    if(!matches.length)continue;
    const fragment=doc.createDocumentFragment();let last=0;
    for(const match of matches){
      fragment.append(doc.createTextNode(node.textContent.slice(last,match.index)));
      const span=doc.createElement('span');
      katex.render(match[1]??match[2]??match[3],span,{displayMode:match[2]===undefined,throwOnError:false,trust:false,strict:'ignore'});
      fragment.append(span);last=match.index+match[0].length;
    }
    fragment.append(doc.createTextNode(node.textContent.slice(last)));node.replaceWith(fragment);
  }
}
