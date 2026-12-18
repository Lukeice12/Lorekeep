// The builder only needs the Beast restrictions, not hundreds of stat blocks.
import {writeFileSync} from 'node:fs';
import {srd} from '../public/bestiary-data.mjs';
import {adventures} from '../public/bestiary-adventures.mjs';
import {revised} from '../public/bestiary-revised.mjs';
import assert from 'node:assert/strict';
// Include the generic ice frog. Named adventure profiles remain DM-only.
const rows=[...srd,...revised,...adventures.filter(p=>p.key==='fs-giant-ice-frog')].filter(p=>p.family==='Beast')
  .sort((a,b)=>a.name.localeCompare(b.name)).map(p=>[p.key,p.name,p.size,p.cr,
    Number(p.movement.includes('swim'))+2*Number(p.movement.includes('fly'))]);
assert.equal(rows.length,172);
writeFileSync(new URL('../public/beast-forms.mjs',import.meta.url),
  '// From the CC BY SRDs 5.1 and 5.2.1 and Lorekeep’s ice frog. See scripts/prepare-forms.mjs and SRD.md.\n'+
  'export const beastForms=[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n');
