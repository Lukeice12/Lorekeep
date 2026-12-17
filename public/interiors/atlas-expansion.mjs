import { dungeon, tier } from './dungeon-plans.mjs';
import { atlasVenues } from './atlas-venues.mjs';
import { atlasVoyages, atlasWilds } from './atlas-voyages.mjs';
import { atlasVillages } from './atlas-cities.mjs';
export { atlasTowns } from './atlas-cities.mjs';

// Each pair of numbered cells is a stair at matching coordinates. These
// recipes stay cold until a DM opens a map or its preview comes into view.
const depths=[
  ['city-below','Eight Cities Below','Arcane','megadungeon megadungeons underground buried cities ancient city layered civilisation',
    'Eight cities occupy the same foundation. Follow a lost surveyor from the market to the engine that keeps lowering the streets.',
    [[1,'R',3,'Cress Rill','Court surveyor','Her measuring chain grows longer as the streets sink.'],
      [4,'O',8,'Fael Copper','Astronomer','He remembers a sky with two suns.'],
      [8,'H',15,'The Last Provost','Provost','She has guarded the foundation stone for seven lifetimes.']],
    [
      ['The lost market','s+c+1/K.R.Y/D+W+L/B.G.T/..E..','royal',
        'The last market opens at sundown. Find a descent permit before the auctioneer puts the stairs up for sale.',
        {R:'The surveyor fields a crowd of merchants demanding a refund on vanished shops.',W:'A voice below counts down from eight. Interrupt it and the market skips a minute.',T:'A permit is sealed inside the brass weight used to test the scales.'}],
      ['The cistern streets','b+W+1/f.J.s/R+Y+G/K.v.L/2+X+T','salt',
        'The cistern pumps move doors between streets. Shut the flow to recover the surveyor’s route.',
        {W:'Dropping a blue tile into the well summons the abandoned ferry.',f:'The wheel stops for one hour if wedged with a market weight.',X:'A bronze marker points down, where the old maps point north.'}],
      ['Ink and ashes','Y+r+3/B.L.M/F+I+T/k.R.c/2+S+H','rust',
        'Half the archives are on fire and the other half have already burned. Save the original town charter.',
        {L:'The city charter lists the streets as collateral for an unpaid debt.',F:'Cold coals spell a name if watered with brine from the cistern.',S:'A silver seal protects one scrap of paper from the heat.'}],
      ['Clock above the clouds','a+O+3/L.t.P/l+V+I/m.G.R/4+X+S','frost',
        'The observatory looks upward through the ruins. Set its second sun before descending.',
        {O:'The astronomer lends his red lens in exchange for a promise to restore the sky.',t:'A thirteen-hour dial controls the two suns. The second stops at seven.',m:'The mirror shows tomorrow’s stairs, including the missing final step.'}],
      ['The sealed borough','C+Y+5/B.H.D/K+R+S/N.W.M/4+L+U','dark',
        'The district is sealed by an ancient quarantine. A census keeper will open it for an accurate head count.',
        {C:'The prisoners are stone names carved backwards beneath the bunks.',R:'The final page counts the party twice, once among the living and once among the missing.',H:'A magistrate’s voice asks who will witness the correction.'}],
      ['Gardens of the taxmen','G+g+5/W.v.r/p+I+Y/l.A.L/6+X+T','root',
        'The gardeners collect memories as tax. Trade a false recollection to open the freight lift.',
        {g:'A glass flower holds the face of the first surveyor.',v:'The vines repeat the last falsehood said in their hearing.',A:'A brass bowl records the price of every crossing.'}],
      ['Streets of the kiln','k+F+7/t.V.w/D+R+K/Y.P.s/6+X+T','basalt',
        'The old furnaces are still firing bricks for a city yet to be built. Follow the coldest row of moulds.',
        {F:'Every brick contains a fragment of a name from the census.',t:'A jammed brass arm holds the next district above the pit.',P:'Look down to see the streets of the eighth city rising to meet you.'}],
      ['The foundation stone','T+H+7/Q.S.A/M+I+N/U.O.R/..X..','abyss',
        'The provost offers the party a choice. Cancel the debt and let the cities rise, or leave one city below to preserve the rest.',
        {H:'The provost listens only while the silver seal is in view.',I:'Each cancelled name in the circle frees its household from the buried city.',X:'The gate opens onto the surviving district once the foundation stops moving.'}],
    ]],
  ['quiet-avenues','The City After Dawn','Caverns','abandoned cities abandoned city ruined city ghost town forgotten streets',
    'The inhabitants walked out before breakfast. Their shadows stayed behind to finish the day.',
    [[1,'R',5,'Ila Lark','Street sweeper','The last person to see the sun rise here.']],
    [
      ['Market of shadows','s+R+1/D.K.W/B+Y+L/G.h.c/..E..','moss',
        'Follow the shadows through the empty morning market. The street sweeper knows which one is still alive.',
        {R:'One householder kept signing the census through the night.',D:'Steam rises from a meal cooked a century ago.',W:'A reflection waves upward when no one stands above the well.'}],
      ['The empty watch','C+B+1/Y.H.R/P+I+T/M.L.N/2+X+S','dark',
        'The watch captain ordered an evacuation. Find out why nobody was permitted to carry a lamp.',
        {C:'A solitary charcoal drawing shows shadows departing ahead of their owners.',H:'The captain’s order has been pinned to the underside of the chair.',I:'Each flame passing through this circle leaves a second shadow.'}],
      ['The unmoving gate','Z+Q+M/U.S.N/L+O+T/A.X.R/2+H+p','abyss',
        'The city gate opens onto the last dawn. Let the shadows pass through before the sun comes up.',
        {Q:'The organ plays a marching rhythm whenever someone faces the gate.',X:'A keyhole lies in the shadow of the gate, not in its frame.',H:'The captain’s final shadow carries a key made from morning mist.'}],
    ]],
  ['buried-calendar','The Buried Calendar','Waterworks','ancient machines machine clockwork mechanical engine mechanisms ruins',
    'A colossal brass calendar has skipped a season. Descend through the waterworks to return the missing month.',
    [[2,'V',8,'Hess Wind','Instrument maker','She has kept a bowl of last winter’s snow under a glass dome.']],
    [
      ['Rain intake','b+J+1/f.W.Y/k+t+s/P.F.R/..E..','salt',
        'The intake floods on days the calendar has forgotten. A floating tool chest holds an engineer’s tally.',
        {f:'The red wheel stops the water for twelve breaths.',J:'The date is written in mineral deposits around the inner rim.',F:'One gear is made from ice that never melts.'}],
      ['Pendulum halls','O+t+1/w.V.L/l+I+P/m.F.c/2+X+T','rust',
        'Each pendulum counts a different season. Match the slowest swing to the frozen gear.',
        {O:'The brass planets are engraved with harvest dates.',V:'The instrument maker can tune the gear if someone keeps the pendulum still.',P:'The shaft carries every miscounted second into the next level.'}],
      ['The thirteenth month','G+g+i/t.O.m/W+I+S/F.X.A/2+H+T','polar',
        'Return the missing month to the wheel. The first spring thaw will fill the lower vaults.',
        {g:'The orchard has grown an entire season in a single afternoon.',t:'A hand-sized gap in the rim matches the ice gear.',X:'The gate opens during the first twelve breaths of spring.'}],
    ]],
  ['heart-of-moss','Heart of Moss','Caverns','living caverns living caves sentient fungal mushroom crystal grotto',
    'A cavern breathes once an hour. Its deep roots have wrapped around a missing village bell.',
    [[1,'G',6,'Bryn Moss','Spore tender','He marks the cavern’s slow breaths with chalk.']],
    [
      ['The breathing mouth','v+G+1/g.W.p/N+I+Y/l.P.s/..E..','root',
        'The mouth opens on each breath. Listen for the bell beneath the sound of falling stones.',
        {G:'A chalk mark moves a handspan every time the cavern exhales.',W:'The well admits a steady current of warm air from below.',P:'A knotted root descends farther than a thrown stone can fall.'}],
      ['The silver lungs','g+W+1/v.J.G/f+I+L/S.m.A/2+X+Q','marsh',
        'The galleries fill with mist in alternating waves. The missing bell answers sounds from the south.',
        {J:'Mist condenses on any metal that has heard a village bell.',m:'The mirror stays clear when the western gallery is safe.',Q:'Singing one steady note draws the roots away from the southern door.'}],
      ['The chamber that listens','p+Q+S/W.A.v/g+I+N/l.X.G/2+O+T','moss',
        'The bell has become the cavern’s heartbeat. Offer a replacement rhythm before cutting it free.',
        {A:'The altar beats in time with a pulse beneath the floor.',I:'A rhythm traced in silver can continue without a player.',O:'The turning model can ring once an hour if its counterweight is moved.'}],
    ]],
];
function expedition([key,name,theme,tags,description,cast,levels],i) {
  const widths=[17+i,16,20+i,17,18], heights=[16,18+i,17,16,17+i];
  return {key,name,theme,tags:tags+' '+levels.map(l=>l[0]).join(' '),category:'Dungeons',description,
    w:widths.reduce((a,b)=>a+b,4),h:heights.reduce((a,b)=>a+b,4),floors:levels.length,
    build(api) {
      dungeon(key,name,theme,widths,heights,description,tags,cast,...levels.map(row=>tier(...row))).build(api);
    }};
}
export const atlasMaps=[...atlasVenues,...atlasVillages,...atlasWilds,...atlasVoyages,...depths.map(expedition)];
