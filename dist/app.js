const $ = id=>document.getElementById(id);
const input=$('file'),format=$('format'),drop=$('drop'),convert=$('convert'),download=$('download');
const report=message=>{$('status').textContent=message};
const isUpscale = target => target === '2x' || target === '4x';
const modes={'word-pdf':['.doc,.docx,.odt','pdf'],'pdf-word':['.pdf','docx'],docs:['.doc,.docx,.odt','pdf'],slides:['.ppt,.pptx,.odp','pdf'],pdf:['.pdf,.png,.jpg,.jpeg,.webp','pdf'],images:['.png,.jpg,.jpeg,.webp','jpeg'],upscale:['.png,.jpg,.jpeg,.webp','2x']};
const mode=new URLSearchParams(location.search).get('tool');
if(modes[mode]){input.accept=modes[mode][0];format.value=modes[mode][1]}
const removeFile = $('remove-file');
const defaultFormat = format.value;
const emptyFilename = $('filename').textContent;
const emptyBrowse = $('browse').innerHTML;
const uploadSuccess = 'Your file is uploaded successfully. Now press Convert file to continue.';
let selected,busy=false,outputURL;
const comparison = $('comparison');
const slider = $('comparison-slider');
const beforeImage = $('before-image');
const afterImage = $('after-image');
let originalURL;
function setSplit() {
  comparison.style.setProperty('--split', slider.value + '%');
  slider.setAttribute('aria-valuetext', slider.value + '% original');
}
slider.oninput = setSplit;
const detailButton = $('detail-view');
function setDetail(detail) {
  comparison.classList.toggle('detail-view', detail);
  detailButton.setAttribute('aria-pressed', String(detail));
}
detailButton.onclick = () => setDetail(!comparison.classList.contains('detail-view'));
function clearComparison() {
  afterImage.onload = null;
  setDetail(false);
  comparison.hidden = true;
  beforeImage.removeAttribute('src');
  afterImage.removeAttribute('src');
  if (originalURL) URL.revokeObjectURL(originalURL);
  originalURL = null;
}
function showComparison(file, target) {
  originalURL = URL.createObjectURL(file);
  beforeImage.src = originalURL;
  afterImage.onload = () => {
    comparison.style.setProperty('--output-width', afterImage.naturalWidth + 'px');
    setDetail(true);
  };
  afterImage.src = outputURL;
  $('upscaled-label').textContent = 'Upscaled · ' + target[0] + '×';
  slider.value = '50';
  setSplit();
  comparison.hidden = false;
}
function clearOutput(){clearComparison();if(outputURL)URL.revokeObjectURL(outputURL);outputURL=null;download.hidden=true;report('')}
const loaderDurationMs = 5500;
const solidLineHoldMs = 300;
let activeRead = null;
function cancelRead() {
  const reader = activeRead;
  activeRead = null;
  if (reader) reader.cancel().catch(() => {});
}
async function choose(file){
  if(busy||!file)return;
  clearOutput();const ext=file.name.split('.').pop().toLowerCase();
  if(!input.accept.split(',').includes('.'+ext)){report('Choose a supported file ('+input.accept.replaceAll(',',', ')+').');return}
  cancelRead();
  selected = null;
  if (!file.size) {
    removeFile.onclick();
    report('This file is empty. Choose another file.');
    return;
  }
  const reader = file.stream().getReader();
  activeRead = reader;
  removeFile.hidden = false;
  convert.disabled = true;
  $('filename').textContent = file.name;
  $('browse').textContent = 'Reading file…';
  report('Reading ' + file.name);
  drop.dataset.fileState = 'reading';
  const meter = drop.querySelector('.file-meter');
  const ink = meter.firstElementChild;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bytes = 0;
  let frame;
  const start = performance.now();
  function paint(now) {
    if (activeRead !== reader) return;
    const progress = Math.min(bytes / file.size, reducedMotion ? 1 : (now - start) / loaderDurationMs);
    ink.style.transform = 'scaleX(' + Math.max(0, progress) + ')';
    ink.style.setProperty('--pixels', String(1 - progress));
    if (progress < 1) frame = requestAnimationFrame(paint);
  }
  paint(start);
  try {
    while (activeRead === reader) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
    }
    if (activeRead !== reader) return;
    if (bytes !== file.size) throw Error('Incomplete file');
    const remaining = loaderDurationMs - (performance.now() - start);
    if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
    if (activeRead !== reader) return;
    cancelAnimationFrame(frame);
    ink.style.transform = 'scaleX(1)';
    ink.style.setProperty('--pixels', '0');
    await new Promise(resolve => setTimeout(resolve, solidLineHoldMs));
    if (activeRead !== reader) return;
  } catch {
    if (activeRead === reader) {
      removeFile.onclick();
      report('Could not read this file. Please choose it again.');
    }
    return;
  } finally {
    cancelAnimationFrame(frame);
    reader.releaseLock();
  }
  activeRead = null;
  selected = file;
  convert.disabled = false;
  drop.dataset.fileState = 'ready';
  $('browse').textContent = 'Click to replace this file';
  report(uploadSuccess);
  const image=['png','jpg','jpeg','webp'].includes(ext);
  const outputs = ext === 'pdf' ? ['docx', 'png', 'jpeg'] : ['pdf', 'png', 'jpeg'];
  if (image) outputs.push('2x', '4x');
  const current = format.value;
  const inputFormat = ext === 'jpg' ? 'jpeg' : ext;
  const supported = outputs.filter(value => value !== inputFormat);
  for (const option of format.options) {
    option.disabled = !supported.includes(option.value);
    option.hidden = option.disabled;
  }
  if (supported.includes(current)) format.value = current;
  else if (ext === 'pdf') format.value = mode === 'pdf' ? 'png' : 'docx';
  else format.value = inputFormat === 'jpeg' ? 'png' : 'pdf';
}
removeFile.onclick = () => {
  if (busy) return;
  cancelRead();
  delete drop.dataset.fileState;
  convert.disabled = false;
  selected = null;
  input.value = '';
  clearOutput();
  for (const option of format.options) { option.disabled = false; option.hidden = false; }
  format.value = defaultFormat;
  $('filename').textContent = emptyFilename;
  $('browse').innerHTML = emptyBrowse;
  removeFile.hidden = true;
  drop.focus();
};
document.getElementById('hero-navigation').addEventListener('click', event => {
  if (!busy && event.target.closest('[data-choose-file]')) drop.click();
});
drop.onclick=()=>input.click();input.onchange=()=>{choose(input.files[0]);input.value=''};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
drop.ondragleave=()=>drop.classList.remove('drag');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');choose(e.dataTransfer.files[0])};
format.onchange = () => { clearOutput(); if (selected) report(uploadSuccess); };
async function script(path){await new Promise((resolve,reject)=>{const tag=document.createElement('script');tag.onload=resolve;tag.onerror=()=>reject(Error('Could not load the converter. Please try again.'));tag.src='lib/'+path;document.head.append(tag)})}
function encode(canvas,type){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('The image could not be saved.')),'image/'+type,.94))}
async function imageOutput(file,target){
  const image=await createImageBitmap(file);const scale=isUpscale(target)?parseInt(target):1;
  const canvas=document.createElement('canvas');canvas.width=image.width*scale;canvas.height=image.height*scale;
  if(canvas.width*canvas.height>80e6){image.close();throw Error('This output exceeds 80 megapixels. Choose a smaller image or scale.')}
  const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';
  if(target==='jpeg'||target==='pdf'){ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height)}
  try {
    if (scale > 1) {
      const { drawUpscaled } = await import('./upscale.js');
      drawUpscaled(image, ctx);
    } else ctx.drawImage(image,0,0,canvas.width,canvas.height);
  } finally { image.close(); }
  if(target==='pdf'){
    if(!window.jspdf)await script('jspdf.js');
    const w=canvas.width,h=canvas.height,doc=new jspdf.jsPDF({orientation:w>h?'landscape':'portrait',unit:'pt',format:[w*.75,h*.75]});
    doc.addImage(canvas.toDataURL('image/jpeg',.96),'JPEG',0,0,w*.75,h*.75);
    return [doc.output('blob'),'pdf'];
  }
  const type=target==='jpeg'?'jpeg':'png';
  return [await encode(canvas,type),type==='jpeg'?'jpg':'png'];
}
async function pageImages(file,target){
  const pdfjs=await import('./lib/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc=new URL('./lib/pdf.worker.min.mjs',import.meta.url).href;
  const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  const ext=target==='jpeg'?'jpg':'png';
  try{
    if((target==='docx'||pdf.numPages>1)&&!window.JSZip)await script('jszip.js');
    if(target==='docx'){const {toWord}=await import('./pdf-word.mjs');return [await toWord(pdf,JSZip,report),'docx']}
    const zip=pdf.numPages>1?new JSZip():null;
    for(let n=1;n<=pdf.numPages;n++){
      report('Rendering page '+n+' of '+pdf.numPages+'…');
      const page=await pdf.getPage(n),view=page.getViewport({scale:1.5}),canvas=document.createElement('canvas');
      canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
      await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
      const blob=await encode(canvas,target);canvas.width=canvas.height=0;page.cleanup();
      if(!zip)return [blob,ext];
      zip.file('page-'+String(n).padStart(3,'0')+'.'+ext,await blob.arrayBuffer());
    }
    return [await zip.generateAsync({type:'blob'}),'zip'];
  }finally{await pdf.destroy()}
}
convert.onclick=async()=>{
  if(!selected){report('Choose a file to convert.');input.click();return}
  clearOutput();busy=true;removeFile.disabled=convert.disabled=drop.disabled=format.disabled=true;report('Preparing your file…');
  try{
    const ext=selected.name.split('.').pop().toLowerCase(),target=format.value;
    let result;
    if(['jpg','jpeg','png','webp'].includes(ext))result=await imageOutput(selected,target);
    else{
      const pdf=ext==='pdf'?selected:await (await import('./office.js')).officePDF(selected,report);
      result=target==='pdf'?[pdf,'pdf']:await pageImages(pdf,target);
    }
    outputURL=URL.createObjectURL(result[0]);download.href=outputURL;download.download=selected.name.replace(/\.[^.]+$/,'')+(isUpscale(target)?'-'+target:'')+'.'+result[1];download.hidden=false;download.textContent='Download '+result[1].toUpperCase();if (isUpscale(target)) showComparison(selected, target);
    report('Your file is ready.');
  }catch(error){report(error.message||'This file could not be converted. Try another file.')}
  finally{busy=false;removeFile.disabled=convert.disabled=drop.disabled=format.disabled=false}
};
const video=document.querySelector('video');
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)new IntersectionObserver(([entry])=>{if(entry.isIntersecting)video.play().catch(()=>{});else video.pause()},{threshold:.4}).observe(video);
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{
    if(!crossOriginIsolated&&!sessionStorage.getItem('vert-isolated')&&!selected&&!activeRead){sessionStorage.setItem('vert-isolated','1');location.reload()}
  }).catch(()=>{});
}
