/* Sensory directions are illustrative choices, not validated product references. */
const scentDirections={
ambiance:{name:'une ambiance à découvrir',choices:[['gourmand','Une envie gourmande','Des évocations douces, vanillées, caramélisées ou pâtissières.','vanille-gourmande.png','gourmand'],['floral','Une envie florale','Une impression de fleurs, légère ou enveloppante.','rose-fraiche.png','floral'],['boise','Une envie boisée','Un univers chaleureux évoquant les bois.',null,'boise']]},
gourmand:{name:'sucré / gourmand',choices:[['vanille','Vanille douce','Une piste douce et enveloppante, à explorer ensuite.','vanille-cremeuse.png','vanille'],['caramel','Caramel','Une évocation de sucre doré, crémeuse ou toastée selon votre choix.','caramel-cremeux.png','caramel'],['pistache','Pistache gourmande','Une piste douce, avec une évocation de fruits à coque.','pistache-cremeuse.png','pistache'],['chocolat','Chocolat','Une évocation de cacao, plus douce ou plus profonde.','chocolat-inspiration.png','chocolat']]},
caramel:{name:'caramel',choices:[['cremeux','Doux & crémeux','Un caramel tendre, rond et enveloppant.','caramel-cremeux.png'],['dore','Doré & chaleureux','Une impression de sucre doré, plus chaude et généreuse.','caramel-dore.png'],['toaste','Intense & toasté','Un caractère plus profond, évoquant un caramel brun et toasté.','caramel-toaste.png']]},
chocolat:{name:'chocolat',choices:[['cacao','Cacao intense','Une évocation de cacao profond, avec une impression peu sucrée.'],['doux','Doux & lacté','Une direction chocolatée ronde et enveloppante.'],['gourmand','Chocolat & vanille','Une évocation gourmande mêlant chocolat et vanille.']]},
pistache:{name:'pistache',choices:[['fraiche','Verte & fraîche','Une évocation de pistache verte, légère et végétale.','pistache-fraiche.png'],['cremeuse','Douce & crémeuse','Une pistache ronde, tendre et enveloppante.','pistache-cremeuse.png'],['gourmande','Gourmande','Une évocation de pistache aux nuances pâtissières.','pistache-gourmande.png']]},
coco:{name:'noix de coco',choices:[['fraiche','Fraîche & légère','Une évocation de coco légère et aérienne.'],['cremeuse','Douce & crémeuse','Une direction coco ronde et enveloppante.'],['boisee','Coco & bois','Une évocation de coco aux nuances boisées.']]},
amande:{name:'amande',choices:[['verte','Verte & délicate','Une évocation d’amande fraîche et végétale.'],['douce','Douce & poudrée','Une direction tendre, douce et enveloppante.'],['gourmande','Gourmande','Une amande évoquant un univers pâtissier.']]},
jasmin:{name:'jasmin',choices:[['frais','Frais & lumineux','Une évocation légère de fleurs blanches.'],['doux','Doux & enveloppant','Un univers floral tendre et arrondi.'],['intense','Riche & chaleureux','Une évocation de jasmin généreuse.']]},

vanille:{name:'vanille',choices:[['cremeuse','Douce & crémeuse','Une vanille ronde, douce et enveloppante.','vanille-cremeuse.png'],['gourmande','Gourmande','Une évocation vanillée aux accents pâtissiers.','vanille-gourmande.png'],['boisee','Boisée','Une vanille chaleureuse aux nuances de bois.','vanille-boisee.png']]},
rose:{name:'rose',choices:[['fraiche','Fraîche & légère','Une rose lumineuse, comme un bouquet fraîchement coupé.','rose-fraiche.png'],['poudree','Douce & poudrée','Une impression florale tendre et enveloppante.','rose-poudree.png'],['boisee','Rose & bois','Une rose plus chaleureuse, associée à une évocation boisée.','rose-boisee.png']]},
lavande:{name:'lavande',choices:[['fraiche','Fraîche & aromatique','Une lavande vive et herbacée.'],['douce','Douce & enveloppante','Une évocation de lavande plus tendre et ronde.'],['boisee','Lavande & bois','Une direction aromatique aux nuances chaleureuses.']]},
fraise:{name:'fraise',choices:[['fraiche','Fraîche & fruitée','Une évocation de fraise vive et légère.'],['gourmande','Douce & gourmande','Une fraise ronde et généreuse.'],['florale','Fraise & fleurs','Une direction fruitée mêlée à une évocation florale.']]},
agrumes:{name:'agrumes',choices:[['zeste','Zestée & vive','Une impression lumineuse de zestes d’agrumes.'],['florale','Agrumes & fleurs','Une direction fraîche accompagnée de notes florales.'],['boisee','Agrumes & bois','Une fraîcheur d’agrumes sur une évocation boisée.']]},
boise:{name:'bois',choices:[['sec','Sec & élégant','Une évocation de cèdre aux nuances sèches.'],['doux','Doux & enveloppant','Une direction boisée douce, évoquant le santal.'],['ambre','Chaleureux & ambré','Une impression boisée plus ronde et chaleureuse.']]},
floral:{name:'fleurs',choices:[['frais','Frais & lumineux','Un bouquet floral léger et aérien.'],['doux','Doux & poudré','Un univers floral tendre et enveloppant.'],['intense','Riche & chaleureux','Un bouquet plus généreux, aux nuances chaleureuses.']]},
musc:{name:'musc',choices:[['coton','Propre & coton','Une évocation de linge propre, douce et légère.'],['poudre','Doux & poudré','Une impression musquée enveloppante.'],['bois','Musc & bois','Un univers musqué aux nuances boisées.']]}
};
function scentGroup(text){const t=normalized(text);if(/caramel/.test(t))return 'caramel';if(/chocolat|cacao/.test(t))return 'chocolat';if(/pistache|pistage/.test(t))return 'pistache';if(/coco/.test(t))return 'coco';if(/amande/.test(t))return 'amande';if(/jasmin/.test(t))return 'jasmin';if(/vanille/.test(t))return 'vanille';if(/\brose\b/.test(t))return 'rose';if(/lavande/.test(t))return 'lavande';if(/fraise/.test(t))return 'fraise';if(/citron|agrume|orange|bergamote/.test(t))return 'agrumes';if(/musc|coton/.test(t))return 'musc';if(/bois|cedre|santal/.test(t))return 'boise';if(/floral|fleur|jasmin/.test(t))return 'floral';if(/sucre|gourmand|dessert|patisser|bonbon/.test(t))return 'gourmand';return null}
function offerDirections(repeat=false){if(!draft.product)return null;if(/creme/.test(normalized(draft.product))&&(!draft.productDetail||!draft.texture))return null;const group=scentGroup(draft.intention)||((!draft.intention||/^(?:a preciser|a explorer)$/.test(normalized(draft.intention)))?'ambiance':null);if(!group)return null;if(!repeat&&(draft.pendingOlfactory===group||(draft.olfactoryChoice?.group===group&&draft.intention.includes(draft.olfactoryChoice.title))))return null;draft.pendingOlfactory=group;return {role:'bot',text:group==='ambiance'?'Pas besoin de connaître une note précise. Voici trois univers pour commencer : lequel vous attire ?':group==='gourmand'?'« Sucré » peut évoquer plusieurs univers. Pour votre '+draft.product.toLowerCase()+', voici quatre pistes à découvrir. Laquelle vous attire ?':`Pour votre ${draft.product.toLowerCase()}, explorons trois directions autour de ${scentDirections[group].name}. Laquelle se rapproche le plus de votre idée ?`,scentGroup:group};}

