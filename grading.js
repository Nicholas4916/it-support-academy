const stop=new Set('the a an to of and is was were for in on with using use run ran command identified applied approved repair confirmed service restored issue problem fault fixed check checked'.split(' '));
const tokens=x=>new Set(String(x??'').toLowerCase().match(/[a-z0-9]+/g)?.filter(w=>w.length>2&&!stop.has(w))||[]);
function match(note,reference){const n=tokens(note);return [...tokens(reference)].some(w=>n.has(w));}
export function documentation(t,s){const repair=t.log.find(x=>!x.before&&x.after);const verified=t.log.some(x=>x.c===s.verify&&x.after);return [match(t.notes?.cause,[s.title,s.symptom,s.lesson,Object.keys(s.initial).join(' ')].join(' ')),!!repair&&match(t.notes?.action,repair.c),verified&&match(t.notes?.verification,s.verify+' '+s.title+' '+s.symptom)].map(Boolean)}
