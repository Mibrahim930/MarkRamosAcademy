// Other names for the same thing, for the search over the library and the
// announcements: a search for any name in a group also finds the posts that use
// another name of it. Write a name as people say it. Capitals, accents, hyphens,
// apostrophes, spaces and a plural "s" make no difference ("De la Riva" is also
// "delariva"), so those need no line of their own.
//
// `kindOf` names a wider group, or several (by their first name): a search for the
// wider thing finds this one too, not the other way round. A search for "leg lock"
// finds a heel hook.
//
// Where one name sits inside a longer one, the longer one counts: a post about an
// arm triangle is not found by "triangle", nor a single leg X by "single leg",
// unless it speaks of that as well. Only the plain words of the mat are found
// wherever they stand (`anywhere`): "mount" finds "Side mount escape".
//
// `check` marks a group for the head coach: what we are not sure of.
//
// docs/SEARCH-NAMES.md is this list as a table for him to read.
// After a change here run: node --import tsx test/searchNames.table.ts

export interface NameGroup {
  /** The names. The first one is what the group is called. */
  names: readonly [string, ...string[]];
  kindOf?: string | readonly string[];
  anywhere?: true;
  check?: string;
}

export const SEARCH_NAMES: readonly { title: string; groups: readonly NameGroup[] }[] = [
  {
    title: 'Chokes',
    groups: [
      { names: ['Choke', 'Strangle', 'Estrangulamento', 'Shime waza'], anywhere: true },
      { names: ['Rear naked choke', 'RNC', 'Naked choke', 'Mata leão', 'Mataleón', 'Lion killer', 'Hadaka jime', 'Sleeper hold', 'Sleeper choke'], kindOf: 'Choke' },
      { names: ['Triangle', 'Triangle choke', 'Triângulo', 'Sankaku', 'Sankaku jime'], kindOf: 'Choke' },
      { names: ['Arm triangle', 'Arm triangle choke', 'Head and arm choke', 'Head and arm triangle', 'Head and arm', 'Kata gatame', 'Triângulo de braço'], kindOf: 'Choke', check: '"Head and arm" by itself is taken to mean this choke, not the pin or the throw.' },
      { names: ["D'Arce", "D'Arce choke", 'Brabo', 'Brabo choke', 'Brabão'], kindOf: 'Choke', check: 'Some keep "Brabo" for the gi choke that uses the lapel, and "D\'Arce" for no-gi.' },
      { names: ['Anaconda', 'Anaconda choke'], kindOf: 'Choke' },
      { names: ['Guillotine', 'Guillotine choke', 'Guilhotina', 'Front naked choke', 'Mae hadaka jime'], kindOf: 'Choke', check: 'Is "mae hadaka jime" a name anyone here would use?' },
      { names: ['High elbow guillotine', 'Marcelotine', 'Marcelo guillotine'], kindOf: 'Guillotine' },
      { names: ['Ezekiel', 'Ezekiel choke', 'Ezequiel', 'Sleeve choke', 'Sode guruma jime'], kindOf: 'Choke' },
      { names: ['Cross collar choke', 'Cross choke', 'Cross lapel choke', 'X choke', 'Estrangulamento cruzado', 'Juji jime', 'Nami juji jime', 'Gyaku juji jime', 'Kata juji jime'], kindOf: 'Choke' },
      { names: ['Bow and arrow choke', 'Bow and arrow', 'Arco e flecha'], kindOf: 'Choke' },
      { names: ['Sliding collar choke', 'Sliding lapel choke', 'Okuri eri jime'], kindOf: 'Choke' },
      { names: ['Clock choke', 'Relógio', 'Estrangulamento de relógio', 'Koshi jime'], kindOf: 'Choke' },
      { names: ['Loop choke', 'Gola rodada', 'Estrangulamento rodado'], kindOf: 'Choke' },
      { names: ['Baseball bat choke', 'Baseball choke'], kindOf: 'Choke' },
      { names: ['Paper cutter choke', 'Paper cutter', 'Bread cutter choke', 'Bread cutter'], kindOf: 'Choke', check: 'Do you use "paper cutter" and "bread cutter" for the same choke?' },
      { names: ['North-south choke', 'NS choke'], kindOf: ['Choke', 'North-south'] },
      { names: ['Peruvian necktie', 'Gravata peruviana'], kindOf: 'Choke' },
      { names: ['Japanese necktie', 'Gravata japonesa'], kindOf: 'Choke' },
      { names: ['Von Flue choke', 'Von Flue', 'Von Preux'], kindOf: 'Choke' },
      { names: ['Gogoplata', 'Kakato jime'], kindOf: 'Choke', check: 'Is "kakato jime" right for the gogoplata?' },
      { names: ['Kata ha jime', 'Single wing choke'], kindOf: 'Choke' },
      { names: ['Crucifix', 'Crucifix choke', 'Crucifixo', 'Jigoku jime', 'Hell strangle'], kindOf: 'Choke', check: '"Jigoku jime" is the choke from the crucifix; here it also finds the position.' },
      { names: ['Neck crank', 'Cervical', 'Cervical lock'] },
    ],
  },
  {
    title: 'Arm locks',
    groups: [
      { names: ['Armbar', 'Arm lock', 'Juji gatame', 'Juji', 'Ude hishigi juji gatame', 'Cross arm lock', 'Chave de braço'], check: '"Arm lock" is taken to mean the armbar, as in Brazil, not every lock on the arm.' },
      { names: ['Straight arm lock', 'Ude gatame', 'Ude hishigi ude gatame'], kindOf: 'Armbar', check: 'Is a straight arm lock its own thing for you, or simply an armbar?' },
      { names: ['Waki gatame', 'Ude hishigi waki gatame', 'Armpit lock', 'Fujiwara armbar'], kindOf: 'Armbar' },
      { names: ['Kimura', 'Double wristlock', 'Chicken wing', 'Reverse keylock', 'Ude garami', 'Gyaku ude garami'], check: 'In Judo "ude garami" is the americana as well.' },
      { names: ['Americana', 'Keylock', 'Paintbrush', 'Top wristlock', 'V1 arm lock'], check: 'Is "V1 arm lock" a name anyone here would use?' },
      { names: ['Omoplata', 'Ashi sankaku garami', 'Sankaku garami'], check: 'Are the two Japanese names right?' },
      { names: ['Wristlock', 'Mão de vaca', 'Munhequeira', 'Kote gaeshi'] },
      { names: ['Bicep slicer', 'Bicep crusher', 'Bicep cutter', 'Bicep lock', 'Chave de bíceps'] },
    ],
  },
  {
    title: 'Leg locks',
    groups: [
      { names: ['Leg lock', 'Chave de perna'] },
      { names: ['Straight ankle lock', 'Ankle lock', 'Straight foot lock', 'Foot lock', 'Achilles lock', 'Botinha', 'Chave de pé', 'Chave de pé reta', 'Ashi hishigi'], kindOf: 'Leg lock' },
      { names: ['Heel hook', 'Chave de calcanhar'], kindOf: 'Leg lock' },
      { names: ['Inside heel hook', 'Inverted heel hook'], kindOf: 'Heel hook' },
      { names: ['Kneebar', 'Leg bar', 'Hiza juji gatame', 'Chave de joelho', 'Chave de perna reta'], kindOf: 'Leg lock' },
      { names: ['Toe hold', 'Figure four toe hold', 'Mata leão no pé', 'Ashi dori garami'], kindOf: 'Leg lock', check: 'Is "ashi dori garami" the toe hold?' },
      { names: ['Calf slicer', 'Calf crusher', 'Calf crush', 'Calf cutter', 'Chave de panturrilha'], kindOf: 'Leg lock' },
      { names: ['Single leg X', 'Single leg X guard', 'SLX', 'Ashi garami', 'Standard ashi', 'Straight ashi'], kindOf: 'Guard', check: '"Ashi garami" can also mean any entanglement of the legs.' },
      { names: ['Outside ashi', 'Outside ashi garami'] },
      { names: ['Saddle', 'Honey hole', 'Inside sankaku', 'Inside senkaku', '4/11', 'Cross ashi', 'Cross ashi garami'] },
      { names: ['50/50', 'Fifty-fifty', '50/50 guard', 'Fifty-fifty guard'], kindOf: 'Guard' },
      { names: ['Knee reap', 'Knee reaping', 'Reaping the knee'] },
    ],
  },
  {
    title: 'Guards',
    groups: [
      { names: ['Guard', 'Guarda'], anywhere: true },
      { names: ['Closed guard', 'Full guard', 'Guarda fechada'], kindOf: 'Guard' },
      { names: ['Open guard', 'Guarda aberta'], kindOf: 'Guard' },
      { names: ['Half guard', 'Meia guarda', 'Niju garami'], kindOf: 'Guard', check: 'Is "niju garami" right for half guard?' },
      { names: ['Deep half guard', 'Deep half', 'Meia guarda profunda'], kindOf: 'Half guard' },
      { names: ['Z guard', 'Knee shield', 'Knee shield half guard'], kindOf: 'Half guard' },
      { names: ['93 guard'], kindOf: 'Half guard', check: 'Is the 93 guard its own guard for you, or the Z guard under another name?' },
      { names: ['Half butterfly', 'Half butterfly guard', 'Butterfly half guard', 'Butterfly half'], kindOf: ['Half guard', 'Butterfly guard'] },
      { names: ['Butterfly guard', 'Butterfly', 'Guarda borboleta', 'Guarda de ganchos'], kindOf: 'Guard' },
      { names: ['X-guard', 'Guarda X'], kindOf: 'Guard' },
      { names: ['K-guard'], kindOf: 'Guard' },
      { names: ['De la Riva', 'De la Riva guard', 'DLR', 'DLR guard'], kindOf: 'Guard' },
      { names: ['Reverse de la Riva', 'Reverse de la Riva guard', 'Reverse DLR', 'RDLR', 'De la Riva invertida'], kindOf: 'De la Riva' },
      { names: ['Spider guard', 'Guarda aranha'], kindOf: 'Guard' },
      { names: ['Lasso guard', 'Lasso', 'Guarda laço'], kindOf: 'Guard' },
      { names: ['Collar and sleeve guard', 'Collar and sleeve', 'Collar sleeve', 'Collar sleeve guard', 'Gola e manga'], kindOf: 'Guard' },
      { names: ['Shin-to-shin', 'Shin-to-shin guard', 'Shin-on-shin'], kindOf: 'Guard' },
      { names: ['Seated guard', 'Sitting guard', 'Guarda sentada'], kindOf: 'Guard' },
      { names: ['Lapel guard', 'Guarda lapela', 'Guarda de lapela'], kindOf: 'Guard' },
      { names: ['Worm guard'], kindOf: 'Lapel guard' },
      { names: ['Rubber guard', 'Mission control'], kindOf: 'Guard', check: '"Mission control" is one position in rubber guard, not all of it.' },
      { names: ['Inverted guard', 'Upside-down guard', 'Guarda invertida'], kindOf: 'Guard' },
      { names: ['Guard pull', 'Pull guard', 'Pulling guard', 'Puxada de guarda', 'Puxar para a guarda', 'Hikikomi'], kindOf: 'Guard', check: 'Is "hikikomi" right for pulling guard?' },
      { names: ['Guard retention', 'Guard recovery', 'Recovering guard', 'Reguard', 'Retenção de guarda', 'Reposição de guarda'], kindOf: 'Guard', check: 'Do you teach keeping the guard and getting it back as one thing or two?' },
    ],
  },
  {
    title: 'Sweeps and guard passes',
    groups: [
      { names: ['Sweep', 'Raspagem', 'Raspada'], anywhere: true },
      { names: ['Scissor sweep', 'Raspagem de tesoura', 'Raspagem tesoura'], kindOf: 'Sweep' },
      { names: ['Hip bump sweep', 'Hip bump', 'Sit-up sweep', 'Raspagem de quadril'], kindOf: 'Sweep' },
      { names: ['Flower sweep', 'Pendulum sweep', 'Raspagem de pêndulo'], kindOf: 'Sweep', check: 'Some teach the flower sweep and the pendulum sweep as two.' },
      { names: ['Butterfly sweep', 'Butterfly hook sweep', 'Hook sweep', 'Elevator sweep', 'Raspagem de gancho'], kindOf: ['Sweep', 'Butterfly guard'], check: 'Does "elevator sweep" mean the butterfly sweep to you?' },
      { names: ['Lumberjack sweep', 'Double ankle sweep', 'Double ankle grab sweep'], kindOf: 'Sweep' },
      { names: ['Balloon sweep', 'Overhead sweep', 'Raspagem de balão'], kindOf: 'Sweep', check: 'Is the overhead sweep the same sweep for you?' },
      { names: ['Berimbolo', 'Bolo'] },
      { names: ['Guard pass', 'Guard passing', 'Passing the guard', 'Pass the guard', 'Passagem', 'Passagem de guarda'] },
      { names: ['Knee slice', 'Knee cut', 'Knee slide', 'Knee slice pass', 'Knee cut pass', 'Knee slide pass'], kindOf: 'Guard pass' },
      { names: ['Toreando', 'Toreando pass', 'Torreando', 'Toureando', 'Bullfighter pass', 'Bullfighter', 'Matador pass'], kindOf: 'Guard pass' },
      { names: ['Stack pass', 'Stacking pass', 'Double under pass', 'Double unders', 'Emborcada', 'Passagem de bandeja'], kindOf: 'Guard pass', check: 'Some keep "stack" and "double under" apart. And is "passagem de bandeja" the stack pass?' },
      { names: ['Headquarters', 'Headquarters position', 'HQ', 'HQ position'] },
      { names: ['Combat base', 'Base de combate'] },
    ],
  },
  {
    title: 'Pins and the back',
    groups: [
      { names: ['Mount', 'Full mount', 'Montada', 'Tate shiho gatame'], anywhere: true },
      { names: ['Technical mount', 'S-mount', 'Montada técnica'], kindOf: 'Mount', check: 'Some keep the S-mount and the technical mount apart.' },
      { names: ['Side control', 'Side mount', 'Cross side', 'Cem quilos', 'Cem kilos', '100 kilos', '100 quilos', 'Yoko shiho gatame'] },
      { names: ['Scarf hold', 'Kesa gatame', 'Hon kesa gatame', 'Kuzure kesa gatame', 'Head and arm pin'], kindOf: 'Side control' },
      { names: ['Reverse scarf hold', 'Reverse kesa gatame', 'Ushiro kesa gatame'], kindOf: 'Scarf hold' },
      { names: ['Knee on belly', 'Knee on stomach', 'Knee ride', 'Knee mount', 'KOB', 'Joelho na barriga', 'Uki gatame'] },
      { names: ['North-south', 'Norte sul', 'Meia nove', 'Kami shiho gatame'], check: '"Meia nove" is crude slang in Brazil. Keep it or drop it?' },
      { names: ['Back control', 'Back mount', 'Rear mount', 'Controle das costas'] },
      { names: ['Back take', 'Taking the back', 'Take the back', 'Pegada de costas', 'Pegar as costas'] },
      { names: ['Seat belt', 'Seat belt grip', 'Seat belt control', 'Harness'], check: 'Does anyone here say "harness"?' },
      { names: ['Body triangle', 'Figure four body lock'] },
      { names: ['Turtle', 'Tartaruga', 'All fours', 'De quatro', 'Quatro apoios'], check: '"De quatro" is crude slang in Brazil. Keep it or drop it?' },
    ],
  },
  {
    title: 'Escapes and movement',
    groups: [
      { names: ['Escape', 'Escaping', 'Fuga'], anywhere: true },
      { names: ['Hip escape', 'Shrimp', 'Shrimping', 'Fuga de quadril', 'Ebi'], kindOf: 'Escape' },
      { names: ['Elbow escape', 'Elbow-knee escape', 'Knee-elbow escape'], kindOf: 'Escape' },
      { names: ['Bridge and roll', 'Bridge', 'Bridging', 'Trap and roll', 'Upa', 'Ponte'], kindOf: 'Escape' },
      { names: ['Technical stand-up', 'Technical get-up', 'Stand up in base', 'Levantada técnica'] },
      { names: ['Breakfall', 'Ukemi'] },
      { names: ['Forward roll', 'Rolamento', 'Zempo kaiten'] },
      { names: ['Underhook', 'Esgrima'], check: '"Esgrima" is also used for pummeling.' },
      { names: ['Overhook', 'Whizzer'] },
      { names: ['Pummeling', 'Pummel'] },
      { names: ['Grip fighting', 'Grip fight', 'Hand fighting', 'Kumi kata'] },
      { names: ['Grip break', 'Breaking grips', 'Breaking the grip', 'Quebra de pegada'] },
      { names: ['Off-balancing', 'Off balance', 'Kuzushi', 'Desequilíbrio'] },
    ],
  },
  {
    title: 'Takedowns from wrestling',
    groups: [
      { names: ['Takedown', 'Queda'], anywhere: true },
      { names: ['Double leg', 'Double leg takedown', 'Baiana', 'Morote gari'], kindOf: 'Takedown' },
      { names: ['Single leg', 'Single leg takedown', 'Kata ashi dori'], kindOf: 'Takedown', check: 'Is "kata ashi dori" right for the single leg?' },
      { names: ['High crotch', 'High C'], kindOf: 'Takedown' },
      { names: ['Ankle pick', 'Heel pick', 'Kibisu gaeshi'], kindOf: 'Takedown' },
      { names: ["Fireman's carry", 'Kata guruma', 'Shoulder wheel'], kindOf: 'Takedown' },
      { names: ['Two-on-one', '2-on-1', 'Russian tie'] },
      { names: ['Suplex', 'Ura nage'], kindOf: 'Takedown', check: '"Ura nage" is close to a suplex, not always the same throw.' },
      { names: ['Scissor takedown', 'Kani basami', 'Flying scissors'], kindOf: 'Takedown' },
      { names: ['Takedown defense', 'Takedown defence', 'Defesa de queda'] },
      { names: ['Sprawl', 'Sprawling'], kindOf: 'Takedown defense' },
    ],
  },
  {
    title: 'Throws from Judo',
    groups: [
      { names: ['Throw', 'Nage waza', 'Projeção'], kindOf: 'Takedown', anywhere: true },
      { names: ['Hip throw', 'Hip toss', 'Koshi waza'], kindOf: 'Throw' },
      { names: ['O goshi', 'Major hip throw', 'Full hip throw'], kindOf: 'Hip throw' },
      { names: ['Uki goshi', 'Floating hip throw'], kindOf: 'Hip throw' },
      { names: ['Harai goshi', 'Sweeping hip throw', 'Sweeping hip'], kindOf: 'Hip throw' },
      { names: ['Hane goshi', 'Spring hip throw'], kindOf: 'Hip throw' },
      { names: ['Sode tsurikomi goshi', 'Sode'], kindOf: 'Hip throw' },
      { names: ['Koshi guruma', 'Hip wheel', 'Headlock throw', 'Headlock takedown'], kindOf: 'Hip throw', check: 'Is the headlock throw always koshi guruma for you?' },
      { names: ['Seoi nage', 'Seoi', 'Shoulder throw', 'Ippon seoi nage', 'Ippon seoi', 'Morote seoi nage', 'Morote seoi'], kindOf: 'Throw', check: 'Ippon and morote are kept together: a search for one also finds the other.' },
      { names: ['Drop seoi nage', 'Drop seoi', 'Seoi otoshi'], kindOf: 'Seoi nage', check: 'Is "seoi otoshi" the drop seoi nage for you?' },
      { names: ['Osoto gari', 'Osoto', 'Major outer reap', 'Outer reap'], kindOf: 'Throw' },
      { names: ['Ouchi gari', 'Ouchi', 'Major inner reap', 'Inside trip'], kindOf: 'Throw', check: 'Inside trip taken as ouchi gari.' },
      { names: ['Kosoto gari', 'Kosoto', 'Minor outer reap', 'Outside trip'], kindOf: 'Throw', check: 'Outside trip taken as kosoto gari.' },
      { names: ['Kosoto gake', 'Minor outer hook'], kindOf: 'Throw' },
      { names: ['Kouchi gari', 'Kouchi', 'Minor inner reap'], kindOf: 'Throw' },
      { names: ['Uchi mata', 'Inner thigh throw'], kindOf: 'Throw' },
      { names: ['Tai otoshi', 'Body drop'], kindOf: 'Throw' },
      { names: ['Foot sweep', 'De ashi barai', 'De ashi harai', 'Ashi barai', 'Ashi harai', 'Rasteira'], kindOf: 'Throw' },
      { names: ['Okuri ashi barai', 'Okuri ashi harai', 'Sliding foot sweep'], kindOf: 'Foot sweep' },
      { names: ['Sasae tsurikomi ashi', 'Sasae'], kindOf: 'Throw' },
      { names: ['Hiza guruma', 'Knee wheel'], kindOf: 'Throw' },
      { names: ['Sacrifice throw', 'Sutemi waza'], kindOf: 'Throw' },
      { names: ['Tomoe nage', 'Circle throw', 'Stomach throw'], kindOf: 'Sacrifice throw' },
      { names: ['Sumi gaeshi', 'Corner reversal'], kindOf: 'Sacrifice throw' },
      { names: ['Tani otoshi', 'Valley drop'], kindOf: 'Sacrifice throw' },
    ],
  },
  {
    title: 'Words around class',
    groups: [
      { names: ['Gi', 'Gis', 'Kimono', 'Judogi'] },
      { names: ['No-gi', 'Submission grappling', 'Sem kimono'] },
      { names: ['Jiu-jitsu', 'Brazilian jiu-jitsu', 'BJJ', 'Jujitsu', 'Jujutsu'] },
      { names: ['Self-defense', 'Self-defence', 'Defesa pessoal'] },
      { names: ['Submission', 'Finalização'], anywhere: true },
      { names: ['Sparring', 'Randori', 'Live rolling', 'Live rounds'] },
      { names: ['Warm-up', 'Aquecimento'] },
    ],
  },
];