const noteTiles = {
  fraise: 'top-left', agrumes: 'top-center', lavande: 'top-right',
  coco: 'middle-left', amande: 'middle-center', jasmin: 'middle-right',
  boise: 'bottom-left', musc: 'bottom-center', floral: 'bottom-right',
};

function scentProposal(message) {
  if (message.role !== 'bot') return null;
  const directions = Object.hasOwn(scentDirections, message.scentGroup) ? scentDirections[message.scentGroup] : null;
  if (directions) {
    return {
      image: noteTiles[message.scentGroup] ? {tile: noteTiles[message.scentGroup]}
        : message.scentGroup === 'chocolat' ? {file:'chocolat-inspiration.png'} : null,
      choices: directions.choices.map(([, title, description, file, group]) => ({
        title,
        description,
        image: file ? {file} : noteTiles[group] ? {tile: noteTiles[group]} : null,
      })),
    };
  }
  if (!Array.isArray(message.referenceIds)) return null;
  const choices = message.referenceIds.flatMap(id => {
    const reference = fragranceRefs.find(item => item.id === id);
    if (!reference) return [];
    const {name:title, description, file, note} = reference;
    return [{title, description, image: file ? {file} : noteTiles[note] ? {tile: noteTiles[note]} : null}];
  });
  return choices.length ? {choices} : null;
}

function scentMessageText(message) {
  const text = message.text ?? '';
  const proposal = scentProposal(message);
  if (!proposal) {
    return message.role === 'bot'
      ? text.replace('Consultez leurs cartes ci-dessous. ', '')
        .replace('Vous pouvez aussi cliquer sur « Expliquez-moi la question » pour obtenir une explication de la question en cours.', 'Vous pouvez m’écrire « Expliquez-moi la question ».')
      : text;
  }
  const lines = [text, '', ...proposal.choices.map(({title, description}) => title + ' — ' + description)];
  if (message.followUp) lines.push('', message.followUp);
  return lines.join('\n');
}

function scentChoiceFromText(group, text) {
  const choices = scentDirections[group]?.choices;
  const clean = normalized(text).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!choices || text.includes('?') || /\b(?:ou|or|pas de|eviter)\b|^(?:peux|pouvez|explique|what|can)\b/.test(clean)) return null;

  const ordinal = clean.match(/(?:^|\b(?:la|le|the|option) )([1-4]|premiere?|deuxieme|seconde?|troisieme|quatrieme|first|second|third|fourth)(?: option| piste| choix)?$/);
  if (ordinal) {
    const order = [/^(?:1|premiere?|first)$/, /^(?:2|deuxieme|seconde?|second)$/, /^(?:3|troisieme|third)$/, /^(?:4|quatrieme|fourth)$/];
    return choices[order.findIndex(pattern => pattern.test(ordinal[1]))]?.[0] ?? null;
  }

  const words = ' ' + clean + ' ';
  const mentions = choices.filter(([id, title]) => [id, title].some(label => {
    const token = normalized(label).replace(/ & /g, ' et ');
    return words.includes(' ' + token + ' ');
  }));
  return mentions.length === 1 ? mentions[0][0] : null;
}

function applyScentDirection(group,id){const set=scentDirections[group],choice=set?.choices.find(c=>c[0]===id);if(!choice)return null;draft.pendingOlfactory=null;if(choice[4]){draft.discoveryFamily=group;draft.olfactoryChoice=null;setField('intention',scentDirections[choice[4]].name);return {choice,next:choice[4]}}draft.olfactoryChoice={group,id,title:choice[1]};if(!draft.character||/^(?:sucree?|gourmande?)(?: \/ gourmande?)?$/.test(normalized(draft.character)))setField('character',choice[1]);setField('intention',set.name+' — '+choice[1]);return {choice,next:null}}
