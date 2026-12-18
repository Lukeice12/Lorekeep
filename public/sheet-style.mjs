// Stored IDs are stable and deliberately small. Assets, SVG and CSS are
// resolved here, never supplied by a player or the remote character link.
// Name, night, body, light-mode ink, dark-mode ink, trim.
export const palettes=[
  ['Garnet','#25141b','#733137','#881f30','#ff9b8e','#ecc481'],
  ['Clockwork','#21191b','#84502b','#884112','#ffbc82','#ffd990'],
  ['Crystal boughs','#0e2526','#176958','#006045','#71e1c0','#a4f2dc'],
  ['Caldera','#2e1724','#862c1c','#9c2912','#ff9274','#ffc699'],
  ['Hearthfire','#272137','#614331','#73501a','#f7c479','#ffd884'],
  ['Sun court','#2c2013','#99622b','#745306','#f5d378','#ffeeb3'],
  ['Porcelain','#222e41','#41688a','#185788','#a3daff','#d6eafa'],
  ['Rainfall','#151f31','#334868','#274a77','#9bbde9','#c8d6ed'],
  ['Darksteel','#121522','#373644','#554062','#d1bcdc','#e4c8db'],
  ['Firefly','#181f32','#266971','#105c68','#78efda','#eff6aa'],
  ['Winter lacquer','#2c1227','#7f2341','#932049','#ff97bd','#f2d5a5'],
  ['Broken blade','#1e2133','#4d596f','#4b4d70','#c0c9ff','#e1e4ff'],
  ['Moon crystal','#181735','#504085','#583897','#c0aaff','#ebd6ff'],
  ['Academy','#1c1936','#563560','#722677','#eea2ec','#ffdeb9'],
  ['Autumn court','#301a21','#873e1e','#813b1c','#ffa078','#f9d291'],
  ['Glacier','#101b31','#165277','#155383','#79caff','#b5edff'],
  ['Sunlit reef','#05212e','#106271','#026170','#75e0ea','#ffdb92'],
  ['Ironworks','#211c22','#55484b','#703e43','#d99d8d','#ebbc84'],
  ['Thornwood','#101f1b','#2d5427','#3a611f','#aadc84','#dbefa0'],
  ['Black opal','#151922','#293445','#2d4d70','#8cdac9','#91c9ef'],
  // IDs 20 onward have a coordinated choice in all four libraries. Earlier
  // IDs remain independent, including Plain at different frame/backdrop IDs.
  ['Steam City','#102428','#266769','#165353','#8ed8cc','#ffc083'],
  ['Sky bridges','#192441','#357696','#19587d','#96dafa','#ffe1a3'],
  ['Crystal cathedral','#251845','#61539a','#563991','#ceb5ff','#92f7fa'],
  ['Snow lanterns','#17293c','#547999','#235478','#a7dafa','#ffbb77'],
  ['Leviathan','#081d2b','#144c69','#174962','#75dcea','#8ef2c1'],
  ['Storm forge','#201b30','#544765','#4c425d','#d7caff','#ffe36a'],
  ['Amber fields','#28220e','#726025','#654804','#eed277','#fff0ad'],
  ['Moonlit grove','#0e2527','#365846','#245543','#9fd9b5','#d8ccff'],
  ['Dragon court','#2a1212','#7a252d','#8d1d25','#ffa4a6','#ffe26a'],
  ['Marsh lights','#1e2133','#40592d','#405820','#d1ec83','#72f8cb'],
  ['Painted desert','#361b1f','#a54c33','#85401e','#ffc09a','#85efde'],
  ['Raven rookery','#101321','#333558','#3b3e62','#bbc6ff','#eca6b2'],
  ['Star sailor','#0e1538','#263b83','#293981','#a6c8ff','#ffdb71'],
  ['Sunken temple','#0e2521','#206659','#155d52','#7be3ce','#f6d29a'],
  ['Phoenix rites','#341421','#a13246','#9d233f','#ffb1ad','#ffcc55'],
  ['Clock garden','#27250e','#56622d','#4d5718','#dded93','#ffaeb1'],
  ['Rose masque','#321729','#873355','#8c254e','#ffaccd','#ffecda'],
  ['Polar night','#101a3c','#234689','#224981','#a2ccff','#6bffce'],
  ['Pearl court','#312141','#6c527c','#654169','#f4c2ed','#bbf3ea'],
  ['Eclipse','#130e20','#453062','#553768','#d6acf9','#ffb24e']
];
export const frames=[
  'Plain','Astrolabe','Sunburst','Briar','Compass','Moon phases','Gearwork','Crystals','Vine','Laurel','Crown','Arcane seal','Pearls','Thorns','Starfall','Shield',
  'Braided cord','Tower guard','Fencing foils','Wax seal',
  'Boiler gauges','Tied cables','Rose window','Lantern garland','Tidal fins','Thunderbolts','Wheat sheaves','Antlers',
  'Dragon horns','Lotus pond','Scarab','Raven quills','Sextant','Temple gates','Phoenix wings','Garden keys',
  'Masquerade','Snowflakes','Clamshells','Solar corona'
];
export const backdrops=[
  'Citadel','Highlands','Star chart','Interlocking rings','Art deco','Tiled scales','Lattice','Fireflies','Dunes','Quilt','Branches','Rain','Plain',
  'Hex masonry','Water ripples','Herringbone','Arched windows','Knotted ropes','Feather fans','Mosaic stars',
  'Steam skyline','Suspended bridges','Crystal spires','Snowy lantern walk','Whale road','Thunderheads','Windmill fields','Silver birches',
  'Dragon flight','Reed beds','Mesa trail','Rooftop ravens','Sky orbits','Drowned pillars','Firebirds','Topiary maze',
  'Ballroom drapes','Needle peaks','Pearl screens','Black sun'
];
// Shadow, mineral, illuminated surface, glint, ink and a surface pattern.
export const diceFinishes=[
  ['Gem mix'],
  ['Royal ruby','#290e14','#841831','#de3940','#ff9469','#ffde98','mineral'],
  ['Deep sapphire','#09142f','#173873','#2d7cd7','#9bdfff','#d9f4ff','star'],
  ['Jade glass','#092525','#076553','#20b47b','#a3fdd4','#ffeaae','mineral'],
  ['Amethyst','#210e39','#522582','#9c56cc','#ffc2fb','#ffe1b4','star'],
  ['Molten gold','#361906','#86420f','#da7e24','#ffe88c','#fff0bf','metal'],
  ['Frostfire','#091e39','#22739b','#66cef1','#e1ffff','#f5fcff','frost'],
  ['Blush opal','#421436','#943762','#e283b2','#ffe0c5','#ffe6f4','frost'],
  ['Darksteel','#0d0e17','#2a2939','#6d727e','#c5ccdc','#d0f9ff','metal'],
  ['Fireflies','#081a21','#09465b','#258b87','#71eac4','#f2ff86','star'],
  ['Bloodstone','#140e17','#33222d','#a81830','#ef674b','#ffc383','rift'],
  ['Quicksilver','#131724','#3c5670','#8298ad','#d1fff7','#ffffff','metal'],
  ['Moonshadow','#0a0c20','#322370','#6d4adc','#d898ff','#b3f4ff','frost'],
  ['Scrollwork','#171220','#673426','#a26436','#f6b756','#ffe595','wave'],
  ['Wild amber','#2e140a','#853805','#df5918','#ffd272','#fff7a4','rift'],
  ['Whitecap','#091a34','#08778d','#53adbb','#c1efff','#ffedd3','wave'],
  ['Abyss','#110a26','#231453','#573f9d','#ac55bc','#ffaccf','rift'],
  ['Copperleaf','#2d111b','#773928','#c86847','#f7b672','#ffe09b','metal'],
  ['Forest mist','#09171e','#2c4632','#579a64','#c5eb8b','#fff5be','wave'],
  ['Aurora','#0c1130','#362671','#0fb798','#d8c6ff','#defff9','star'],
  ['Brass piston','#111419','#204540','#388c80','#a4d5bb','#ffcb83','rivet'],
  ['Wind glass','#071b34','#1e5578','#57a3cd','#d3faff','#fff3b7','silk'],
  ['Prism choir','#170d32','#502c7b','#8b64cf','#edafff','#acfff7','prism'],
  ['Snow globe','#13223a','#355474','#6e9fbd','#e0ffff','#ffcf81','snow'],
  ['Kelp pearl','#06151b','#033f56','#128575','#5de4be','#e3ffff','scale'],
  ['Storm iron','#161025','#373552','#776e8e','#d2c8e3','#ffee7d','bolt'],
  ['Honeycomb','#401d05','#913d0b','#e49024','#ffdd72','#ffffcf','honey'],
  ['Moonstone','#191929','#304340','#54906e','#c5f6de','#e9d2ff','silk'],
  ['Dragon glass','#31091a','#721525','#be1631','#fc6a52','#ffea71','scale'],
  ['Bog flame','#182018','#44601a','#75a83e','#edfa87','#adfff2','wisp'],
  ['Sandstone','#32131b','#923e24','#d67946','#ffe1a1','#9dffea','strata'],
  ['Black feather','#080e20','#202540','#514d7a','#a295d8','#ffb5d5','quill'],
  ['Meteorite','#060d29','#1e2971','#4844bd','#9fb4fc','#ffdd6c','bolt'],
  ['Verdigris','#042125','#106059','#46a38a','#bcdb96','#ffdfab','rivet'],
  ['Phoenix heart','#350914','#7a1925','#ee534b','#ffb233','#fff5a8','quill'],
  ['Watch spring','#171a07','#485327','#90a04a','#ffeda3','#ffd0c3','honey'],
  ['Velvet rose','#2e0924','#721d4f','#ba4278','#ffb5ad','#fff2c5','silk'],
  ['Boreal ice','#091130','#133573','#4266d4','#84bffe','#89ffe0','snow'],
  ['Abalone','#261634','#573a69','#a07cb5','#ffbefc','#bcfff1','strata'],
  ['Eclipse stone','#100726','#231334','#563978','#cd83e8','#ffbb51','wisp']
];
export const firstSet=20;
const lists={palette:palettes,frame:frames,backdrop:backdrops,dice:diceFinishes};
export const defaultStyle=Object.freeze({palette:0,frame:0,backdrop:0,dice:0});
export const validStyle=s=>!!s&&typeof s==='object'&&Object.getPrototypeOf(s)===Object.prototype&&
  Object.keys(s).length===4&&Object.entries(lists).every(([k,l])=>Object.hasOwn(s,k)&&Number.isInteger(s[k])&&s[k]>=0&&s[k]<l.length);
