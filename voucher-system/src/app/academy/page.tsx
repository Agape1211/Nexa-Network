import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'WiFi Business Academy | Nexa Network',
  description: 'A free beginner guide to planning, pricing, issuing, and managing WiFi hotspot vouchers.',
};

const lessons = [
  {
    number: '01',
    id: 'how-hotspots-work',
    title: 'Understand how a hotspot works',
    intro: 'A hotspot lets nearby devices connect through your network. The internet connection, router, and access points each play a different part.',
    points: [
      'Your internet provider supplies the connection and its capacity.',
      'A router manages the network and can control who gets access.',
      'Access points provide WiFi coverage in the places people use it.',
      'A captive portal can show a sign-in page where customers enter a voucher.',
    ],
    takeaway: 'Walk the area where customers will connect. Note weak-signal spots and test with more than one phone before selling access.',
  },
  {
    number: '02',
    id: 'plan-your-first-package',
    title: 'Plan a package people can understand',
    intro: 'A good offer is easy to explain. Decide what a customer gets before choosing its price.',
    points: [
      'Choose a simple duration, such as an hour or a day.',
      'Decide how many devices can use one pass.',
      'If your router supports it, set clear speed or data limits.',
      'Write down your costs and leave room for support and network maintenance.',
    ],
    takeaway: 'Start with one or two offers. Ask a few potential customers whether the duration and terms make sense to them.',
  },
  {
    number: '03',
    id: 'issue-vouchers-safely',
    title: 'Issue and protect voucher codes',
    intro: 'A voucher code is a credential. Treat it like a small key that grants access to your network.',
    points: [
      'Generate unique codes and keep a record of which package each batch belongs to.',
      'Store unused codes where only the people selling them can see them.',
      'Give a code to a customer after you agree on the package and payment.',
      'Never post unused codes in a public group or reuse a code after it has been sold.',
    ],
    takeaway: 'Print only the quantity you need for a shift. Keep the remaining codes private and reconcile the batch after sales.',
  },
  {
    number: '04',
    id: 'track-payments',
    title: 'Track every payment',
    intro: 'A simple, consistent record helps you spot missing payments and understand which offers customers choose.',
    points: [
      'Record the package, amount, payment method, and time for each sale.',
      'For mobile money or bank deposits, save the payment reference.',
      'Mark a payment pending until you have checked that it arrived.',
      'At the end of the day, compare your records with cash and payment confirmations.',
    ],
    takeaway: 'Agree with anyone helping you sell on who can confirm a payment and how you will resolve a mismatch.',
  },
  {
    number: '05',
    id: 'learn-and-improve',
    title: 'Improve from what you observe',
    intro: 'Reliable service brings customers back. Keep notes about what users experience and what the network can handle.',
    points: [
      'Track outages and the places where signal is weak.',
      'Watch whether busy hours slow the connection for everyone.',
      'Ask customers what was confusing about buying or connecting.',
      'Change one part of your offer at a time so you can tell what helped.',
    ],
    takeaway: 'Review your notes weekly. Fix recurring service problems before adding more packages or equipment.',
  },
];

const glossary = [
  ['Access point', 'A device that provides WiFi coverage to nearby devices.'],
  ['Bandwidth', 'The capacity of a connection to carry data. Many active users share it.'],
  ['Captive portal', 'A web page that asks a user to sign in or enter a voucher before browsing.'],
  ['Hotspot', 'A place where people can connect to the internet over WiFi.'],
  ['Voucher', 'A one-time or time-limited code that gives a customer network access.'],
];

export default function AcademyPage() {
  return <main className="academy-page">
    <header className="academy-header">
      <Link className="brand" href="/"><span className="brand-mark">N</span>Nexa<span className="brand-muted">Network</span></Link>
      <nav className="academy-nav" aria-label="Public navigation"><Link href="/">Home</Link><Link href="/login" className="button button-outline">Sign in <span aria-hidden="true">↗</span></Link></nav>
    </header>

    <section className="academy-hero">
      <div className="eyebrow"><span className="live-dot" /> FREE BEGINNER GUIDE</div>
      <h1>Learn the basics of running a <span>WiFi hotspot.</span></h1>
      <p>Start with the network, make a clear offer, and build good habits for selling access. No technical background needed.</p>
      <a className="button button-primary" href="#learning-path">Start learning <span aria-hidden="true">↓</span></a>
      <div className="academy-meta"><span>5 short lessons</span><span aria-hidden="true">·</span><span>Plain-language glossary</span><span aria-hidden="true">·</span><span>Free to read</span></div>
    </section>

    <div className="academy-layout" id="learning-path">
      <aside className="academy-toc" aria-label="Learning path">
        <p className="academy-section-label">YOUR LEARNING PATH</p>
        <ol>{lessons.map((lesson) => <li key={lesson.id}><a href={`#${lesson.id}`}><span>{lesson.number}</span>{lesson.title}</a></li>)}</ol>
        <a className="academy-toc-glossary" href="#glossary">WiFi glossary <span aria-hidden="true">↓</span></a>
      </aside>

      <div className="academy-lessons">
        {lessons.map((lesson) => <article className="academy-lesson" id={lesson.id} key={lesson.id}>
          <div className="lesson-number">{lesson.number}</div>
          <div className="lesson-body"><p className="academy-section-label">LESSON {lesson.number}</p><h2>{lesson.title}</h2><p className="lesson-intro">{lesson.intro}</p>
            <ul>{lesson.points.map((point) => <li key={point}>{point}</li>)}</ul>
            <div className="lesson-takeaway"><strong>Try this</strong><p>{lesson.takeaway}</p></div>
          </div>
        </article>)}

        <section className="academy-glossary" id="glossary"><p className="academy-section-label">QUICK REFERENCE</p><h2>WiFi words, in plain language</h2><dl>{glossary.map(([term, meaning]) => <div key={term}><dt>{term}</dt><dd>{meaning}</dd></div>)}</dl></section>

        <section className="academy-next-step"><div><p className="academy-section-label">READY TO ORGANIZE YOUR OPERATIONS?</p><h2>Keep your packages, voucher batches, and sales in one workspace.</h2><p>Nexa helps you organize voucher operations. Router provisioning and captive portal connections are still future work.</p></div><Link className="button button-primary" href="/login">Open a workspace <span aria-hidden="true">→</span></Link></section>
      </div>
    </div>

    <footer className="academy-footer"><Link href="/">NEXA NETWORK</Link><span>Practical lessons for people getting started.</span></footer>
  </main>;
}
