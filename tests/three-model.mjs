import assert from 'node:assert/strict';
globalThis.window={};globalThis.document={createElement:()=>({getContext:()=>null})};
const {makeStation,productModel,bottle}=await import('../src/horizon3d.js');
function validate(object){let meshes=0;object.traverse(o=>{if(!o.isMesh)return;meshes++;o.geometry.computeBoundingBox();for(const n of [...o.geometry.boundingBox.min.toArray(),...o.geometry.boundingBox.max.toArray()])assert(Number.isFinite(n))});assert(meshes>0)}
for(let i=0;i<4;i++)for(const [done,open] of [[false,false],[false,true],[true,true]]){const station=makeStation(i,done,open,{product:'Savon',intention:'pistache'});validate(station);assert.equal(station.userData.room,i);assert.equal(station.userData.kind,'laboratory-station');assert(station.userData.feature);assert(!station.userData.hinge)}
for(const product of ['Savon','Gel douche','Bougie','Parfum','Crème','Autre produit parfumé'])validate(productModel(product));validate(bottle());
assert.equal(typeof window.HorizonScene.mount,'function');console.log('PASS : 4 stations × 3 états, 6 produits 3D, flacons et coffret, géométries finies et API de scène.');
