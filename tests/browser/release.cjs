// Test the extracted file in installed browsers with networking disabled.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {out,file,digest,zip,version,htmlSha256}=require('./artifact.cjs');
if(process.argv.includes('--verify-only')) process.exit(0);

const playwright = require('playwright');
const engines = process.argv.length>2 ? process.argv.slice(2) : ['chromium','firefox'];
const selectors = ['#formula','#primaryMass','#readout','#selectedName','.workspace','#detail','#resultsSection'];
async function review(engine) {
  assert.ok(['chromium','firefox','webkit','msedge','chrome'].includes(engine));
  const dir=fs.mkdtempSync(path.join(out,engine+'-'));
  const report={engine,platform:process.platform,arch:process.arch,version,zip,digest,
    htmlSha256,time:new Date().toISOString(),requests:[],errors:[],images:[]};
  let browser,page;
  console.log('Review folder',dir);
  try {
    const branded=['msedge','chrome'].includes(engine);
    browser=await playwright[branded?'chromium':engine].launch(branded?{channel:engine}:{});
    report.browserVersion=browser.version();
    const context=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:true,
      viewport:{width:1440,height:960},locale:'en-AU',deviceScaleFactor:1});
    context.on('request',r=>{
      if(!['file:','data:','blob:'].includes(new URL(r.url()).protocol))report.requests.push(r.url());
    });
    page=await context.newPage();
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
    const $=s=>page.locator(s);
    const click=id=>$('#'+id).click();
    const text=id=>$('#'+id).innerText();
    const snap=async (state,width=1440)=>{
      await page.setViewportSize({width,height:960});
      const issues=await page.evaluate(async selectors=>{
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const warnings=[];
        if(document.documentElement.scrollWidth>innerWidth+1)warnings.push('page overflow');
        for(const sel of selectors){
          const el=document.querySelector(sel);
          if(el.clientWidth && el.scrollWidth>el.clientWidth+2)warnings.push(sel+' overflow');
        }
        const targets=document.querySelector('#results .targets');
        if(targets && innerWidth<=480 && targets.scrollWidth>targets.parentElement.clientWidth+2)
          warnings.push('phone XIC overflow');
        for(const family of ['DMSans','DMMono','Lora']){
          const faces=[...document.fonts].filter(f=>f.family.replace(/['"]/g,'')===family);
          if(!faces.length||faces.some(f=>f.status==='error'))warnings.push(family+' unavailable');
        }
        return warnings;
      },selectors);
      const filename=state+'-'+width+'.png';
      await page.screenshot({path:path.join(dir,filename),fullPage:true,animations:'disabled'});
      report.images.push({filename,issues});
      report.errors.push(...issues.map(i=>filename+' '+i));
    };
    const download=async id=>{
      const waiting=page.waitForEvent('download');
      await click(id);
      const d=await waiting;
      const target=path.join(dir,path.basename(d.suggestedFilename()));
      await d.saveAs(target);
      return fs.readFileSync(target,'utf8');
    };
    const start=performance.now();
    await page.goto(pathToFileURL(file).href);
    await $('#versions p').first().waitFor({state:'attached'});
    report.loadMs=Math.round(performance.now()-start);
    assert.equal(await $('#formula').inputValue(),'');
    assert.equal(await $('#resultsSection').isVisible(),false);
    await snap('empty');
    await $('#formula').fill('C8H10N4O2');
    const t=performance.now();
    await $('#formula').press('Enter');
    await $('#primaryMass span').waitFor();
    report.enterToResultMs=Math.round(performance.now()-t);
    assert.match(await text('primaryMass'),/195\.08765/);
    assert.match(await text('singleInfo'),/194\.08038/);
    await snap('caffeine');
    await $('#results tbody button').first().press('Enter');
    await $('#spectrum svg').waitFor();
    await $('#observed').fill('195.087652');
    assert.match(await text('match'),/-0\.00016 ppm/);
    assert.match(await text('match'),/Within tolerance/);
    for(const width of [1440,1024,820,768,390,320])await snap('isotopes',width);
    await page.setViewportSize({width:1280,height:960});
    await $('#representation').selectOption('nominal');
    await $('#observed').fill('195.1');
    assert.match(await text('match'),/Outside tolerance/);
    await click('exportToggle');
    const data=JSON.parse(await download('metadata'));
    assert.equal(data.manifest.appVersion,version);
    assert.equal(data.comparison.within,false);
    assert.equal(data.selection.preview.peaks.length,3);
    assert.match(await download('downloadIons'),/Lower XIC/);
    assert.match(await download('downloadSummary'),/C8H10N4O2/);
    await click('negative');await click('theme');
    assert.match(await text('ionCaption'),/charge -1/);
    await snap('negative-dark',1280);
    await click('theme');await click('clearAll');
    await $('#formula').fill('C0');await $('#formula').press('Enter');
    assert.ok(await text('formulaError'));
    await snap('invalid',390);
    await click('clearAll');
    await $('#upload').setInputFiles({name:'test.csv',mimeType:'text/csv',
      buffer:Buffer.from('Name,Formula\nCaffeine,C8H10N4O2\nGlucose,C6H12O6\nInvalid,Xx2')});
    await click('apply');
    assert.match(await text('counts'),/2 compounds/);
    if(!await $('#invalid').isVisible())await click('exportToggle');
    assert.match(await download('invalid'),/Xx2/);
    await click('samples');
    assert.match(await text('counts'),/9 compounds/);
    await click('ionsTab');
    await snap('batch',1366);
    await $('footer details').first().locator('summary').click();
    assert.ok((await text('versions')).includes(data.manifest.engine.version));
    await snap('versions',768);
    assert.deepEqual(report.requests,[]);
    assert.deepEqual(report.errors,[]);
    report.passed=true;
  } catch(error){
    report.passed=false;report.errors.push(String(error));
    if(page&&!page.isClosed())await page.screenshot({path:path.join(dir,'failure.png')}).catch(()=>{});
    throw error;
  } finally {
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));
    if(browser)await browser.close();
  }
}
(async()=>{
  for(const engine of engines) {
    try {await review(engine);console.log(engine,'passed');}
    catch(e){console.error(engine,e.message);process.exitCode=1;}
  }
})();
