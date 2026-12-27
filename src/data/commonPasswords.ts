// The commonest passwords and the words they are made of, refused when a student
// chooses a password (passwordProblem in src/server/students.ts). Lower case.
// Taken in December 2026 from the published lists of leaked passwords in SecLists
// (github.com/danielmiessler/SecLists, MIT licence): the most used of 2023 and 2024
// and the top of its three long ones. Left out: vulgar words, and what only one
// leaked website had. Below them stand the words that students of this academy
// would think of first.

/** Refused as they stand here: figures, rows of keys, and the two mixed. */
const AS_TYPED = `
  00000000 0000000000 01011980 01012000 01012011 0123456789 0987654321 10203040 1029384756 11111111 111111111
  1111111111 11223344 1122334455 12121212 123123123 1232323q 12341234 12344321 1234512345 1234554321 123456123
  12345678 123456789 1234567890 12345678900 12345678901 1234567891 12345678910 1234567899 123456789a 123456789q
  12345678a 12345679 1234567a 123456a@ 123456aa 123456aa@ 123654789 123698745 147258369 147852369 1a2b3c4d
  1q2w3e4r 21212121 22222222 31415926 33333333 44444444 4815162342 55555555 66666666 741852963 77777777
  789456123 87654321 88888888 963852741 98765432 987654321 9876543210 99999999 999999999 a1234567 a123456789
  a1b2c3d4 aa102030 aa112233 aa123456 aa123456@ aa@123456 babylon5 demo@123 gwerty123 indya123 kumar@123
  ncc1701d ncc1701e q1w2e3r4 qqww1122 senha123 target123 trustno1 user1234 zaq12wsx
`;

/**
 * Refused alone and with nothing but digits and signs around them ("monkey123",
 * "Summer 2026!"), said twice, and with look-alikes for letters ("P@ssword1").
 * So write only the plain word, of 3 letters or more; an ending such as "123"
 * needs no line of its own.
 */
