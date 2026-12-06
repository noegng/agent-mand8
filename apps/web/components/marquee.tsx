// Two bands of giant type crossing the page in opposite directions, scrubbed by the scroll (globals.css, .marquee-row):
// they move only while the reader scrolls, and back when they scroll back. Decorative; the same claims are made in
// prose elsewhere on the page.
const PHRASES = ['Mandate before the snapshot', '*verdict* after the vote', 'no server to trust', 'redo it *any* time'];

function Phrase({ text }: { text: string }) {
  return text.split(' ').map((w, i) => (
    <span key={i} className={w.startsWith('*') ? 'serif text-accent' : undefined}>
      {w.replace(/\*/g, '')}{' '}
    </span>
  ));
}

function Row({ back = false }: { back?: boolean }) {
  const items = [...PHRASES, ...PHRASES, ...PHRASES];
  return (
    <div className={`marquee-row flex w-max items-center gap-[4vw] whitespace-nowrap${back ? ' back' : ''}`}>
      {items.map((p, i) => (
        <span key={i} className='flex items-center gap-[4vw]'>
          <span className='display text-[clamp(3rem,9vw,9rem)] leading-[1.05]'>
            <Phrase text={p} />
          </span>
          <span className='inline-block size-[2.2vw] min-h-4 min-w-4 rounded-full border-[3px] border-current opacity-60' />
        </span>
      ))}
    </div>
  );
}

export function Marquee() {
  return (
    <div aria-hidden className='flex flex-col gap-2 overflow-clip border-y border-line py-10 text-ink select-none'>
      <Row />
      <div className='text-steel'>
        <Row back />
      </div>
    </div>
  );
}
