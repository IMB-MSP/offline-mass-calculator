import {ELECTRON_MASS,REFERENCE_VERSION} from '../data/atomic-masses.js';
import {matchMass} from './mass-engine.js';

// Describe only applied compounds. Draft imports and rejected rows stay private.
export function calculationRecord(manifest,{compounds,ions,errors,polarity,adducts,tolerance,unit,
  precision,selected,ion,observed,badInput,representation,preview,created}) {
  const target=ion ? {compoundId:ion.compound.id,adductId:ion.adduct.id,theoreticalMz:ion.mz} : null;
  let comparison=null;
  if(observed || badInput){
    comparison={observedMzInput:observed,target};
    try {
      if(!ion) throw Error('No selected ion for comparison.');
      if(badInput) throw Error('Invalid observed m/z.');
      const match=matchMass(Number(observed),ion.mz,tolerance,unit);
      if(!Number.isFinite(match.ppm)) throw Error('Mass error exceeds the numeric range.');
      Object.assign(comparison,match,{differenceMz:Number(observed)-ion.mz});
    } catch(e){comparison.error=e.message;}
  }
  return {
    format:'imb-msp.formula-results',schemaVersion:2,manifest,
    // Version 1 called the app version "engine". Keep its meaning for existing readers.
    engine:manifest.appVersion,reference:REFERENCE_VERSION,created,polarity,adducts,tolerance,unit,
    precision,compoundCount:compounds.length,ionCount:ions.length,
    averageConvention:'NIST standard atomic weight; interval midpoint when interval supplied',
    isotopes:'Natural-abundance bounded convolution; 4096 states, preview <=600 atoms',
    conventions:{
      masses:'Neutral Da. Monoisotopic mass uses the most abundant isotope of each element.',
      ions:'Apply multiplier, additions and removals. Subtract signed charge times electron mass, then divide by absolute charge.',
      electronMassU:ELECTRON_MASS,
      comparison:'ppm = (observed - theoretical) / theoretical × 10^6. Inclusive window with 1e-12 m/z allowance.',
      preview:'Pruned at 1e-16 per element and 1e-14 during convolution. Two million operations maximum. No peak broadening. Nominal M to M+2 use weighted centroids. Fine view shows up to 100 peaks at or above 0.01% relative abundance.',
      limits:'Ion forms and neutral losses are candidates. Mass agreement alone cannot establish identity.'
    },
    compounds,ionResults:ions.map(({compound,adduct,composition,charge,mz,lower,upper})=>({
      compoundId:compound.id,adductId:adduct.id,composition,charge,mz,lower,upper
    })),
    errors,selection:{compoundId:selected,target,representation,preview},comparison
  };
}