export const styleOf=s=>validStyle(s?.details?.cosmetics)?s.details.cosmetics:defaultStyle;
export const finishOf=n=>Number.isInteger(n)&&n>=0&&n<diceFinishes.length?diceFinishes[n]:diceFinishes[0];
export const styleVars=s=>{
  const [,night,body,ink,bright,trim]=palettes[s.palette];
  return `--look-night:${night};--look-body:${body};--look-ink:${ink};--look-bright:${bright};--look-trim:${trim}`;
};
export function styleAttrs(s){
  const value=styleOf(s);
  return `data-palette="${value.palette}" data-dice-finish="${value.dice}" data-backdrop="${value.backdrop}" style="${styleVars(value)}"`;
}

const tile=(n,body,offset=0)=>Array.from({length:n},(_,i)=>
  `<g transform="rotate(${offset+i*360/n})">${body}</g>`).join('');
const circle=(r,w)=>`<circle r="${r}" stroke-width="${w}"/>`;
const dot=(r,y)=>`<circle cy="${-y}" r="${r}" fill="currentColor" stroke="none"/>`;
const spike='<path d="M-3 -38 0 -49 3 -38Z" fill="var(--look-night)"/>';
const diamond='<path d="M0 -47 3 -41 0 -37 -3 -41Z" fill="currentColor"/>';
const leaves='<path d="M-9 -38Q-3 -47 6 -42Q0 -38 -9 -38ZM-7 -39L4 -42"/>';
const star='<path d="M0 -49Q0 -43 6 -42Q0 -41 0 -35Q0 -41 -6 -42Q0 -43 0 -49Z" fill="currentColor"/>';
const enamel='var(--look-body)',metal='currentColor';
const line=(d,fill='none',width=1.5)=>'<path d="'+d+'" stroke-width="'+width+'" stroke-linecap="round" fill="'+fill+'"/>';
const pair=body=>body+'<g transform="scale(-1 1)">'+body+'</g>';
const lantern=line('M-3 -46H3L5 -42 3 -38H-3L-5 -42Z',enamel)+
  line('M-2 -48H2M-2 -36H2M0 -45V-39',metal,2);
