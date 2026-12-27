// The commonest passwords, refused when a student chooses one (passwordProblem in
// src/server/students.ts). Lower case, and only what the 8-character rule lets
// through. Taken in December 2026 from the published lists of leaked passwords in
// SecLists (github.com/danielmiessler/SecLists, MIT licence): the most used of
// 2023 and 2024 and the top of its three long ones. Left out: vulgar words, and
// what only one leaked website had.
//
// A word is refused with digits and signs around it too, so "football1" and
// "Football 2027!" need no line of their own.
const WITH_DIGITS = `
  00000000 0000000000 01011980 01012000 01012011 0123456789 0987654321 10203040 1029384756 11111111 111111111
  1111111111 11223344 1122334455 12121212 123123123 1232323q 12341234 12344321 1234512345 1234554321 123456123
  12345678 123456789 1234567890 12345678900 12345678901 1234567891 12345678910 1234567899 123456789a 123456789q
  12345678a 12345679 1234567a 123456a@ 123456aa 123456aa@ 123456abc 12345qwert 12345qwerty 1234abcd 1234qwer
  123654789 123698745 123qwe123 123qweasd 12qwaszx 147258369 147852369 1a2b3c4d 1q2w3e4r 1q2w3e4r5t 1q2w3e4r5t6y
  1qaz2wsx 1qazxsw2 21212121 22222222 31415926 4815162342 55555555 741852963 77777777 789456123 87654321 88888888
  963852741 98765432 987654321 9876543210 99999999 999999999 a1234567 a123456789 a1b2c3d4 aa102030 aa112233
  aa123456 aa123456@ aa@123456 abc12345 abc123456 abc@1234 abcd1234 abcd@123 abcd@1234 admin123 admin1234
  admin12345 admin123456 admin@123 anthony1 arsenal1 asd123456 asdasd123 asdf1234 azerty123 babylon5 blink182
  charlie1 chelsea1 demo@123 gwerty123 hello123 india123 india@123 indya123 jessica1 jordan23 kumar@123 letmein1
  letmein2 matthew1 michael1 mustang1 myspace1 ncc1701d ncc1701e p@$$w0rd p@55w0rd p@ssw0rd pa55word pass@123
  pass@1234 passw0rd pokemon1 q1w2e3r4 q1w2e3r4t5 q1w2e3r4t5y6 qazwsx123 qqww1122 qwer1234 qwert123 qwerty1!
  qwerty12 qwerty123 qwerty123! qwerty1234 qwerty12345 qwerty123456 qwerty123? qwerty1? rush2112 senha123 super123
  target123 test@123 trustno1 user1234 welcome1 welcome@123 william1 yankees1 zaq12wsx
`;

const WORDS = `
  aaaaaaaa aardvark abcdefgh adminadmin administrator airborne airforce airplane alexander alexandra american
  anderson angelina anhyeuem asdasdasd asdfasdf asdfghjk asdfghjkl atlantis azertyuiop babydoll babygirl barcelona
  baseball basketball beautiful benjamin bigdaddy billybob birthday bismillah blahblah blizzard bluebird bobafett
  brittany brooklyn buckeyes budlight bulldogs business butterfly cadillac campbell cardinal carolina caroline
  catherine cavalier champion chandler changeme charlotte cherokee chevelle cheyenne chocolate christian christin
  christine christopher cocacola colorado computer concrete consumer corvette courtney creative cristina danielle
  darkness darkside darkstar december defender deftones devildog diamonds dolphins drowssap einstein electric
  elephant elizabeth emmanuel engineer explorer facebook fernando fireball firebird football franklin fredfred
  freepass garfield geronimo godzilla goldberg goldfish greenday guinness hamilton harrison hellfire hellokitty
  hercules highland hotstuff icecream iloveyou infinity internet inuyasha isabella isabelle jennifer jonathan
  juventus kathleen kawasaki kimberly kristina lacrosse lasvegas lawrence leonardo lifehack linkinpark liverpool
  logitech lollipop lonewolf longhorn lovelove loverboy manchester marathon marlboro marseille marshall maryjane
  maverick mercedes metallica michelle michigan midnight minecraft mitchell mongoose montreal morpheus motorola
  mountain nicholas november pakistan panthers paradise passport password passwort patricia patriots pavilion
  pearljam peekaboo platinum pleasure poohbear portugal precious predator presario princess pussycat qazwsxedc
  qweasdzxc qwerasdf qwertyui qwertyuiop redskins redwings remember renegade rockstar rolltide runescape samantha
  savannah scarface scorpion scotland sebastian security seminole semperfi september serenity shamrock shopping
  simpsons slipknot snickers snowball softball spiderman spitfire spongebob stallion stargate startrek starwars
  steelers stephanie sterling stingray sundance sunshine superman superstar svetlana sweetpea swimming swordfish
  tarheels testtest thailand tinkerbell trombone twilight undertaker valentina veronica victoria virginia vladimir
  vodafone warcraft westside whatever wildcats williams wolfgang wolfpack wordpass wrangler xxxxxxxx zeppelin
`;

/** Not on those lists, but what students of this academy would think of first. */
const HERE = 'jiujitsu brazilianjiujitsu grappling whitebelt bluebelt purplebelt brownbelt blackbelt';

export const COMMON_PASSWORDS: ReadonlySet<string> = new Set(`${WITH_DIGITS} ${WORDS} ${HERE}`.trim().split(/\s+/));
