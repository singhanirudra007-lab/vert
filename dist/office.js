import { WorkerBrowserConverter, createWasmPaths } from './lib/office.mjs';
let engine;
async function initialize(report){
  if(!crossOriginIsolated) throw new Error('Open Vert in its own tab and reload once to enable document conversion.');
  const cache = await caches.open('vert-office-2.7.2');
  const base = new URL('office-engine/', location.href).href;
  const names = ['soffice.js','soffice.worker.js','soffice.wasm','soffice.data'];
  const found = await Promise.all(names.map(name=>cache.match(base+name)));
  if(found.some(item=>!item)){
    report('Downloading the office engine for first use (76 MB)…');
    const res = await fetch('https://registry.npmjs.org/@matbee/libreoffice-converter/-/libreoffice-converter-2.7.2.tgz');
    if(!res.ok) throw new Error('The office engine download failed. Check your connection and try again.');
    const archive = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const decoder = new TextDecoder();
    for(let offset=0; offset+512<=archive.length;){
      const name=decoder.decode(archive.subarray(offset,offset+100)).split('\0')[0];
      if(!name) break;
      const size = parseInt(decoder.decode(archive.subarray(offset+124,offset+136)).trim(),8);
      if(!Number.isFinite(size)) throw new Error('The downloaded engine archive is incomplete.');
      offset+=512;
      const asset = name.replace('package/wasm/','');
      if(names.includes(asset)){
        const mime=asset.endsWith('.js')?'text/javascript':asset.endsWith('.wasm')?'application/wasm':'application/octet-stream';
        await cache.put(base+asset,new Response(archive.subarray(offset,offset+size),{headers:{'Content-Type':mime,'Content-Length':String(size)}}));
      }
      offset+=Math.ceil(size/512)*512;
    }
  }
  report('Starting the office engine…');
  const converter = new WorkerBrowserConverter({...createWasmPaths(base),browserWorkerJs:new URL('lib/office-worker.js',location.href).href});
  await converter.initialize();
  return converter;
}
export async function officePDF(file,report){
  try{engine ||= initialize(report); const converter=await engine;
    report('Converting your document…');
    const result=await converter.convert(new Uint8Array(await file.arrayBuffer()),{outputFormat:'pdf'},file.name);
    return new Blob([result.data],{type:'application/pdf'});
  }catch(error){engine=null;throw error;}
}
