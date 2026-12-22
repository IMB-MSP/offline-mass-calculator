import test from 'node:test';import assert from 'node:assert/strict';import {parseFormula,hill} from '../src/formula-parser.js';import {masses,windowFor,matchMass} from '../src/mass-engine.js';import {ionFor} from '../src/adduct-engine.js';import {ADDUCTS} from '../data/adduct-definitions.js';import {ELEMENTS} from '../data/atomic-masses.js';import {isotopePattern} from '../src/isotope-engine.js';import {parseCSV,importCompounds,csv} from '../src/csv-handler.js';import {calculate,summaryRows,ionRows} from '../src/batch.js';import {skylineRows} from '../src/skyline-export.js';
const close=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} vs ${b}`);const ion=(f,id)=>ionFor(parseFormula(f),ADDUCTS.find(a=>a.id===id));
const refs=[['Caffeine','C8H10N4O2',194.08037557916],['Glucose','C6H12O6',180.06338810418],['Citric acid','C6H8O7',192.02700259483],['Chlorobenzene','C6H5Cl',112.00797784115],['Bromobenzene','C6H5Br',155.95746276115],['Methionine','C5H11NO2S',149.05104977255],['Glucose phosphate','C6H13O9P',260.02971899354],['Isopropanol','(CH3)2CHOH',60.05751487741]];
for(const [name,f,m] of refs)test(name+' reference neutral exact mass',()=>close(masses(parseFormula(f)).mono,m));
test('nested formula and Hill order',()=>{assert.deepEqual(parseFormula('Ca3(PO4)2'),{Ca:3,P:2,O:8});assert.equal(hill(parseFormula('C6H5(OH)3')),'C6H8O3');assert.deepEqual(parseFormula('((CH3)2CH)2O'),{C:6,H:14,O:1});});
test('malformed and resource-limited formulas rejected',()=>{for(const f of ['', 'C0','C-1','H2O+','Xx2','C(','C)','()','2H','C1.5','C 2','C10001','((((((((((((((C))))))))))))))'])assert.throws(()=>parseFormula(f),f);});
test('full periodic table and undefined natural data',()=>{assert.equal(Object.keys(ELEMENTS).length,118);for(const e of Object.keys(ELEMENTS))assert.deepEqual(parseFormula(e),{[e]:1});assert.equal(masses(parseFormula('Tc')).mono,null);assert.equal(masses(parseFormula('Og')).average,null);});
test('standard-weight interval midpoint average and DBE',()=>{close(masses(parseFormula('C6H12O6')).average,180.1557,1e-7);assert.equal(masses(parseFormula('C8H10N4O2')).dbe,6);assert.equal(masses(parseFormula('Ca3(PO4)2')).dbe,null);});
test('proton sodium ammonium potassium',()=>{close(ion('C6H12O6','H').mz,181.070664556501);close(ion('C6H12O6','Na').mz,203.052608806271);close(ion('C6H12O6','NH4').mz,198.097213657621);close(ion('C6H12O6','K').mz,219.026546010671);});
test('charge division dimer electron correction and loss',()=>{close(ion('C6H12O6','2H').mz,91.038970504411);close(ion('C6H12O6','3H').mz,61.028405820381);close(ion('C6H12O6','dH').mz,361.134052660681);close(ion('C6H12O6','water').mz,163.060099872471);assert.throws(()=>ion('C','ammonia'));close(ion('H','H').mz,2.015101484550935);});
test('isotope carbon probabilities and exact spacing',()=>{const p=isotopePattern({C:2},1);close(p.groups[0].p,.97871449);close(p.groups[1].p,.02117102);close(p.groups[2].p,.00011449);close(p.peaks[1].mz-p.peaks[0].mz,1.00335483507);close(p.retained,1);});
test('halogen and sulfur isotope ratios',()=>{const cl=isotopePattern({Cl:1});close(cl.groups[2].p/cl.groups[0].p,.2424/.7576);const br=isotopePattern({Br:1});close(br.groups[2].p/br.groups[0].p,.4931/.5069);const s=isotopePattern({S:1});close(s.groups[2].p/s.groups[0].p,.0425/.9499);});
test('adduct atoms and charge included in isotopes',()=>{const x=ion('C','NH4');assert.deepEqual(x.composition,{C:1,N:1,H:4});const p=isotopePattern(x.composition,x.charge);assert.ok(p.peaks.some(x=>Math.abs(x.shift-.99703489445)<1e-8));const q=isotopePattern({C:2},2);close(q.peaks[1].mz-q.peaks[0].mz,.501677417535);});
test('isotope bounding and unsupported data',()=>{assert.throws(()=>isotopePattern({C:601}));assert.throws(()=>isotopePattern({Tc:1}));const p=isotopePattern({C:100,H:200,O:20,N:10});assert.ok(p.peaks.length<=4096);assert.ok(p.retained>.999);});
test('ppm and absolute tolerance',()=>{close(matchMass(100.0005,100,5,'ppm').ppm,5);assert.equal(matchMass(100.0005,100,5,'ppm').within,true);assert.equal(matchMass(99.999,100,5,'ppm').within,false);assert.deepEqual(windowFor(100,5,'ppm'),{lower:99.9995,upper:100.0005,delta:.0005});assert.deepEqual(windowFor(100,.01,'Da'),{lower:99.99,upper:100.01,delta:.01});assert.throws(()=>windowFor(100,NaN));});
test('CSV quoted fields BOM multiline tabs and duplicates',()=>{const d=importCompounds('\uFEFFName,Formula\r\n"A, B",H2O\r\n"A ""quoted""",C\n"multi\nline",O\nDup,C\nDup,C\nBad,Xx');assert.equal(d.valid.length,5);assert.equal(d.invalid.length,1);assert.equal(d.valid[0].name,'A, B');assert.equal(d.valid[1].name,'A "quoted"');assert.equal(importCompounds('Name\tFormula\nA\tC').valid.length,1);assert.equal(importCompounds('A,C\n"bad,C').invalid.length,1);assert.throws(()=>importCompounds('A,C',true));});
test('CSV roundtrip and formula injection prevention',()=>{assert.equal(parseCSV(csv([['a,"b','C6H6']]))[0].fields[0],'a,"b');assert.equal(parseCSV(csv([['=HYPERLINK("bad")','C']]))[0].fields[0][0],"'");assert.equal(parseCSV(csv([['\t@SUM(1)','C']]))[0].fields[0][0],"'");});
test('200 compounds complete exports and Skyline columns',()=>{const cs=importCompounds(Array.from({length:200},()=> 'Duplicate,C8H10N4O2').join('\n')).valid.map((c,id)=>({...c,id:id+1}));const {ions,errors}=calculate(cs,ADDUCTS.filter(a=>a.enabled),5,'ppm');assert.equal(errors.length,0);assert.equal(ions.length,800);assert.equal(summaryRows(cs,ADDUCTS.filter(a=>a.enabled),ions).length,201);assert.equal(ionRows(ions,5,'ppm').length,801);assert.equal(skylineRows(ions).length,801);assert.deepEqual(skylineRows(ions)[0],['Molecule List Name','Precursor Name','Precursor Formula','Precursor Adduct','Precursor Charge','Precursor m/z']);});
test('extra adduct registry definitions',()=>{assert.deepEqual(ion('C6H12O6','dNa').composition,{C:12,H:24,O:12,Na:1});assert.deepEqual(ion('C6H12O6','ACN').composition,{C:8,H:16,O:6,N:1});assert.deepEqual(ion('C6H12O6','MeOH').composition,{C:7,H:17,O:7});assert.deepEqual(ion('C8H10N4O2','ammonia').composition,{C:8,H:8,N:3,O:2});});
test('atom counts and mean masses across element types',()=>{assert.equal(masses(parseFormula('Ca3(PO4)2')).atoms,13);close(masses(parseFormula('C6H5Cl')).average,112.554975);close(masses(parseFormula('C6H5Br')).average,157.007475);close(masses(parseFormula('(CH3)2CHOH')).average,60.095);});

test('delimiter detection ignores quoted tabs and rejects extra header fields',()=>{assert.equal(importCompounds('"Name\twith tab",C6H6').valid.length,1);assert.throws(()=>importCompounds('Name,Formula,Extra\nA,C,x'));});

test('signed error and inclusive ppm bounds precede rounding',()=>{
 // ±5 ppm at m/z 200 is ±0.001. A 10 nanounit excess is invisible at five decimals.
 for(const sign of [-1,1]){
   const edge=200+sign*0.001,outside=edge+sign*1e-8;
   assert.equal(edge.toFixed(5),outside.toFixed(5));
   close(matchMass(edge,200,5,'ppm').ppm,sign*5,1e-9);
   assert.equal(matchMass(edge,200,5,'ppm').within,true);
   assert.equal(matchMass(outside,200,5,'ppm').within,false);
 }
 for(const n of [NaN,Infinity,-Infinity]){
   assert.throws(()=>matchMass(n,200,5,'ppm'));
   assert.throws(()=>windowFor(200,n,'Da'));
 }
});
