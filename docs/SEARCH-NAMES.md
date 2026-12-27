# Names the student search treats as the same

For the head coach to read through once. A student who searches for any name in a row also finds the videos and
posts that use another name in that row: "rnc" finds "Rear naked choke". Capitals, accents, hyphens, spaces and a
plural "s" make no difference, so those spellings are not listed.

There are 150 rows. The 34 with something in the last column are the ones we are not sure of: please look at those first.
For the rest, tell us about any name that is wrong, missing, or in the wrong row.

"Also found by" is a wider thing: a search for "leg lock" also finds a heel hook, but a search for "heel hook" does not
find every leg lock.

The plain words "choke", "guard", "sweep", "mount", "escape", "takedown", "throw", and "submission" are found wherever they stand: "mount" also finds "Side mount escape". Every other name counts
only on its own: "triangle" does not find a post about the arm triangle.

This table is made from `src/data/searchNames.ts`. Change the names there, then run
`node --import tsx test/searchNames.table.ts`.

## Chokes

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Choke** | Strangle, Estrangulamento, Shime waza |  |  |
| **Rear naked choke** | RNC, Naked choke, Mata leão, Mataleón, Lion killer, Hadaka jime, Sleeper hold, Sleeper choke | Choke |  |
| **Triangle** | Triangle choke, Triângulo, Sankaku, Sankaku jime | Choke |  |
| **Arm triangle** | Arm triangle choke, Head and arm choke, Head and arm triangle, Head and arm, Kata gatame, Triângulo de braço | Choke | "Head and arm" by itself is taken to mean this choke, not the pin or the throw. |
| **D'Arce** | D'Arce choke, Brabo, Brabo choke, Brabão | Choke | Some keep "Brabo" for the gi choke that uses the lapel, and "D'Arce" for no-gi. |
| **Anaconda** | Anaconda choke | Choke |  |
| **Guillotine** | Guillotine choke, Guilhotina, Front naked choke, Mae hadaka jime | Choke | Is "mae hadaka jime" a name anyone here would use? |
| **High elbow guillotine** | Marcelotine, Marcelo guillotine | Guillotine |  |
| **Ezekiel** | Ezekiel choke, Ezequiel, Sleeve choke, Sode guruma jime | Choke |  |
| **Cross collar choke** | Cross choke, Cross lapel choke, X choke, Estrangulamento cruzado, Juji jime, Nami juji jime, Gyaku juji jime, Kata juji jime | Choke |  |
| **Bow and arrow choke** | Bow and arrow, Arco e flecha | Choke |  |
| **Sliding collar choke** | Sliding lapel choke, Okuri eri jime | Choke |  |
| **Clock choke** | Relógio, Estrangulamento de relógio, Koshi jime | Choke |  |
| **Loop choke** | Gola rodada, Estrangulamento rodado | Choke |  |
| **Baseball bat choke** | Baseball choke | Choke |  |
| **Paper cutter choke** | Paper cutter, Bread cutter choke, Bread cutter | Choke | Do you use "paper cutter" and "bread cutter" for the same choke? |
| **North-south choke** | NS choke | Choke, North-south |  |
| **Peruvian necktie** | Gravata peruviana | Choke |  |
| **Japanese necktie** | Gravata japonesa | Choke |  |
| **Von Flue choke** | Von Flue, Von Preux | Choke |  |
| **Gogoplata** | Kakato jime | Choke | Is "kakato jime" right for the gogoplata? |
| **Kata ha jime** | Single wing choke | Choke |  |
| **Crucifix** | Crucifix choke, Crucifixo, Jigoku jime, Hell strangle | Choke | "Jigoku jime" is the choke from the crucifix; here it also finds the position. |
| **Neck crank** | Cervical, Cervical lock |  |  |

