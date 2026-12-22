import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {ELEMENTS,ELECTRON_MASS,REFERENCE_VERSION} from '../data/atomic-masses.js';
import {ADDUCTS,NEGATIVE_ADDUCTS} from '../data/adduct-definitions.js';

const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function snapshot(id,snapshotVersion,values,expected,source) {
  const sha256=hash(JSON.stringify(values));
  if(sha256!==expected) throw Error('Review changed reference values and version for '+id);
  return {id,snapshotVersion,sha256,...source};
}

export const manifest={
  schemaVersion:1,toolId:pkg.name,appVersion:pkg.version,
  engine:{id:'imb-msp-formula',version:'1.0.0'},
  sourceRevision:null,releaseTag:pkg.version==='1.3.0'?'v1.3.0':null,
  referenceData:[
    snapshot('atomic-masses-and-isotopes',REFERENCE_VERSION,ELEMENTS,
      '0dacfb64ccef250c3a3b482aa051a512b65a6087b7cda0e52eb5ef90d681a30a',{
        source:'NIST Atomic Weights and Isotopic Compositions, retrieved 2026-11-05. Natural isotope data and interval midpoint weights.',
        url:'https://physics.nist.gov/PhysRefData/Compositions/',
        sourceSha256:hash(fs.readFileSync('data/nist-reference.txt'))
      }),
    snapshot('electron-mass','CODATA-2018',{ELECTRON_MASS},
      'e7ff278a3a635132709f86d0e960480a49ade491fa016ae467a6caaa08db43d0',{
        source:'CODATA 2018 electron mass in u. Retrieval date unknown.',url:'https://physics.nist.gov/cuu/Constants/'
      }),
    snapshot('adducts','local-1',{ADDUCTS,NEGATIVE_ADDUCTS},
      '4fb2849b46da04c4ab172510aa76d40a0ba3a71ec4ef9a21fe17638e3efd4b9b',{
        source:'IMB-MSP positive and negative ion definitions from v1.2.1. Earlier provenance unverified.'
      })
  ]
};