const feather=line('M-6 -38Q-5 -47 7 -46L3 -43 5 -43Q1 -38 -6 -38Z',enamel)+line('M-8 -37 2 -43');
const flake=line('M0 -37V-50M-4 -46 0 -43 4 -46M-4 -40 0 -43 4 -40M-2 -48 0 -46 2 -48');
const ornaments=[
  ()=>'',()=>circle(42,1.3)+tile(12,diamond)+tile(48,'<path d="M0 -39V-41"/>'),
  ()=>tile(24,spike)+circle(40,1.6)+tile(12,dot(1.7,40)),
  ()=>tile(10,leaves)+tile(5,spike),
  ()=>tile(4,spike+star)+tile(4,diamond,45)+circle(41,1.1),
  ()=>circle(40,1)+tile(6,'<path d="M4 -44A6 6 0 1 0 4 -36Q-3 -40 4 -44Z" fill="currentColor"/>')+tile(6,dot(1.8,41),30),
  ()=>circle(42,3.8)+tile(16,'<path d="M-3 -42V-47H3V-42" stroke-width="2.1"/>')+tile(8,dot(1.7,42),11.25),
  ()=>tile(8,'<path d="M0 -49 6 -42 0 -36 -6 -42Z" fill="var(--look-body)"/><path d="M0 -49V-36M-6 -42H6"/>')+tile(8,dot(1.8,41),22.5),
  ()=>tile(16,leaves)+tile(8,dot(1.7,43),11),
  ()=>tile(14,'<path d="M0 -38Q-7 -44 -7 -47Q2 -45 0 -38ZM0 -38Q9 -37 11 -41Q4 -42 0 -38Z" fill="currentColor"/>'),
  ()=>circle(41,1.5)+'<path d="M-15 -36 -19 -47 -8 -40 0 -51 8 -40 19 -47 15 -36Q0 -41 -15 -36Z" fill="var(--look-body)"/>'+tile(6,dot(1.5,42)),
  ()=>tile(2,'<path d="M0 -49 8 -39 M0 -49 -8 -39 M42 24 41 13 M42 24 31 25 M-42 24 -41 13 M-42 24 -31 25"/>')+circle(42,1.3)+tile(12,dot(1.8,42)),
  ()=>circle(41,1)+tile(24,'<circle cy="-41" r="3.2" fill="var(--look-body)"/>')+tile(24,dot(1.1,42)),
  ()=>tile(12,'<path d="M-8 -38 1 -47 0 -39 7 -41" fill="var(--look-night)"/>'),
  ()=>tile(8,star)+tile(8,dot(1.5,43),22.5),
  ()=>'<path d="M-40 -35Q-18 -35 0 -45Q18 -35 40 -35L39 13Q36 33 0 49Q-36 33 -39 13Z" stroke-width="2"/>'+tile(4,diamond,45),
  // Four unpaired heraldic designs.
  ()=>tile(10,line('M-13 -40C-4 -50 4 -33 13 -40M-13 -40C-4 -31 4 -48 13 -40','none',2)),
  ()=>circle(43,1.4)+tile(6,line('M-5 -37V-47H-2V-44H2V-47H5V-37Z',enamel)+line('M0 -37V-41'))+tile(6,diamond,30),
  ()=>pair(line('M-37 34 -30 28 -19 38M-38 21 -30 28 -40 38M-36 28 -46 4 -44 -18 -37 -30 -40 -17 -41 4 -31 26Z',enamel))+
    line('M-9 37 0 48 9 37',metal),
  ()=>circle(41,2)+line('M-10 37 -16 49 -6 46 -1 51 3 39 8 50 12 45 18 47 10 36',enamel)+
    '<circle cy="39" r="9" fill="var(--look-night)"/>'+line('M-4 39 0 35 4 39 0 43Z',metal),
  // A different silhouette for each coordinated set. Keep faces clear in
  // the middle and leave a little room outside the ring for the stroke.
  ()=>circle(43,2.1)+tile(4,'<circle cy="-42" r="7" fill="var(--look-night)"/>'+
    line('M-4 -42A4 4 0 0 1 4 -42M0 -40 2 -44','none',1.8))+tile(8,dot(1.6,43),22.5),
  ()=>tile(8,line('M-16 -40Q0 -33 16 -40M-16 -39Q0 -49 16 -39M0 -43V-37M-8 -42V-38M8 -42V-38'))+
    tile(8,line('M-2 -37V-48H2V-37Z',enamel),22.5),
  ()=>tile(12,line('M0 -37Q-10 -41 0 -49Q10 -41 0 -37Z',enamel)+dot(1.3,43))+
    tile(12,dot(1,39),15),
  ()=>circle(41,1.2)+tile(6,lantern,30)+tile(6,flake),
  ()=>tile(8,line('M-12 -37Q-4 -37 8 -48Q4 -42 7 -38Q-1 -35 -12 -37Z',enamel)+line('M-4 -38Q2 -38 8 -48'))+
    tile(8,dot(1.3,42),22.5),
  ()=>tile(6,line('M-7 -50H1L-2 -43 7 -46 -4 -34 -1 -41 -9 -39Z',metal),30)+circle(40,1.2),
  ()=>tile(8,line('M-9 -38Q-3 -43 7 -45M-5 -41 -8 -46 -2 -42M-2 -42 -3 -48 1 -43M0 -42 7 -40 4 -43M4 -44 9 -49 7 -44',enamel)),
  ()=>circle(40,1.2)+pair(line('M-9 -37Q-25 -37 -34 -47M-21 -39Q-24 -43 -21 -48M-29 -43 -39 -41 -43 -44M-31 -37Q-45 -34 -42 -21M-40 -31 -46 -35','none',2.45))+diamond,
  ()=>pair(line('M-13 -36Q-33 -34 -35 -48Q-44 -31 -29 -22Z',enamel)+line('M-19 -34Q-30 -30 -35 -44M-23 -31 -26 -35'))+
    tile(2,line('M-7 -38 0 -48 7 -38 0 -34Z',metal))+tile(2,spike,90),
  ()=>tile(6,line('M0 -37Q-12 -37 -11 -44L-5 -42Q-3 -46 0 -49Q3 -46 5 -42L11 -44Q12 -37 0 -37Z',enamel)+
    line('M-5 -42 0 -37 5 -42M0 -48V-39')),
  ()=>circle(41,1.5)+pair(line('M-5 -37Q-17 -41 -21 -48Q-8 -45 -3 -43Z',enamel)+line('M-10 -41 -14 -46'))+
    '<ellipse cy="-41" rx="5" ry="7" fill="var(--look-body)"/>'+line('M0 -36V-44M-4 -43H4')+tile(2,diamond,90),
  ()=>tile(10,feather)+tile(2,line('M-5 -38 -2 -47 5 -50 3 -40Z',metal)),
  ()=>circle(44,1)+tile(3,line('M-15 -39Q0 -47 15 -39M-12 -40 0 -34 12 -40M0 -34V-49M-3 -46H3','none',1.9))+
    tile(3,star,60),
  ()=>tile(4,line('M-12 -38V-46H12V-38M-7 -38V-44H7V-38M-15 -46H15M-13 -49H13',enamel,1.9))+tile(4,diamond,45),
  ()=>pair(line('M-35 7Q-44 -9 -48 -28L-40 -21 -43 -35 -33 -28 -33 -42 -19 -33 -27 -23Z',enamel)+
    line('M-39 -8 -42 -19M-33 -18 -37 -28M-26 -26 -29 -35'))+tile(2,star),
  ()=>tile(4,'<circle cx="-6" cy="-42" r="4" fill="var(--look-body)"/>'+line('M-2 -42H13V-39M8 -42V-38','none',2.4),45)+tile(4,leaves),
  ()=>circle(41,1.2)+pair(line('M0 -35Q-4 -46 -22 -44L-18 -35Q-11 -29 0 -35Z',enamel)+
    line('M-5 -36Q-9 -42 -16 -39Q-11 -32 -5 -36Z',metal))+star+tile(2,dot(3,41),90),
  ()=>tile(12,flake)+tile(12,dot(1.2,40),15),
  ()=>tile(5,line('M-4 -37 -9 -44Q-9 -48 -5 -47Q-2 -51 0 -48Q2 -51 5 -47Q9 -48 9 -44L4 -37Z',enamel)+
    line('M-5 -46 -2 -38M0 -47V-38M5 -46 2 -38'))+tile(5,dot(2.6,41),36),
  ()=>circle(43,2)+tile(12,line('M-5 -42Q1 -44 4 -49Q5 -45 2 -42Z',metal))+
    '<circle cy="-41" r="8" fill="var(--look-night)" stroke-width="2"/>'+line('M-6 -39Q-1 -31 6 -39',metal),
];
const frameCache=[];
export function frameArt(id){
  if(!id||!Number.isInteger(id)||!ornaments[id])return '';
  return frameCache[id]??=`<svg class="look-ring" aria-hidden="true" viewBox="-52 -52 104 104" stroke="currentColor" fill="none" stroke-width="1.25" stroke-linejoin="round">
    <circle r="39" stroke="var(--look-night)" stroke-width="5"/>${ornaments[id]()}${circle(37,1.65)}</svg>`;
}
