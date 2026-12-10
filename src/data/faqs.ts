import { wear } from './firstVisit';
import type { ProgramSlug } from './programs';

export interface Faq {
  q: string;
  a: string;
  /** Program pages that also show this question (with FAQPage structured data). */
  programs?: readonly ProgramSlug[];
}

// Owner confirmed 2026-12-10: loaner gi, changing rooms, waiver signed before the
// first class, free week covers parent and child booked together.
// State no kids age range anywhere: the owner is not sure of it (2026-12-10).
export const faqs: Faq[] = [
  {
    q: 'I have never trained before. Can I still come?',
    a: 'Yes. Most people who walk in have never done a martial art. Coaches will show you each movement step by step and pair you with a partner who knows how to train with a beginner.',
  },
  {
    q: 'Do I need to be in shape first?',
    a: 'No. Training is what gets you in shape. Go at your own pace, rest when you need to, and you will be surprised how quickly your fitness catches up.',
  },
  {
    q: 'What should I wear to my first class?',
    // Built from firstVisit.ts so it always matches /first-class/ and the emails.
    a: `${wear}. If you already own a gi, bring it. If you do not, we have a loaner gi you can borrow. We train barefoot on the mats, so bring sandals or slides for walking around off them.`,
  },
  {
    q: 'What does the free week include?',
    a: 'Seven days of classes starting from the first class you book. Come to as many of the classes for your program as you like, meet the coaches and decide whether the academy is right for you. If you book for yourself and your child, the free week covers both of you.',
  },
  {
    q: 'Is there somewhere to change?',
    a: 'Yes. The academy has changing rooms.',
  },
  {
    q: 'Is there a waiver?',
    a: 'Yes. You will sign a waiver before your first class.',
  },
  {
    q: 'Will I have to spar on day one?',
    a: 'No. Your first classes are about learning movements and techniques. Live training is always optional for new students, and you start it only when you and your coach feel ready.',
  },
  {
    q: 'Is jiu-jitsu safe for my child?',
    a: 'Jiu-jitsu has no punching or kicking. Children train with partners of similar size under close supervision, and the first thing they learn is how to fall and move safely. Parents are welcome to stay and watch.',
    programs: ['kids'],
  },
  {
    q: 'Do I have to compete?',
    a: 'Not at all. Many students train for fitness, self-defense or simply because they enjoy it. Competition training is there for those who want it.',
  },
  {
    q: 'How do I sign up after my free week?',
    a: 'Speak to a coach at the academy. They will walk you through the membership options in person and help you choose what fits your schedule.',
  },
];
