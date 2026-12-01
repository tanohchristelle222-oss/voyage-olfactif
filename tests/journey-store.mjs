import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const context=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(new URL('../dist/journey-store.js',import.meta.url),'utf8'),context);
const J=context.window.HorizonJourney;
const p={id:'PRJ-TEST',idea:'Un savon à la cerise',product:'Savon',intention:'cerise',market:'France',volume:'500 savons',audience:'',constraints:''};
assert.equal(J.stage(p),'draft');
assert.throws(()=>J.submit({...p,volume:''}));
assert.throws(()=>J.advance(p));
J.submit(p);
assert.equal(J.stage(p),'submitted');
assert.equal(p.request.revision,1);
assert.throws(()=>J.submit(p));
assert.equal(J.sampleFor(p),null);
for(const stage of ['qualifying','validated','preparing','shipping','received']){
  J.advance(p);assert.equal(J.stage(p),stage);
  const s=J.sampleFor(p);
  if(['preparing','shipping','received'].includes(stage)){
    assert.equal(s.projectId,p.id);assert.equal(s.note,'cerise');
    assert.equal(s.phase,{preparing:0,shipping:1,received:2}[stage]);
  }else assert.equal(s,null);
}
assert.throws(()=>J.advance(p));
const firstSample=J.sampleFor(p);
p.intention='chocolat';
assert.equal(J.stage(p),'draft');
assert.equal(p.request.snapshot.intention,'cerise');
assert.throws(()=>J.advance(p));
J.submit(p);
assert.equal(p.request.revision,2);
assert.equal(p.request.snapshot.intention,'chocolat');
assert.equal(p.previousRequests[0].snapshot.intention,'cerise');
assert.equal(firstSample.note,'cerise');
assert.notEqual(p.request.id,firstSample.requestId);
// Enriching an existing request preserves its old brief and requires review.
p.intensity='Discrète';
assert.equal(J.stage(p),'draft');
J.submit(p);
assert.equal(p.request.snapshot.intensity,'Discrète');
assert.equal(p.request.revision,3);
// Requests made before the expanded brief stay valid until new details change.
const old={id:'PRJ-OLD',idea:'Savon rose',product:'Savon',intention:'rose',market:'France',volume:'200 savons',audience:'adultes',constraints:''};
old.request={id:'PRJ-OLD-R1',revision:1,stage:'submitted',signature:J.signature(old,['product','intention','market','audience','volume','constraints']),snapshot:{...old},events:[]};
assert.equal(J.stage(old),'submitted');
old.character='Frais';
assert.equal(J.stage(old),'draft');
console.log('PASS: required brief fields, explicit lifecycle, sample linkage, immutable submitted brief and revisions.');
