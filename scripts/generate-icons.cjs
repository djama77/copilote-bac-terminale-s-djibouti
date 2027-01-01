const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
function crc(data){let n=0xffffffff;for(const b of data){n^=b;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0)}return(n^0xffffffff)>>>0}
function chunk(type,data){const body=Buffer.concat([Buffer.from(type),data]);const length=Buffer.alloc(4),sum=Buffer.alloc(4);length.writeUInt32BE(data.length);sum.writeUInt32BE(crc(body));return Buffer.concat([length,body,sum])}
for(const size of [192,512]){
  const pixels=Buffer.alloc((size*4+1)*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*(size*4+1)+1+x*4;
    const inside=x>size*.24&&x<size*.76&&y>size*.28&&y<size*.72;
    const spine=Math.abs(x-size*.5)<size*.018;
    const rule=inside&&!spine&&x>size*.3&&x<size*.7&&([.4,.5,.6].some(v=>Math.abs(y-size*v)<size*.008));
    const color=inside&&!spine?(rule?[11,80,96]:[238,250,255]):[11,80,96];
    pixels.set([...color,255],i);
  }
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
  const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
  const target=path.resolve(__dirname,'../icons');fs.mkdirSync(target,{recursive:true});fs.writeFileSync(path.join(target,'icon-'+size+'.png'),png);
}
