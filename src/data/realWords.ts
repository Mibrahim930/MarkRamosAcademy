// Common English words that are a slip or two away from a word on the list of
// names (searchNames.ts): "count" from "mount", "black" from "back". The search
// does not take one of these for a typing mistake on its own (meantBy in
// src/lib/search.ts); it only asks whether the other word was meant. Without
// their plural "s". A name that is added to the list later may be near others:
// then the search is only a little bolder than it should be.
//
// Chosen from SCOWL (sizes 10 to 35), http://wordlist.aspell.net/:
// Copyright 2000-2016 by Kevin Atkinson. Permission to use, copy, modify,
// distribute and sell these word lists, the associated scripts, the output
// created from the scripts, and its documentation for any purpose is hereby
// granted without fee, provided that the above copyright notice appears in all
// copies and that both that copyright notice and this permission notice appear
// in supporting documentation. Kevin Atkinson makes no representations about
// the suitability of this array for any purpose. It is provided "as is" without
// express or implied warranty.
export const REAL_WORDS: ReadonlySet<string> = new Set(
  `
aback abridge abridging achieve across afoot ahead aide alive alley ally amount angle arch army around aside aura
awing babe backstage bade bait bake baked baking balanced bale ball ballooned ballroom banana band bani bank barb
bard bare bargain bark barn barrage barrier barring based baser bash bask basketball bass bassoon baste bath bead
beading beak beaming beaning bear bearing beat beating beet bell bellboy bely bent bereaving best beta biase bidding
bide billion birding bitterly black blanching blanking bleak bleating block blow blue boar boat bode bold bolt bone
bony book boot boss bound bowl brace bracing bragging braiding braking brat bravado braving bravo braying breaching
breaded breading breadth breakfast breasting breathing bred breed breeding breezing brewing bribing bricking bride
bridged bridle bridled bridling briefing brimming bringing brisking broad brooking brow brush buck budging bull
bullfight bulling bullion bully bumpy burp buse butter buttery cage cake caked caking call calm cane caper case cave
cell cellar central chafe chase chatter checked checker chickened chickening chime chin chinked chip choked chore
chose chucked circled circuse clack clank clashed clasped classed clatter clerical click clicked cloak cloaked
clocked clogged close closely closer closest closet closeted clothed clotted clouded clouted clowned cluck clue
cluster clutter coarser coastal code coke cold collage collared collate combated combine commute compact compare
compete compute comrade cone console contort contrite contrive controlled controller cook coop cornea corned
cornered cornet cornier coroner cost count counter courier courser cove crab crack crane cranked cranky crash
crashed crass crasser crave creak creaking cricket crisper crock crop crossed crosser crouch crucified crucifixion
crucify cruiser crusade crusader crushed crust crusted crustier crutch cull culling cult curry curt curter cute
cuter cutlery dais dance dare dash data date dawn dead deadlock deafest dear decease decency deck deed deem deer
defended defender defensive deference defiance deftest defunct detention dime dinner dive dock dole doll dollar
dolling done dote doubled doubly doubted dour dove downy drab drank dread drip droll droop dross drown dude dull
dulling dump duplex ease eight elbowed elector elevate elevated elevation emission encasing escapade escaped
escapism essaying failure fake faked faking fall falling farce farm fate fear feat feel fell felling felt felting
fidgeting fifth fighter figured figuring fill filler filling filming firemen fishing fission fissure fitting five
fixture flaking flaming flaring flatting flawing flee fleeing fleeting flexing flight flighty fling flirting
flitting flock flocking flogging flooder flooding flooring flopping flossing flour flouring flouting flowed flowered
flowery flowing fluke flute fluting flux fluxing flyover foaling foaming fold folding follower font food fool
footing footstep footwork forearm foreman foremen forewarn foreword form fort forte forth forwarded forwarder foul
found fount frank fraying freak freaking freight freighting fright frighting frond frontal fronted fronting frost
frosting frying fuel fulling fully furl gala gale gall galley game gape garb gase gassing gate gave gaze gear gent
gist give glide gliding gloating glower glue goal gold golf gone gosh gown gram graphing grasping gravity grid grim
grin gripe gripping grit gross ground grub guarded guardian guillotined gull gulling gutter hack haddock hale hall
halo halt handy hang hapless hard hardest hare harm harmless harnessed harrow harry harshness harvest hate have haze
headlong heady heal heap heaping hear heard heat heated heed held hello helm help hemlock herd hick hide hill hind
hitting hive hock hoed holed holy home homey hone honed honesty honeyed honk hood hoof hoop hoot hope horn hose
hound hour hove hull hulling hump hurtle inaner indebted indented inertia infected infer inferred infested infidel
ingested inherited injected insaner inserted insider inspire inter interned interred invented inverse inverting
invested invited jack jell jelly jibe jingle jump keel keep kick kill killed kiln kilt king kite kneecap kneed kneel
knew knob label lace lack lacy lake land lane lass late lead leaf leak lean leap leaping lice lick life light
lighting like lime line lived liven liver loin loll lolling lone look loom loon loophole loot loss love lower luck
lull lulling lump lying mace made majored make making male mall mama mane mange mango mangy mania manor mansion mare
marrow marry mass massing mate mayor maze meat media melt might miller million mime miner mingle minored missile
missing missive mock mode mole money moot morose moss mound mounted mouth move mull mulling mump muter mutter name
named nape narrow near neat neckline nick nifty nigh night node none nook norm nose note nova novel null oase olive
omen omission once otter ouch ouster outed outline outlive outshine outsider oven overbear overeat overhand overhear
overheard overheat overheated overload overlook oversea overshoot overtook overwork owing oxen pack packing padding
paddle page pager pain paining pairing paler pall palling palming pamper pane panning panting papa papered pare park
parka parking parring parsing part parting passage passion passive past pasting pate patting pauper pausing pawning
payer pealing pear peat peck peel peeling peep pelt pelting persona personal petition phasing picky pill pilling
pine pink pint pitting pluming plummet plummeting plying pointed pointer poising pole poll polling polo pooling
portion positional positioned positive posting pound pour praising prank pressing pride profound project projector
prop puck pudding puddling puffing pulp pulping pulsing pump pumping punning punting pupping purging purring pursing
pushing puss putter putting puzzling quarrel quill quilt rack rage railing rake raked raking rallying rampage
rampaged rank rankle rapping rasping rate reaching reacting read reading readying real ream reaming rearing rebating
rebound recap recapping reception recover recovered redoing reefing reeking reel reeling referee regaling regard
regular rehearsal rehearse reining rejection relapsing relating relaxing relaying release religion relying remaking
remorse renaming rending renting repaying reserve resound resting reusing revamping revenge revenue revere revered
reverie revering reversed reverted revving rice rider ridge ridging rife rifling right righting rile ring ripe
ripping rise rite rival roaming roar roaring robber robbery robbing rock rocking rode role romping roofing rook
rooking rooming root rooting rote rotting rotund rotunda rouging rounded rounder rousing router routing rubbed
rubier rude ruffian rump rush sack sacking sacrificed saddled sade sage sailing sake salting sand sanding sane
sapling sapping sari sausage scaffold scanted scar scare scarfed scarfing scaring scarring scary scented scoring
scrawl scrawling seal sealed seam seamed sear seared searing seating seaweed sect sedated sedater seeding seeking
seem seeming seep seeping seethed seizing sell sending sent serving setback setting settled settling shack shackling
shading shafted shaking shame sharing sharking sharping shave sheared sheathed sheep sheerer sheering shelf shell
shied shielded shifting shimmer shine shingle shingled shining shiny ship shipping shire shirting shocking shook
shoring shouldered shrieking shrilling shrimped shrinking shucking shudder shun shutting sibling sick sicking sided
siding sidle sidling sieving sift sifting sigh sighing sight sighting signing silo silt silting simplex sine sing
singe singing singled singly sinking sinner sinning sipping sire siring site siting situating size skated skating
skidding skimping skin skirting skit slack slacker slacking slaking slanted slat slated slating slaving slaying
sledding sleeked sleeker sleeking sleep sleepier sleeping sleeted sleeting slender slewing sliced slicing slick
slicked slicker slicking slid slime slimier slimmer slimming slinging slinking slipper slipping slit slither slitter
slitting sliver sloping slotting slower slowing sluice sluiced sluicing slurring smack smacking smarted smarting
smeared smelted smiling smiting smocking snack snacking snaked snaking snaring snarling sneaked sneering sneezing
snicker snide snider sniping snoring soaking soaring sock socking soda soiling sold sole solider solo some soot
sopping sore sorting soul sound sounder sour souring sown spacing spading spangle spanking spanning sparing sparking
sparkling spat spatted spatting spawning spaying speared spearing specking speeding spewing spice spicier spicing
spiking spin spit spiting spitting splice spliced splicing splitting sporting spotting spraining sprang sprawled
spraying spreeing sprig springy sprint sprucing sprung spurning spurring spurting spying stabbing stabling stacked
staffing staging staid staider stained staining stake staking staling stalk stalking stalling stamping stanching
standby standing stank stapling starching staring stark starlight starring started starting starving state stated
stating staving staying steamed steeling steep steeped steeper steeping steering stem stepping stick sticker
sticking stinking stinting stirring stock stocking stoking stomached stop storing straddle straggle straggled
straggler straighten straighter strand strange strangely stranger strangled strap strawing striding striking string
stringy strip striping stripping stroking strongly struggle stuck stupider submersion submissive sucking suit
suiting sulk suppler surfing surging surmount swamping swapping swarm swarming swat swathed swatted swatting
swearing sweat sweater sweating sweeper sweet sweeter swelling swerving swindle swing swiping swooping syringe
tabbing tabling tack tacking tackling taco tagging tail tailing taken taker tale talking tall tame taming tang tank
tanking tanning tape taper taping tapping tarring tarry tasking taste tasting taxi taxiing taxing teaming tear
tearing teasing teat technically technician tell tempo thanking thawing thee them then they thicken thin threw throb
thrown tick ticking tide tied tier tight tile time ting tingle tire toed told toll tolling tomatoe tome tone took
toot tore tornado tote tour town tracing tracking trading tramp tray tread triangular trim trio tripe tripo troll
trolling tucking tweaking udder underfoot undergo underly undertook utter vane vase volley vote waddle wage wake
waked waking wall wand wane ward warn warp wart wary wear weep weeping well welt wheedle wheeled whimper whip
whisker whisper whizze whizzed whole wick wide wind wine wink winner witting wive wombat word wore work worn worth
wound wove wrap wreak wreaking wring year yell yoke your youth zeta zone
`
    .trim()
    .split(/\s+/),
);
