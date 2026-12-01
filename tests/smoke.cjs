const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert');const els={};const ctx={structuredClone,console,Date,setTimeout:()=>{},localStorage:{getItem:()=>null,setItem:()=>{}},document:{querySelector:s=>els[s]||(els[s]={innerHTML:'',value:'',showModal(){},close(){}})}};vm.createContext(ctx);vm.runInContext(fs.readFileSync('dist/app.js','utf8'),ctx);vm.runInContext(`
for(const p of ['home','catalog','chat','projects','orders','samples','support'])go(p);
go('chat');send('Je développe un savon à la vanille pour la France');
if(matches.length!==2||need.market!=='France')throw Error('Extraction');
saveProject();if(state.projects.length!==1)throw Error('Projet');
order('FL-MAN-01');document.querySelector('#qty').value='10';preview('FL-MAN-01');
if(!document.querySelector('#modal').innerHTML.includes('420'))throw Error('Total');
confirmOrder('FL-MAN-01',10);if(state.orders.length!==3)throw Error('Commande');
tracking(state.orders[0].id);confirmSample('FL-MAN-01');if(state.samples.length!==2)throw Error('Échantillon');
contact();document.querySelector('#reason').value='Besoin spécifique';document.querySelector('#channel').value='E-mail';confirmContact();if(state.support.length!==1)throw Error('Contact');
`,ctx);console.log('PASS: 7 vues, extraction, projet, total, commande, suivi, échantillon et contact (DOM simulé)');
