// Student accounts (src/server/students.ts): passwords, session cookies and
// set-up links. Nothing here touches the database.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import type { AstroCookies } from 'astro';
import {
  BusyError,
  deadLinkLeadsTo,
  hashPassword,
  isSetupToken,
  limitConcurrency,
  limitPerSource,
  looksSignedIn,
  parseSession,
  parseStudentLines,
  PASSWORD_MIN,
  passwordProblem,
  replaceQuestion,
  sessionMatches,
  sessionNeedsRenewal,
  sessionValue,
  setupLinkState,
  setupMessage,
  signInOutcome,
  startStudentSession,
  type Student,
  STUDENT_COOKIE,
  StudentInput,
  studentReturnPath,
  studentState,
  studentStatus,
  tokenHash,
  verifyPassword,
} from '../src/server/students';
import { COMMON_PASSWORDS, COMMON_WORDS } from '../src/data/commonPasswords';
import { posterFromDataUrl, PostInput, VideoInput } from '../src/server/studentPosts';

const ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  process.env.SESSION_SECRET = 'test-secret-for-signing';
});
afterEach(() => {
  delete process.env.SESSION_SECRET;
});

describe('student passwords', () => {
  test('a password verifies against its own hash and no other', async () => {
    const hash = await hashPassword('armbar from guard');
    assert.match(hash, /^scrypt\$32768\$8\$1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
    assert.ok(await verifyPassword('armbar from guard', hash));
    assert.equal(await verifyPassword('armbar from Guard', hash), false);
    assert.notEqual(await hashPassword('armbar from guard'), hash, 'a fresh salt every time');
  });

  test('no stored password, or a damaged one, never verifies', async () => {
    assert.equal(await verifyPassword('anything', null), false);
    assert.equal(await verifyPassword('anything', ''), false);
    assert.equal(await verifyPassword('anything', 'scrypt$999999999$8$1$AAAA$AAAA'), false);
  });

  const ana = { name: 'Ana Silva', email: 'ana.silva@example.com' };
  const problem = (password: string, who = ana) => passwordProblem(password, password, who);

  test('the rules for a new password', () => {
    assert.equal(problem('longenough'), null);
    assert.match(problem('short') ?? '', /at least 8/);
    assert.match(passwordProblem('longenough', 'different1', ana) ?? '', /not the same/);
    assert.match(problem('xy'.repeat(101)) ?? '', /200 characters/);
    assert.match(problem('dragon1') ?? '', /at least 8/, 'the length comes first');
  });

  const COMMON = /many people use it/;
  const NAMES = /your name, your email, or the name of the academy or a coach/;
  const refused = (passwords: string[], why: RegExp, who = ana) => {
    for (const password of passwords) assert.match(problem(password, who) ?? '', why, password);
  };

  test('the commonest passwords are refused, however they are dressed up', () => {
    refused(['password', 'PASSWORD', 'Password1', 'password 2027!', '12345678', '123456 789', 'qwerty123', '1q2w3e4r', 'iloveyou', ' football '], COMMON);
  });

  test('so is a common word of any length with only digits and signs around it', () => {
    refused(['monkey123', 'batman123', 'abc12345', '!!dragon!!', '2027monkey', 'summer26!', 'Summer2026', 'december25', 'yankees27', 'giants2024', 'NYGiants1', 'hockey99'], COMMON);
  });

  test('and what a student of this academy thinks of first', () => {
    refused(['bjj12345', 'oss12345', 'armbar123', 'gracie123', 'Jiu-Jitsu', 'jiu jitsu 2027', 'Black Belt 2030', 'jiujitsubjj', 'newjersey1', 'lodi2026'], COMMON);
  });

  test('a word said twice, and look-alikes for its letters', () => {
    refused(['passwordpassword', 'monkeymonkey1', 'oss oss oss', 'bjjbjjbjj'], COMMON);
    refused(['P@ssword1', 'P@ssw0rd', 'pa55word', '$ummer26', 'w1nter2026', 'f00tball', 'dragon!!', 'm0nkey!1'], COMMON);
    refused(['m4rco1988', 'r0ssi2024'], NAMES, { name: 'Marco Rossi', email: 'mr@example.com' });
  });

  test("the student's own name and email, the academy and its coaches, with the sport beside them too", () => {
    refused(['Ana Silva', 'silva-ana', 'ana12345', 'SILVA2010', 'ana.silva@example.com', 'anasilva!', 'example123', 'Ramos-Ana-99', 'anaanaana', 'silva88silva'], NAMES);
    refused(['Mark Ramos', 'markramosacademy', 'academy1', 'ramos123', 'katherina1', 'Conti2026', 'darwin99', 'recalde-darwin'], NAMES);
    refused(['markramosbjj', 'anajiujitsu', 'silvabjj1', 'oss-ana-oss', 'markramosacademybjj'], NAMES);
    refused(['zoereis7'], NAMES, { name: 'Zo\u00eb Reis', email: 'z@example.com' });
    refused(['ZO\u00cb REIS'], NAMES, { name: 'Zoe Reis', email: 'z@example.com' });
    refused(['oneil2010'], NAMES, { name: 'Sean O\u2019Neil', email: 's@example.com' });
    assert.equal(problem('b1234567', { name: 'Ana B', email: 'b@example.com' }), null, 'a single letter is not a name');
    assert.equal(problem('ana12345', { name: 'Ben Cole', email: 'ben@example.com' }), null, "somebody else's name");
  });

  test('what a careful student chooses is taken', () => {
    const careful = [
      // Three words that have nothing to do with each other, common ones and those of the mats among them.
      'correct horse battery', 'purple lamp seven', 'tatami-lodi-7', 'Tatame-roxo-47', 'monkey piano river', 'coffee.bridge.moon',
      'winterpianotaxi', 'summer blue armbar', 'SoccerLemonTrain', 'dragon-milk-42-roof', 'mango kimono lake', 'orange guard soup',
      // Two, with something of one's own in between.
      'kimura from closed', 'armbar from guard', 'choke4breakfast', 'monkeydragon77', 'silvana-1990', 'footballer77', 'marksman22', 'rampage-lodi',
      // A sentence.
      'My first stripe was in May', 'ana loves armbars', 'I tap early and often', 'we drill on tuesdays!', 'bananas are good', 'passwords are hard',
      'Oss is what we say', 'mark told me to breathe', 'the 7pm class is best', 'Jiu-jitsu changed my life', 'my dog sleeps at noon',
      // Typed by a password manager, or at random.
      'x7Kq!2mPzz', '4b1j!7j9', 'gT5$wq9L', 'mZ-41-kkQ-90', 'hf83hd02ls', 'Xy9#Lm2$Vb', '9a7n3a51', 'ukwydmbrtv', 'b6j9j2k1p0', '7hUe-dkR4-qqLs', '@4$xO5!3e0',
      // A date with something to it, and other alphabets.
      '20270115x', '\u00dftra\u00dfe99x', '\u67d4\u8853\u67d4\u8853\u67d4\u8853\u67d4\u8853', 'corra\u00e7\u00e3o forte 3',
    ];
    assert.ok(careful.length >= 40, String(careful.length));
    for (const password of careful) assert.equal(problem(password), null, password);
  });

  test('the lists hold nothing that could never be used', () => {
    for (const password of COMMON_PASSWORDS) assert.ok(password.length >= PASSWORD_MIN && password === password.toLowerCase(), password);
    for (const word of COMMON_WORDS) assert.match(word, /^[a-z]{3,}$/, word);
    // A word of the list is refused alone or, when it is short, with digits behind it.
    for (const word of COMMON_WORDS) assert.match(problem(word.padEnd(PASSWORD_MIN, '7')) ?? '', /easy to guess/, word);
    for (const password of COMMON_PASSWORDS) assert.match(problem(password) ?? '', /easy to guess/, password);
  });

  test('a password as long as can be, made of names, is read at once', () => {
    const started = performance.now();
    problem('a'.repeat(199) + '!', { name: 'Aa Aaa Aaaa Aaaaa', email: 'aa.aaaaaa@example.com' });
    problem('a'.repeat(199) + 'b', { name: 'Aa Aaa Aaaa Aaaaa', email: 'aa.aaaaaa@example.com' });
    assert.ok(performance.now() - started < 50);
  });
});

describe('a sign-in', () => {
  test('that an account is paused is said only to whoever knows its password', () => {
    assert.equal(signInOutcome({ active: true }, true), 'in');
    assert.equal(signInOutcome({ active: false }, true), 'paused');
    assert.equal(signInOutcome({ active: false }, false), 'wrong');
    assert.equal(signInOutcome({ active: true }, false), 'wrong');
    assert.equal(signInOutcome(undefined, false), 'wrong');
    assert.equal(signInOutcome(undefined, true), 'wrong');
  });
});

describe('student sessions', () => {
  test('a session is good for the key it was signed with, and only that', () => {
    const now = Date.now();
    const session = parseSession(sessionValue(ID, 'key-one', now + DAY), now);
    assert.ok(session);
    assert.equal(session.id, ID);
    assert.ok(sessionMatches(session, 'key-one'));
    assert.equal(sessionMatches(session, 'key-two'), false, 'a new key signs the student out');
  });

  test('an expired, tampered or malformed cookie is refused', () => {
    const now = Date.now();
    const value = sessionValue(ID, 'key-one', now + DAY);
    assert.equal(parseSession(value, now + DAY + 1), null, 'expired');
    assert.equal(parseSession('garbage', now), null);
    assert.equal(parseSession(undefined, now), null);

    const [id, expires, signature] = value.split('.');
    const longer = parseSession(`${id}.${Number(expires) + DAY}.${signature}`, now);
    assert.ok(longer);
    assert.equal(sessionMatches(longer, 'key-one'), false, 'a longer expiry with the old signature');

    const other = parseSession(`4f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b.${expires}.${signature}`, now);
    assert.ok(other);
    assert.equal(sessionMatches(other, 'key-one'), false, "another student's id with this signature");
  });

  test('changing the signing secret, or having none, ends every session', () => {
    const now = Date.now();
    const session = parseSession(sessionValue(ID, 'key-one', now + DAY), now)!;
    process.env.SESSION_SECRET = 'another secret';
    assert.equal(sessionMatches(session, 'key-one'), false);
    delete process.env.SESSION_SECRET;
    assert.equal(sessionMatches(session, 'key-one'), false);
  });
});

describe('how long a session lasts', () => {
  const start = Date.UTC(2026, 11, 27, 15);
  const student = { id: ID } as Student;
  /** A browser with one student's cookie in it. It drops a cookie that has run out, as every browser does. */
  function browser(sessionKey = 'key-one') {
    let kept: { value: string; until: number; options: Record<string, unknown> } | undefined;
    let made = 0;
    let now = start;
    const cookies = {
      get: () => (kept && kept.until > now ? { value: kept.value } : undefined),
      set: (name: string, value: string, options: { maxAge: number }) => {
        assert.equal(name, STUDENT_COOKIE);
        kept = { value, until: now + options.maxAge * 1000, options };
        made += 1;
      },
    } as unknown as AstroCookies;
    return {
      signIn: (day = 0) => {
        now = start + day * DAY;
        startStudentSession(cookies, { student, sessionKey }, true, now);
      },
      /** What currentStudent does with the cookie when a page is opened that many days after the start. */
      visit(day: number, keyNow = sessionKey) {
        now = start + day * DAY;
        const session = parseSession(cookies.get(STUDENT_COOKIE)?.value, now);
        if (!session || !sessionMatches(session, keyNow)) return false;
        if (sessionNeedsRenewal(session.expires, now)) startStudentSession(cookies, { student, sessionKey }, true, now);
        return true;
      },
      put: (value: string, until: number) => void (kept = { value, until, options: {} }),
      made: () => made,
      options: () => kept?.options,
    };
  }

  test('back after 20 days and 60 more: still signed in; after 90 and more, not', () => {
    const phone = browser();
    phone.signIn();
    assert.ok(phone.visit(20));
    assert.ok(phone.visit(80), '60 days later');
    assert.ok(phone.visit(80 + 90 - 0.01), 'just inside 90 days');
    assert.equal(phone.visit(80 + 90 - 0.01 + 100), false, '100 days later');

    const other = browser();
    other.signIn();
    assert.equal(other.visit(90), false, 'to the millisecond');
  });

  test('there is no end counted from the day the password was typed', () => {
    const phone = browser();
    phone.signIn();
    for (let day = 80; day <= 5 * 365; day += 80) assert.ok(phone.visit(day), `day ${day}`);
  });

  test('a new cookie once a day at the most, however many pages are opened', () => {
    const phone = browser();
    phone.signIn();
    assert.equal(phone.made(), 1);
    for (let hour = 0; hour <= 24; hour += 0.5) phone.visit(hour / 24);
    assert.equal(phone.made(), 1, 'none within a day of signing in');
    phone.visit(1.001);
    assert.equal(phone.made(), 2);
    for (let hour = 25; hour <= 48; hour += 0.5) phone.visit(hour / 24);
    assert.equal(phone.made(), 2);
    phone.visit(2.1);
    assert.equal(phone.made(), 3);
  });

  test('a cookie from before the change (30 days) is renewed at the next visit, also long after the last sign-in', () => {
    const phone = browser();
    phone.put(sessionValue(ID, 'key-one', start + 2 * DAY), start + 2 * DAY);
    assert.ok(phone.visit(1));
    assert.equal(phone.made(), 1);
    assert.ok(phone.visit(89));
  });

  test('a replaced key ends it at once, and nothing is renewed any more', () => {
    const phone = browser();
    phone.signIn();
    assert.ok(phone.visit(5));
    const made = phone.made();
    assert.equal(phone.visit(5.001, 'key-two'), false);
    assert.equal(phone.visit(40, 'key-two'), false);
    assert.equal(phone.made(), made);
  });

  test('the word in the menu goes by the cookie alone', () => {
    process.env.DATABASE_URL = 'postgres://nowhere.test/none';
    const holding = (value?: string) => ({ get: () => (value === undefined ? value : { value }) }) as unknown as AstroCookies;
    const value = sessionValue(ID, 'key-one', start + DAY);
    assert.equal(looksSignedIn(holding(value), start), true);
    assert.equal(looksSignedIn(holding(value), start + DAY), false, 'run out');
    assert.equal(looksSignedIn(holding('anything'), start), false);
    assert.equal(looksSignedIn(holding(), start), false);
    process.env.DATABASE_URL = '';
    assert.equal(looksSignedIn(holding(value), start), false, 'a site without the student area');
  });

  test('the cookie: out of reach of scripts, https only, not sent along by other sites, for the whole site', () => {
    const phone = browser();
    phone.signIn();
    assert.deepEqual(phone.options(), { httpOnly: true, sameSite: 'lax', secure: true, path: '/', maxAge: 90 * 24 * 60 * 60 });
  });
});

describe('the page to return to after signing in', () => {
  test('a page of the student area is kept, with its query', () => {
    for (const path of ['/students/', '/students/moves/', '/students/account/', '/students/videos/?page=2', '/students/p/x/#video']) {
      assert.equal(studentReturnPath(path), path);
    }
  });

  test('anything else goes to the student home', () => {
    const refused = [
      undefined,
      null,
      '',
      7,
      '/',
      '/admin/',
      '/studentsfoo/',
      'students/',
      'https://evil.example/students/',
      'javascript:alert(1)',
      '//evil.example/students/',
      '/students//evil.example',
      '/students/\\evil.example',
      '\\\\evil.example',
      '/students/../admin/',
      '/students/%2e%2e/admin/',
      '/students/..//evil.example',
      '/students/\n/',
      '/students/\t//evil.example',
      '/students/login/',
      '/students/login/?next=/students/login/',
      '/students/welcome/abc/',
      `/students/${'x'.repeat(300)}`,
    ];
    for (const next of refused) assert.equal(studentReturnPath(next), '/students/', String(next));
  });
});

describe('password checks at once', () => {
  test('a few run, a few wait their turn, the rest are told at once', async () => {
    const run = limitConcurrency(2, 3);
    const finish: (() => void)[] = [];
    let running = 0;
    let most = 0;
    const work = () =>
      run(async () => {
        running += 1;
        most = Math.max(most, running);
        await new Promise<void>((resolve) => finish.push(resolve));
        running -= 1;
        return 'done';
      });
    const jobs = Array.from({ length: 5 }, work);
    await assert.rejects(work(), BusyError);
    while (finish.length < 5 || running) {
      finish.forEach((f) => f());
      await new Promise((resolve) => setImmediate(resolve));
    }
    assert.deepEqual(await Promise.all(jobs), Array(5).fill('done'));
    assert.equal(most, 2);
    assert.equal(await run(async () => 'free again'), 'free again');
  });

  test('work that fails gives its place back', async () => {
    const run = limitConcurrency(1, 0);
    await assert.rejects(run(async () => Promise.reject(new Error('broken'))), /broken/);
    assert.equal(await run(async () => 1), 1);
  });
});

describe('password checks from one connection', () => {
  test('one source gets a few at once; others are not held up by it', async () => {
    const run = limitPerSource(2);
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    const work = () => gate;
    const going = [run(['ip:1'], work), run(['ip:1'], work)];
    await assert.rejects(run(['ip:1'], work), BusyError);
    await assert.rejects(run(['ip:2', 'ip:1'], work), BusyError, 'room is needed with every source named');
    going.push(run(['ip:2'], work), run(['ip:2'], work));
    finish();
    await Promise.all(going);
    assert.equal(await run(['ip:1'], async () => 'free again'), 'free again');
    await assert.rejects(run(['ip:1'], async () => Promise.reject(new Error('broken'))), /broken/);
    await Promise.all([run(['ip:1'], async () => 1), run(['ip:1'], async () => 2)]);
  });

  test('with room to wait, the rest of a class takes its turn and nobody is turned away', async () => {
    const run = limitPerSource(2, 3);
    let going = 0;
    let most = 0;
    const order: number[] = [];
    const work = (n: number) => async () => {
      going += 1;
      most = Math.max(most, going);
      await new Promise((done) => setTimeout(done, 5));
      going -= 1;
      order.push(n);
      return n;
    };
    // Two run, three wait, the sixth and seventh are refused at once.
    const all = await Promise.allSettled([1, 2, 3, 4, 5, 6, 7].map((n) => run(['ip:gym'], work(n))));
    assert.deepEqual(all.map((r) => r.status), ['fulfilled', 'fulfilled', 'fulfilled', 'fulfilled', 'fulfilled', 'rejected', 'rejected']);
    assert.equal(most, 2, 'never more than two at once');
    assert.deepEqual(order, [1, 2, 3, 4, 5], 'first come, first served');
    // Everything was handed back: the next one runs straight away, and another source was never held up.
    assert.equal(await run(['ip:gym'], work(8)), 8);
    assert.equal(await run(['ip:home', 'student:1'], work(9)), 9);
  });
});

describe('a pasted list of students', () => {
  const read = (text: string) => parseStudentLines(text);

  test('a comma, a tab, or <email>', () => {
    const { lines, ready, problems } = read('Ana Silva, Ana@Example.com\nBruno Costa\tbruno@example.com\r\nMaria de Souza <maria@example.com>');
    assert.equal(lines, 3);
    assert.deepEqual(problems, []);
    assert.deepEqual(ready, [
      { line: 1, name: 'Ana Silva', email: 'ana@example.com' },
      { line: 2, name: 'Bruno Costa', email: 'bruno@example.com' },
      { line: 3, name: 'Maria de Souza', email: 'maria@example.com' },
    ]);
  });

  test('what comes along with a real paste', () => {
    const { ready, problems } = read(
      [
        '  Zo\u00eb\u00a0Reis \u200b; zoe+kids@example.com ; ',
        '"Silva, Pedro", pedro@example.com',
        'Last\tFirst\tlast@example.com\t201-555-0100\tpaid',
        'late@example.com, Late Name',
        'Two Words two@example.com',
        "Sean O'Neil, sean.o'neil@example.com",
        'To Someone <someone@example.com>,',
      ].join('\n'),
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(
      ready.map((r) => `${r.name}|${r.email}`),
      [
        'Zo\u00eb Reis|zoe+kids@example.com',
        'Silva, Pedro|pedro@example.com',
        'Last First|last@example.com',
        'Late Name|late@example.com',
        'Two Words|two@example.com',
        "Sean O'Neil|sean.o'neil@example.com",
        'To Someone|someone@example.com',
      ],
    );
  });

  test('empty lines are skipped but keep their number; each bad line says what is wrong', () => {
    const { lines, ready, problems } = read(
      ['', 'Ana, ana@example.com', '   ', 'No email', 'carla@example.com', 'Typo, typo@example', 'Two, a@example.com, b@example.com', 'Ana again, ANA@example.com', `${'x'.repeat(81)}, long@example.com`].join('\n'),
    );
    assert.equal(lines, 7);
    assert.deepEqual(ready.map((r) => r.line), [2]);
    assert.deepEqual(problems.map((p) => p.line), [4, 5, 6, 7, 8, 9]);
    assert.match(problems[0].problem, /no email address/);
    assert.match(problems[1].problem, /no name/);
    assert.match(problems[2].problem, /"typo@example" is not a full email address/);
    assert.match(problems[3].problem, /more than one/);
    assert.match(problems[4].problem, /Line 2 has the same/);
    assert.match(problems[5].problem, /80 characters/);
    assert.equal(problems[0].text, 'No email');
  });

  test('a line far too long is refused at once, without reading it', () => {
    const started = performance.now();
    const { ready, problems } = read(`Ana, ana@example.com\n${'x'.repeat(125_000)}\nBruno, bruno@example.com`);
    assert.ok(performance.now() - started < 500, 'took seconds before there was a limit');
    assert.deepEqual(ready.map((r) => r.line), [1, 3]);
    assert.deepEqual(problems.map((p) => p.line), [2]);
    assert.match(problems[0].problem, /too long/);
    assert.equal(problems[0].text.length, 120);
  });

  test('the lines found ready read the same a second time', () => {
    const { ready } = read('"Silva, Ana", ana@example.com\nBruno <b@example.com>');
    const again = read(ready.map((r) => `${r.name}\t${r.email}`).join('\n'));
    assert.deepEqual(again.ready.map(({ name, email }) => ({ name, email })), ready.map(({ name, email }) => ({ name, email })));
    assert.deepEqual(read('').ready, []);
    assert.equal(read(' \n\n').lines, 0);
  });
});

describe('where a student stands', () => {
  const now = new Date('2026-12-28T15:00:00Z');
  const student: Student = {
    id: ID,
    name: 'Ana Silva',
    email: 'ana@example.com',
    active: true,
    hasPassword: false,
    createdAt: now,
    lastLoginAt: null,
    setupExpiresAt: null,
    linkSentAt: null,
    lastSeenAt: null,
    belt: null,
    stripes: 0,
    promotedOn: null,
  };
  // Made late in the evening of December 26 in New Jersey, already the 27th in UTC.
  const link = { setupExpiresAt: new Date('2027-01-03T03:30:00Z'), linkSentAt: new Date('2026-12-27T03:30:00Z') };

  test('the state behind each filter', () => {
    assert.equal(studentState(student), 'needs-link');
    assert.equal(studentState({ ...student, ...link }), 'waiting');
    assert.equal(studentState({ ...student, hasPassword: true }), 'ready');
    assert.equal(studentState({ ...student, ...link, active: false }), 'paused');
  });

  test('the line under the name uses the academy\'s dates', () => {
    assert.equal(studentStatus(student, now), 'Needs a link');
    assert.equal(studentStatus({ ...student, linkSentAt: link.linkSentAt }, now), 'Needs a link: the last one no longer works');
    assert.match(studentStatus({ ...student, ...link }, now), /Link made December 26, works until January 2, 2027$/);
    const here = { ...student, hasPassword: true, lastSeenAt: new Date('2026-12-25T02:00:00Z') };
    assert.equal(studentStatus(here, now), 'Last here December 24');
    assert.equal(studentStatus({ ...here, lastSeenAt: null, lastLoginAt: new Date('2025-12-25T15:00:00Z') }, now), 'Last here December 25, 2025');
    assert.equal(studentStatus({ ...here, lastSeenAt: null }, now), 'Has a password, not here yet');
  });

  test('staff are asked before a new link replaces something', () => {
    assert.equal(replaceQuestion(student, now), null);
    assert.equal(replaceQuestion({ ...student, ...link }, now), 'This cancels the link made on December 26.');
    assert.match(replaceQuestion({ ...student, hasPassword: true }, now) ?? '', /^Ana Silva already has a password\. .* signs them out/);
  });

  test('the text sent with a link says what it is for, the email, and how long it works', () => {
    const url = 'https://example.com/students/welcome/x/';
    const first = setupMessage(student, url);
    assert.match(first, /^Hi Ana, .*choose your password.*ana@example\.com.*once and for 7 days\.\nhttps:/);
    assert.match(setupMessage({ ...student, hasPassword: true }, url), /choose a new password/);
  });
});

describe('set-up links', () => {
  test('only the hash of a token is kept, and it is stable', () => {
    const token = 'A'.repeat(43);
    assert.ok(isSetupToken(token));
    assert.match(tokenHash(token), /^[0-9a-f]{64}$/);
    assert.equal(tokenHash(token), tokenHash(token));
    assert.notEqual(tokenHash(token), tokenHash('B'.repeat(43)));
  });

  test('what a link is good for when it is tapped', () => {
    const now = Date.UTC(2026, 11, 27);
    const ahead = new Date(now + DAY);
    const gone = new Date(now - 1);
    const state = (active: boolean, hasPassword: boolean, ends: Date | null) => setupLinkState({ active, hasPassword, ends }, now);
    assert.equal(state(true, false, ahead), 'open');
    assert.equal(state(true, true, ahead), 'open', 'a new link for a forgotten password');
    assert.equal(state(true, true, null), 'used', 'or cancelled by a change of the password');
    assert.equal(state(true, true, gone), 'expired', 'for a forgotten password, and never used');
    assert.equal(state(true, true, new Date(now)), 'expired', 'to the millisecond');
    assert.equal(state(true, false, gone), 'unknown', 'run out before a first password was chosen');
    assert.equal(state(true, false, null), 'unknown', 'cancelled by a pause before that');
    assert.equal(setupLinkState(null, now), 'unknown', 'never existed, or replaced');
    assert.equal(state(false, false, ahead), 'unknown', 'paused: never open, whatever its end');
    assert.equal(state(false, true, null), 'used', 'signing in then says that the account is paused');
  });

  test('where a link that no longer works leads on a device where somebody is signed in', () => {
    const OTHER = ID.replace('3f', '4f');
    assert.equal(deadLinkLeadsTo('used', ID, ID), '/students/', 'their own: straight home');
    assert.equal(deadLinkLeadsTo('expired', ID, ID), '/students/');
    assert.equal(deadLinkLeadsTo('used', ID, OTHER), '/students/?link=used', "a sibling's: home with a word about it");
    assert.equal(deadLinkLeadsTo('expired', ID, OTHER), '/students/?link=expired');
    assert.equal(deadLinkLeadsTo('used', ID, null), null, 'nobody signed in: the page of the link says it');
    assert.equal(deadLinkLeadsTo('unknown', null, ID), null);
    assert.equal(deadLinkLeadsTo('open', ID, ID), null, 'a link that works is used, whoever is signed in');
  });

  test('anything that is not a token is refused before the database is asked', () => {
    for (const bad of ['', 'short', 'A'.repeat(44), `${'A'.repeat(42)}/`, "' or 1=1 --"]) {
      assert.equal(isSetupToken(bad), false, bad);
    }
  });
});

describe('what staff type', () => {
  test('a student needs a name and a real email, which is stored in lower case', () => {
    const good = StudentInput.safeParse({ name: '  Ana Silva ', email: ' Ana@Example.COM ' });
    assert.ok(good.success);
    assert.deepEqual(good.data, { name: 'Ana Silva', email: 'ana@example.com' });
    assert.equal(StudentInput.safeParse({ name: '', email: 'ana@example.com' }).success, false);
    assert.equal(StudentInput.safeParse({ name: 'Ana', email: 'not-an-email' }).success, false);
    assert.equal(StudentInput.parse({ name: 'Ana\u0000\u200b  Silva', email: 'ana@example.com' }).name, 'Ana Silva', 'no hidden characters');
    assert.equal(StudentInput.safeParse({ name: '\u200b', email: 'ana@example.com' }).success, false);
  });

  test('a post needs a kind, a real date and a title', () => {
    const post = { kind: 'move', date: '2026-12-24', title: 'Scissor sweep', body: '' };
    assert.ok(PostInput.safeParse(post).success);
    assert.equal(PostInput.safeParse({ ...post, kind: 'other' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, date: '2026-02-30' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, title: '   ' }).success, false);
    assert.equal(PostInput.safeParse({ ...post, body: 'x'.repeat(2001) }).success, false);
  });

  test('only video files a browser can play are accepted', () => {
    assert.ok(VideoInput.safeParse({ type: 'video/mp4', size: 1000 }).success);
    assert.ok(VideoInput.safeParse({ type: 'video/quicktime', size: 1000 }).success);
    assert.equal(VideoInput.safeParse({ type: 'text/html', size: 1000 }).success, false);
    assert.equal(VideoInput.safeParse({ type: 'video/mp4', size: 0 }).success, false);
  });

  test('a still picture must be a small JPEG', () => {
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
    const url = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
    assert.deepEqual(posterFromDataUrl(url), jpeg);
    assert.equal(posterFromDataUrl(undefined), null);
    assert.equal(posterFromDataUrl('data:image/png;base64,AAAA'), null);
    assert.equal(posterFromDataUrl(`data:image/jpeg;base64,${Buffer.from('<svg onload=1>').toString('base64')}`), null);
    const big = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(90 * 1024)]);
    assert.equal(posterFromDataUrl(`data:image/jpeg;base64,${big.toString('base64')}`), null, 'over 80 KB');
  });
});

describe('the preview with the sign-in switched off', () => {
  afterEach(() => {
    delete process.env.STUDENT_AREA_OPEN;
    delete process.env.ALLOW_INDEXING;
  });

  test('off unless asked for, and never on the launched site', async () => {
    const { config } = await import('../src/server/config');
    assert.equal(config.studentAreaOpen, false);
    process.env.STUDENT_AREA_OPEN = 'true';
    assert.equal(config.studentAreaOpen, true);
    process.env.STUDENT_AREA_OPEN = 'yes';
    assert.equal(config.studentAreaOpen, false, 'only the word true');
    process.env.STUDENT_AREA_OPEN = 'true';
    process.env.ALLOW_INDEXING = 'true';
    assert.equal(config.studentAreaOpen, false, 'the launched site keeps its sign-in');
  });
});