## Arm locks

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Armbar** | Arm lock, Juji gatame, Juji, Ude hishigi juji gatame, Cross arm lock, Chave de braço |  | "Arm lock" is taken to mean the armbar, as in Brazil, not every lock on the arm. |
| **Straight arm lock** | Ude gatame, Ude hishigi ude gatame | Armbar | Is a straight arm lock its own thing for you, or simply an armbar? |
| **Waki gatame** | Ude hishigi waki gatame, Armpit lock, Fujiwara armbar | Armbar |  |
| **Kimura** | Double wristlock, Chicken wing, Reverse keylock, Ude garami, Gyaku ude garami |  | In Judo "ude garami" is the americana as well. |
| **Americana** | Keylock, Paintbrush, Top wristlock, V1 arm lock |  | Is "V1 arm lock" a name anyone here would use? |
| **Omoplata** | Ashi sankaku garami, Sankaku garami |  | Are the two Japanese names right? |
| **Wristlock** | Mão de vaca, Munhequeira, Kote gaeshi |  |  |
| **Bicep slicer** | Bicep crusher, Bicep cutter, Bicep lock, Chave de bíceps |  |  |

## Leg locks

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Leg lock** | Chave de perna |  |  |
| **Straight ankle lock** | Ankle lock, Straight foot lock, Foot lock, Achilles lock, Botinha, Chave de pé, Chave de pé reta, Ashi hishigi | Leg lock |  |
| **Heel hook** | Chave de calcanhar | Leg lock |  |
| **Inside heel hook** | Inverted heel hook | Heel hook |  |
| **Kneebar** | Leg bar, Hiza juji gatame, Chave de joelho, Chave de perna reta | Leg lock |  |
| **Toe hold** | Figure four toe hold, Mata leão no pé, Ashi dori garami | Leg lock | Is "ashi dori garami" the toe hold? |
| **Calf slicer** | Calf crusher, Calf crush, Calf cutter, Chave de panturrilha | Leg lock |  |
| **Single leg X** | Single leg X guard, SLX, Ashi garami, Standard ashi, Straight ashi | Guard | "Ashi garami" can also mean any entanglement of the legs. |
| **Outside ashi** | Outside ashi garami |  |  |
| **Saddle** | Honey hole, Inside sankaku, Inside senkaku, 4/11, Cross ashi, Cross ashi garami |  |  |
| **50/50** | Fifty-fifty, 50/50 guard, Fifty-fifty guard | Guard |  |
| **Knee reap** | Knee reaping, Reaping the knee |  |  |

## Guards

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Guard** | Guarda |  |  |
| **Closed guard** | Full guard, Guarda fechada | Guard |  |
| **Open guard** | Guarda aberta | Guard |  |
| **Half guard** | Meia guarda, Niju garami | Guard | Is "niju garami" right for half guard? |
| **Deep half guard** | Deep half, Meia guarda profunda | Half guard |  |
| **Z guard** | Knee shield, Knee shield half guard | Half guard |  |
| **93 guard** |  | Half guard | Is the 93 guard its own guard for you, or the Z guard under another name? |
| **Half butterfly** | Half butterfly guard, Butterfly half guard, Butterfly half | Half guard, Butterfly guard |  |
| **Butterfly guard** | Butterfly, Guarda borboleta, Guarda de ganchos | Guard |  |
| **X-guard** | Guarda X | Guard |  |
| **K-guard** |  | Guard |  |
| **De la Riva** | De la Riva guard, DLR, DLR guard | Guard |  |
| **Reverse de la Riva** | Reverse de la Riva guard, Reverse DLR, RDLR, De la Riva invertida | De la Riva |  |
| **Spider guard** | Guarda aranha | Guard |  |
| **Lasso guard** | Lasso, Guarda laço | Guard |  |
| **Collar and sleeve guard** | Collar and sleeve, Collar sleeve, Collar sleeve guard, Gola e manga | Guard |  |
| **Shin-to-shin** | Shin-to-shin guard, Shin-on-shin | Guard |  |
| **Seated guard** | Sitting guard, Guarda sentada | Guard |  |
| **Lapel guard** | Guarda lapela, Guarda de lapela | Guard |  |
| **Worm guard** |  | Lapel guard |  |
| **Rubber guard** | Mission control | Guard | "Mission control" is one position in rubber guard, not all of it. |
| **Inverted guard** | Upside-down guard, Guarda invertida | Guard |  |
| **Guard pull** | Pull guard, Pulling guard, Puxada de guarda, Puxar para a guarda, Hikikomi | Guard | Is "hikikomi" right for pulling guard? |
| **Guard retention** | Guard recovery, Recovering guard, Reguard, Retenção de guarda, Reposição de guarda | Guard | Do you teach keeping the guard and getting it back as one thing or two? |

