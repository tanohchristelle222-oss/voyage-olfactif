/* Personal reference list: only saved, sampled or ordered references. */
window.HorizonReferences=(()=>{
const profile=typeof activeProfile!=='undefined'&&activeProfile?activeProfile:null;
const storageKey='horizon-references-v1:'+(profile?.email||'demo');
const catalogue=[{id:'FL-MAN-01',name:'Vanille velours',description:'Évocation vanillée douce et enveloppante.'},{id:'FL-MAN-02',name:'Vanille boisée',description:'Évocation vanillée aux nuances boisées.'},{id:'FL-CIT-01',name:'Agrumes éclat',description:'Un univers zesté et lumineux.'},{id:'FL-VAN-01',name:'Musc coton',description:'Une impression musquée douce et poudrée.'},{id:'FL-FRA-01',name:'Rose du jardin',description:'Une évocation florale autour de la rose.'},{id:'FL-MEN-01',name:'Lavande fraîche',description:'Une direction aromatique et fraîche.'}];
const aliases={'DEMO-VAN-01':'FL-MAN-01','DEMO-VAN-02':'FL-MAN-02','DEMO-MUS-01':'FL-VAN-01','DEMO-LAV-01':'FL-MEN-01'};
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function resolve(ref){const id=aliases[ref.id]||ref.id,known=catalogue.find(p=>p.id===id);return {...ref,...known,id}}
function saved(){return read(storageKey,[])}
function add(ref){const r=resolve(ref),list=saved(),index=list.findIndex(p=>p.id===r.id);if(index<0)list.push({...r,savedAt:new Date().toISOString()});try{localStorage.setItem(storageKey,JSON.stringify(list))}catch{}return r}
function all(){const map=new Map();function merge(ref,source){const r=resolve(ref);if(!r.id)return;const record=map.get(r.id)||{...r,sources:[]};if(!record.sources.includes(source))record.sources.push(source);map.set(r.id,record)}for(const r of saved())merge(r,'saved');const state=read('fragrance-demo-v2',null);for(const o of state?.orders||[]){const p=catalogue.find(p=>p.id===o.product);if(p)merge(p,'ordered')}for(const o of state?.samples||[]){const p=catalogue.find(p=>p.id===o.product);if(p)merge(p,'sample')}
const tracked=read('horizon-samples-v1:'+(profile?.email||'demo'),[]);const names={'Vanille velours':'FL-MAN-01','Rose pétale':'DEMO-ROS-01','Pistache douce':'DEMO-PIS-01'};for(const s of tracked){const id=s.referenceId||names[s.name]||catalogue.find(p=>p.name===s.name)?.id;if(id)merge({id,name:s.name,description:s.note||'Référence associée à votre demande d’échantillon.'},'sample')}return [...map.values()]}
return {all,add,resolve,catalogue};
})();