const WORDS = `
  aaaa aaaaaa aaaaaaaa aardvark abc abcd abcdef abcdefg abcdefgh access action adidas admin adminadmin
  administrator airborne airforce airplane alaska albert alex alexander alexandra alexis amanda anderson andrea
  andrew angel angela angelina angels anhyeuem animal anthony apollo apple apples arthur asd asdasd asdasdasd
  asdf asdfasdf asdfgh asdfghjk asdfghjkl ashley atlantis austin azerty azertyuiop baby babydoll babygirl badboy
  badger bailey banana bandit barbara barney batman bear beatles beautiful beaver beer benjamin bigboy bigdaddy
  bigdog bill billy billybob birdie birthday bismillah black blahblah blazer blink blizzard blue bluebird
  bobafett bond bonnie booger boomer boston brandon brandy braves brian brittany bronco broncos bubba bubbles
  buckeyes buddha buddy budlight buffalo bulldog bulldogs business buster butter butterfly cadillac calvin
  camaro cameron campbell canada captain cardinal carlos carmen carolina caroline carter cartman casper cassie
  catherine cavalier celtic chandler changeme charles charlie charlotte cheese cherokee cherry chester chevelle
  chevy cheyenne chicago chicken chocolate chris christian christin christine christopher cocacola coffee
  colorado computer concrete consumer cookie cool cooper copper corvette courtney cowboy creative cricket
  cristina crystal dakota dallas daniel danielle darkness darkside darkstar dave david debbie defender deftones
  denise dennis destiny devildog dexter diablo diamond diamonds diesel digital doctor doggie dolphin dolphins
  donald donkey dragon dreams driver drowssap drummer eagle eclipse edward einstein electric elephant elizabeth
  eminem emmanuel engineer enigma enter explorer facebook falcon family fantasy fender fernando ferrari fire
  fireball firebird fish fishing florida flower fluffy forever frank franklin fred freddy fredfred freedom
  freepass friend friends gabriel gandalf garfield gators gemini genesis genius george geronimo gibson ginger
  girls godzilla goldberg golden goldfish golfer goober google gordon green greenday gregory guinness guitar
  gunner hahaha hamilton hammer hannah happy harley harrison hawaii heather heaven hellfire hello hellokitty
  helpme hercules highland horses hotdog hotrod hotstuff hunter icecream iloveyou india infinity internet
  inuyasha isabella isabelle jack jackie jackson jaguar jake james jasmine jason jasper jennifer jeremy jessica
  jessie jester john johnny johnson jonathan jordan joseph joshua junior justin kathleen kawasaki kevin killer
  kimberly kitten knight kristina lacrosse lasvegas lauren lawrence legend leonardo letmein lifehack linkinpark
  little lizard logitech lol lollipop london lonewolf longhorn louise love lovelove lovely loverboy lucky maddog
  madison maggie magic magnum manchester marathon marcus marina marine mark marlboro marseille marshall martin
  marvin maryjane master matrix matthew maverick maxwell melanie melissa mercedes merlin metallica mexico
  michael michelle michigan mickey midnight mike miller minecraft mitchell money mongoose monica monkey monster
  montana montreal morgan morpheus mother motorola mountain mozart muffin murphy music mustang myspace naruto
  nascar natalie natasha nathan nelson nicholas nicole nikita nirvana nissan oliver online orange pakistan
  pamela panther panthers paradise parker pass passport password passwort patricia patrick paul pavilion peaches
  peanut pearljam peekaboo pepper peter phantom phoenix platinum player please pleasure pokemon police poohbear
  pookie popcorn portugal power precious predator presario prince princess private pumpkin purple pussycat
  qazwsx qazwsxedc qazxsw qqqqqq qwaszx qwe qweasd qweasdzxc qweqwe qwer qwerasdf qwert qwerty qwertyu qwertyui
  qwertyuiop rabbit rachel racing rainbow ranger rebecca red reddog redskins redwings remember renegade richard
  robert rock rocket rockstar rolltide rosebud runescape runner rush sabrina samantha sammy samson samsung
  samuel sandra sarah saturn savannah scarface school scooby scooter scorpio scorpion scotland scott scotty
  sebastian secret security seminole semperfi serenity shadow shamrock shannon sharon shelby shopping shorty
  sierra silver simple simpsons skippy slayer slipknot smokey snickers sniper snoopy snowball sophie spanky
  sparky speedy spencer spider spiderman spitfire spongebob stallion stanley star stargate startrek starwars
  stella stephanie stephen sterling steve steven stingray success sundance sunshine super superman superstar
  surfer svetlana sweetpea swimming swordfish sydney tarheels taylor teresa test tester testing testtest
  thailand theman therock thomas thunder tiffany tiger tigers tigger tinkerbell tomcat topgun toyota travis
  trinity trombone trouble tucker turtle twilight undertaker unknown valentina vampire vanessa veronica victor
  victoria viking vincent viper virginia vladimir vodafone voodoo voyager walker walter warcraft welcome
  westside whatever wildcats william williams willie willow wilson winner winston wizard wolfgang wolfpack
  wordpass wrangler xavier xxxxxx xxxxxxxx yamaha yankee yellow zeppelin zxcvbn zxcvbnm zzzzzz
`;
const THE_YEAR = `
  spring summer autumn fall winter january february march april may june july august september october november
  december monday tuesday wednesday thursday friday saturday sunday
`;
const TEAMS = `
  yankees mets giants jets knicks nets rangers devils islanders redbulls nygiants nyjets nyyankees nymets
  nyrangers cowboys eagles patriots steelers packers raiders lakers bulls celtics phillies sixers flyers redsox
  dodgers cubs chelsea arsenal liverpool barcelona realmadrid juventus messi ronaldo neymar lebron kobe
`;
const SPORT = `
  sport sports football soccer hockey baseball basketball softball tennis golf wrestling wrestler wrestle boxing
  boxer karate judo taekwondo mma ufc fight fighter fighting champion champ warrior ninja samurai training
  trainer gym workout
`;
const JIU_JITSU = `
  bjj jiujitsu jujitsu jiu jitsu brazilianjiujitsu bjjlife bjjlove ilovebjj ilovejiujitsu oss osss gracie
  graciebarra helio rickson royce danaher nogi kimono tatami tatame mat mats openmat rashguard grappling
  grappler rolling roll tap tapout submission submit takedown sweep guard halfguard closedguard mount armbar
  armlock kimura americana omoplata triangle choke rnc mataleao guillotine darce anaconda heelhook sensei
  professor coach student belt stripe whitebelt greybelt yellowbelt orangebelt greenbelt bluebelt purplebelt
  brownbelt blackbelt
`;
const HERE = `
  lodi jersey newjersey newyork nyc brooklyn bronx usa america american brazil brasil
`;

const list = (...texts: string[]) => texts.join(' ').trim().split(/\s+/);

export const COMMON_PASSWORDS: ReadonlySet<string> = new Set(list(AS_TYPED));
export const COMMON_WORDS: ReadonlySet<string> = new Set(list(WORDS, THE_YEAR, TEAMS, SPORT, JIU_JITSU, HERE));

/** What the sport is called: refused beside a name too, as "markramosbjj" is. */
export const OUR_SPORT = ['bjj', 'jiu', 'jitsu', 'jiujitsu', 'jujitsu', 'brazilian', 'oss'];