## Sweeps and guard passes

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Sweep** | Raspagem, Raspada |  |  |
| **Scissor sweep** | Raspagem de tesoura, Raspagem tesoura | Sweep |  |
| **Hip bump sweep** | Hip bump, Sit-up sweep, Raspagem de quadril | Sweep |  |
| **Flower sweep** | Pendulum sweep, Raspagem de pêndulo | Sweep | Some teach the flower sweep and the pendulum sweep as two. |
| **Butterfly sweep** | Butterfly hook sweep, Hook sweep, Elevator sweep, Raspagem de gancho | Sweep, Butterfly guard | Does "elevator sweep" mean the butterfly sweep to you? |
| **Lumberjack sweep** | Double ankle sweep, Double ankle grab sweep | Sweep |  |
| **Balloon sweep** | Overhead sweep, Raspagem de balão | Sweep | Is the overhead sweep the same sweep for you? |
| **Berimbolo** | Bolo |  |  |
| **Guard pass** | Guard passing, Passing the guard, Pass the guard, Passagem, Passagem de guarda |  |  |
| **Knee slice** | Knee cut, Knee slide, Knee slice pass, Knee cut pass, Knee slide pass | Guard pass |  |
| **Toreando** | Toreando pass, Torreando, Toureando, Bullfighter pass, Bullfighter, Matador pass | Guard pass |  |
| **Stack pass** | Stacking pass, Double under pass, Double unders, Emborcada, Passagem de bandeja | Guard pass | Some keep "stack" and "double under" apart. And is "passagem de bandeja" the stack pass? |
| **Headquarters** | Headquarters position, HQ, HQ position |  |  |
| **Combat base** | Base de combate |  |  |

## Pins and the back

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Mount** | Full mount, Montada, Tate shiho gatame |  |  |
| **Technical mount** | S-mount, Montada técnica | Mount | Some keep the S-mount and the technical mount apart. |
| **Side control** | Side mount, Cross side, Cem quilos, Cem kilos, 100 kilos, 100 quilos, Yoko shiho gatame |  |  |
| **Scarf hold** | Kesa gatame, Hon kesa gatame, Kuzure kesa gatame, Head and arm pin | Side control |  |
| **Reverse scarf hold** | Reverse kesa gatame, Ushiro kesa gatame | Scarf hold |  |
| **Knee on belly** | Knee on stomach, Knee ride, Knee mount, KOB, Joelho na barriga, Uki gatame |  |  |
| **North-south** | Norte sul, Meia nove, Kami shiho gatame |  | "Meia nove" is crude slang in Brazil. Keep it or drop it? |
| **Back control** | Back mount, Rear mount, Controle das costas |  |  |
| **Back take** | Taking the back, Take the back, Pegada de costas, Pegar as costas |  |  |
| **Seat belt** | Seat belt grip, Seat belt control, Harness |  | Does anyone here say "harness"? |
| **Body triangle** | Figure four body lock |  |  |
| **Turtle** | Tartaruga, All fours, De quatro, Quatro apoios |  | "De quatro" is crude slang in Brazil. Keep it or drop it? |

## Escapes and movement

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Escape** | Escaping, Fuga |  |  |
| **Hip escape** | Shrimp, Shrimping, Fuga de quadril, Ebi | Escape |  |
| **Elbow escape** | Elbow-knee escape, Knee-elbow escape | Escape |  |
| **Bridge and roll** | Bridge, Bridging, Trap and roll, Upa, Ponte | Escape |  |
| **Technical stand-up** | Technical get-up, Stand up in base, Levantada técnica |  |  |
| **Breakfall** | Ukemi |  |  |
| **Forward roll** | Rolamento, Zempo kaiten |  |  |
| **Underhook** | Esgrima |  | "Esgrima" is also used for pummeling. |
| **Overhook** | Whizzer |  |  |
| **Pummeling** | Pummel |  |  |
| **Grip fighting** | Grip fight, Hand fighting, Kumi kata |  |  |
| **Grip break** | Breaking grips, Breaking the grip, Quebra de pegada |  |  |
| **Off-balancing** | Off balance, Kuzushi, Desequilíbrio |  |  |

