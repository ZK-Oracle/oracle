// Inventory of release evidence. A local model does not establish deployed program safety.
export function evidence(required=['model.bounded','model.noReplay','model.revokedStops','program.equivalence','deployment.identity']){
 if(!Array.isArray(required)||!required.length||required.length>32||required.some(x=>typeof x!=='string'||!/^[A-Za-z][A-Za-z0-9_.]{0,79}$/.test(x)))throw Error('invalid requirements');
 const known=['model.bounded','model.noReplay','model.revokedStops'];
 const missing=required.filter(x=>!known.includes(x));
 return {scope:'formal/Gate.lean · reservation model only',covered:required.filter(x=>known.includes(x)),missing,
   action:missing.length?'hold':'model-only',authorizesPayment:false,
   issue:missing.length?'Missing evidence for '+missing.join(', ')+'. Supply a reproducible check, pinned revision and exact scope.':null};
}
