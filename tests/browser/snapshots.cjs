// Noninteractive fallback. Run the production module in jsdom on synthetic examples,
// then paint inert HTML in Qt Chromium. This cannot certify native file downloads.
const {out,file,digest,htmlSha256}=require('./artifact.cjs');
const {JSDOM}=require('jsdom');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(out,'static-'));
console.log('Static review folder',dir);
const dom=new JSDOM(fs.readFileSync(file,'utf8'),{runScripts:'outside-only'});
const w=dom.window,d=w.document;
const get=id=>d.getElementById(id), click=id=>get(id).click();
const failures=[];
w.addEventListener('error',e=>failures.push(e.message));
const blocked=()=>{ failures.push('Network attempt');throw Error('Network blocked'); };
w.fetch=w.XMLHttpRequest.prototype.open=w.navigator.sendBeacon=blocked;
Object.assign(w,{TextEncoder,TextDecoder,Blob});
vm.runInContext(d.querySelector('script').textContent,dom.getInternalVMContext());
function snapshot(name){
  const copy=d.documentElement.cloneNode(true);
  copy.querySelectorAll('script,link').forEach(el=>el.remove());
  // Serialising the DOM alone loses input values and the current select options.
  for(const el of copy.querySelectorAll('input,select,textarea')){
    if(!el.id)continue;
    const source=get(el.id);
    if(el.tagName==='SELECT'){
      for(const option of el.options)option.toggleAttribute('selected',option.value===source.value);
    }else if(el.type==='checkbox')el.toggleAttribute('checked',source.checked);
    else if(el.tagName==='TEXTAREA')el.textContent=source.value;
    else el.setAttribute('value',source.value);
  }
  fs.writeFileSync(path.join(dir,name+'.html'),'<!doctype html>'+copy.outerHTML);
}
function submit(formula){
  get('formula').value=formula;
  d.querySelector('button.primary').click();
}
snapshot('empty');
submit('C8H10N4O2');
assert.match(get('primaryMass').textContent,/195\.08765/);
snapshot('mass');
get('results').querySelector('button').click();
get('observed').value='195.087652';
get('observed').oninput();
assert.match(get('match').textContent,/-0\.00016 ppm/);
snapshot('spectrum');
click('negative');click('theme');snapshot('dark');
click('theme');click('samples');click('ionsTab');snapshot('batch');
click('clearAll');submit('C0');snapshot('invalid');
click('clearAll');click('positive');
get('name').value='LongName'.repeat(12);
submit('C1000H2000O100');
get('precision').value='8';get('precision').onchange();snapshot('long');
assert.deepEqual(failures,[]);
const images=['empty:1440','mass:1440','spectrum:1440','spectrum:1024','spectrum:820',
  'spectrum:768','spectrum:390','spectrum:320','dark:1280','batch:1366','invalid:320','long:1024'];
const output=execFileSync(process.platform==='win32'?'python':'python3',
  [path.join(__dirname,'paint.py'),...images],{cwd:dir,timeout:60000,encoding:'utf8'});
console.log(output);
fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({
  mode:'Static DOM snapshots only',digest,htmlSha256,images,output
},null,2));
for(const item of new Set(images.map(i=>i.split(':')[0])))fs.unlinkSync(path.join(dir,item+'.html'));