## Takedowns from wrestling

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Takedown** | Queda |  |  |
| **Double leg** | Double leg takedown, Baiana, Morote gari | Takedown |  |
| **Single leg** | Single leg takedown, Kata ashi dori | Takedown | Is "kata ashi dori" right for the single leg? |
| **High crotch** | High C | Takedown |  |
| **Ankle pick** | Heel pick, Kibisu gaeshi | Takedown |  |
| **Fireman's carry** | Kata guruma, Shoulder wheel | Takedown |  |
| **Two-on-one** | 2-on-1, Russian tie |  |  |
| **Suplex** | Ura nage | Takedown | "Ura nage" is close to a suplex, not always the same throw. |
| **Scissor takedown** | Kani basami, Flying scissors | Takedown |  |
| **Takedown defense** | Takedown defence, Defesa de queda |  |  |
| **Sprawl** | Sprawling | Takedown defense |  |

## Throws from Judo

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Throw** | Nage waza, Projeção | Takedown |  |
| **Hip throw** | Hip toss, Koshi waza | Throw |  |
| **O goshi** | Major hip throw, Full hip throw | Hip throw |  |
| **Uki goshi** | Floating hip throw | Hip throw |  |
| **Harai goshi** | Sweeping hip throw, Sweeping hip | Hip throw |  |
| **Hane goshi** | Spring hip throw | Hip throw |  |
| **Sode tsurikomi goshi** | Sode | Hip throw |  |
| **Koshi guruma** | Hip wheel, Headlock throw, Headlock takedown | Hip throw | Is the headlock throw always koshi guruma for you? |
| **Seoi nage** | Seoi, Shoulder throw, Ippon seoi nage, Ippon seoi, Morote seoi nage, Morote seoi | Throw | Ippon and morote are kept together: a search for one also finds the other. |
| **Drop seoi nage** | Drop seoi, Seoi otoshi | Seoi nage | Is "seoi otoshi" the drop seoi nage for you? |
| **Osoto gari** | Osoto, Major outer reap, Outer reap | Throw |  |
| **Ouchi gari** | Ouchi, Major inner reap, Inside trip | Throw | Inside trip taken as ouchi gari. |
| **Kosoto gari** | Kosoto, Minor outer reap, Outside trip | Throw | Outside trip taken as kosoto gari. |
| **Kosoto gake** | Minor outer hook | Throw |  |
| **Kouchi gari** | Kouchi, Minor inner reap | Throw |  |
| **Uchi mata** | Inner thigh throw | Throw |  |
| **Tai otoshi** | Body drop | Throw |  |
| **Foot sweep** | De ashi barai, De ashi harai, Ashi barai, Ashi harai, Rasteira | Throw |  |
| **Okuri ashi barai** | Okuri ashi harai, Sliding foot sweep | Foot sweep |  |
| **Sasae tsurikomi ashi** | Sasae | Throw |  |
| **Hiza guruma** | Knee wheel | Throw |  |
| **Sacrifice throw** | Sutemi waza | Throw |  |
| **Tomoe nage** | Circle throw, Stomach throw | Sacrifice throw |  |
| **Sumi gaeshi** | Corner reversal | Sacrifice throw |  |
| **Tani otoshi** | Valley drop | Sacrifice throw |  |

## Words around class

| Called | Other names for it | Also found by | Please check |
|---|---|---|---|
| **Gi** | Gis, Kimono, Judogi |  |  |
| **No-gi** | Submission grappling, Sem kimono |  |  |
| **Jiu-jitsu** | Brazilian jiu-jitsu, BJJ, Jujitsu, Jujutsu |  |  |
| **Self-defense** | Self-defence, Defesa pessoal |  |  |
| **Submission** | Finalização |  |  |
| **Sparring** | Randori, Live rolling, Live rounds |  |  |
| **Warm-up** | Aquecimento |  |  |
