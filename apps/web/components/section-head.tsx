import { cn } from '@/utils/cn';
import { Reveal } from '@/components/reveal';

/** A run of words, each in its own mask, indexed for the stagger. Words wrapped in *stars* are set in the serif. */
export function MaskLine({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  const words = text.split(' ');
  return words.map((w, i) => {
    const serif = /^\*.*\*[.,]?$/.test(w);
    const word = serif ? w.replace(/\*/g, '') : w;
    return (
      <span key={i}>
        <span className={cn('mask-word', className)} style={{ '--i': start + i } as React.CSSProperties}>
          <span className={serif ? 'serif pr-[0.04em] tracking-[-0.03em]' : undefined}>{word}</span>
        </span>
        {i < words.length - 1 && ' '}
      </span>
    );
  });
}

/** The head of each section: an index and a name on a rule, then a big title that rises word by word. */
export function SectionHead({
  index,
  label,
  title,
  lead,
  className,
  tone = 'dark',
}: {
  index: string;
  label: string;
  title: string;
  lead?: React.ReactNode;
  className?: string;
  tone?: 'dark' | 'paper';
}) {
  const paper = tone === 'paper';
  return (
    <Reveal className={cn('flex flex-col gap-8', className)}>
      <div className={cn('flex items-center gap-4 label', paper ? 'text-paper-steel' : 'text-steel')}>
        <span className={paper ? 'text-paper-ink' : 'text-ink'}>({index})</span>
        <span>{label}</span>
        <span aria-hidden className={cn('reveal-draw h-px flex-1', paper ? 'bg-paper-line' : 'bg-line')} />
      </div>
      <div className='flex max-w-5xl flex-col gap-6'>
        <h2 className={cn('display text-heading', paper ? 'text-paper-ink' : 'text-ink')}>
          <MaskLine text={title} />
        </h2>
        {lead && <p className={cn('max-w-[56ch] text-lead', paper ? 'text-paper-steel' : 'text-steel')}>{lead}</p>}
      </div>
    </Reveal>
  );
}

/**
 * A rule drawn in characters, as long as its row: the receipt's dot leaders and its = and - rules.
 * `w-0` keeps its intrinsic width at zero, so 240 unbreakable characters never widen a grid track. In a column, pass
 * `min-w-full flex-none` to fill the width.
 */
export function AsciiRule({ char = '─', className, style }: { char?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden style={style} className={cn('w-0 min-w-0 flex-1 overflow-hidden font-mono whitespace-nowrap select-none', className)}>
      {char.repeat(240)}
    </span>
  );
}

/**
 * A statement that lights up word by word as it crosses the screen, scrubbed by the scroll (globals.css, .lit).
 * Without scroll timelines, or under "reduce motion", it is simply lit.
 */
export function Lit({ text, className }: { text: string; className?: string }) {
  const words = text.split(' ');
  return (
    <p className={cn('lit', className)} style={{ '--step': `${Math.min(1.4, 46 / words.length)}%` } as React.CSSProperties}>
      {words.map((w, i) => {
        const serif = /^\*.*\*[.,]?$/.test(w);
        return (
          <span key={i}>
            <span className={cn('w', serif && 'serif')} style={{ '--i': i } as React.CSSProperties}>
              {serif ? w.replace(/\*/g, '') : w}
            </span>
            {i < words.length - 1 && ' '}
          </span>
        );
      })}
    </p>
  );
}
