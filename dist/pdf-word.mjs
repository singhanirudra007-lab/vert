const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006/relationships';
const drawing = 'http://schemas.openxmlformats.org/drawingml/2006';
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const escapeText = text => text.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function paragraphs(items) {
  const lines=[];
  let line='',previous=null;
  function flush(){if(line.trim())lines.push(line.trim());line=''}
  for(const item of items){
    if(typeof item.str!=='string')continue;
    if(previous && Math.abs(item.transform[5]-previous.transform[5])>Math.max(2,item.height*.55))flush();
    if(line && previous && item.transform[4]-(previous.transform[4]+previous.width)>Math.max(.5,item.height*.09) && !line.endsWith(' '))line+=' ';
    line+=item.str;
    if(item.hasEOL)flush();
    previous=item;
  }
  flush();
  return lines.map(text=>'<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:t xml:space="preserve">'+escapeText(text)+'</w:t></w:r></w:p>').join('');
}
async function pagePicture(page,view,index,zip){
  const canvas=document.createElement('canvas'),scale=Math.min(1.5,2000/Math.max(view.width,view.height));
  const viewport=page.getViewport({scale});canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not render this page.')),'image/png'));
  canvas.width=canvas.height=0;
  zip.file('word/media/page'+index+'.png',await blob.arrayBuffer());
  const cx=Math.round(view.width*12700*.96),cy=Math.round(view.height*12700*.96);
  return `<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${index}" name="Page ${index}"/><a:graphic><a:graphicData uri="${drawing}/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${index}" name="Page ${index}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${index}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}
export async function toWord(pdf,Zip,report){
  const zip=new Zip(),sections=[],relationships=[];
  for(let n=1;n<=pdf.numPages;n++){
    report('Building Word page '+n+' of '+pdf.numPages+'…');
    const page=await pdf.getPage(n),view=page.getViewport({scale:1});
    try{
      let content=paragraphs((await page.getTextContent()).items);
      const margin=content?540:0;
      if(!content){
        content=await pagePicture(page,view,n,zip);
        relationships.push(`<Relationship Id="img${n}" Type="${rel}/image" Target="media/page${n}.png"/>`);
      }
      const layout=`<w:sectPr><w:pgSz w:w="${Math.round(view.width*20)}" w:h="${Math.round(view.height*20)}"/><w:pgMar w:top="${margin}" w:bottom="${margin}" w:left="${margin}" w:right="${margin}"/></w:sectPr>`;
      sections.push(content,n===pdf.numPages?layout:'<w:p><w:pPr>'+layout+'</w:pPr></w:p>');
    }finally{page.cleanup()}
  }
  zip.file('[Content_Types].xml',xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels',xml+`<Relationships xmlns="${pkg}"><Relationship Id="doc" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file('word/_rels/document.xml.rels',xml+`<Relationships xmlns="${pkg}">${relationships.join('')}</Relationships>`);
  zip.file('word/document.xml',xml+`<w:document xmlns:w="${word}" xmlns:r="${rel}" xmlns:a="${drawing}/main" xmlns:wp="${drawing}/wordprocessingDrawing" xmlns:pic="${drawing}/picture"><w:body>${sections.join('')}</w:body></w:document>`);
  return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
