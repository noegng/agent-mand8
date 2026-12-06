// The live verifier's own chrome: the once-per-session intro, the reading progress bar and the grain. Kept out of the root
// layout so the landing page (Trace) starts from a blank page.
// Before the first paint: play the loader and the hero intro once per session, unless motion is reduced. Set here,
// not in React, so the hero never flashes in its final state and then jumps back to animate.
const INTRO_SCRIPT = `try{var k='agent-mand8:intro';if(!sessionStorage.getItem(k)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.dataset.intro='play';sessionStorage.setItem(k,'1')}}catch(e){}`;

/** The once-per-session loader: a count to 100 while the page reads the chain, then the sheet lifts. Pure CSS. */
function Loader() {
  return (
    <div className='loader' aria-hidden>
      <div className='flex items-center justify-between label text-steel'>
        <span className='text-ink'>Agent Mand8</span>
        <span>Reading Hedera testnet</span>
      </div>
      <div className='flex flex-col gap-4'>
        <span className='loader-count figure text-[28vw] leading-[0.8] text-ink sm:text-[22vw]' />
        <span className='loader-bar h-px w-full bg-ink' />
        <div className='flex justify-between label text-steel'>
          <span>Mandates · votes · rationales</span>
          <span>No server</span>
        </div>
      </div>
    </div>
  );
}

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <Loader />
      {/* Reading progress, scrubbed by the scroll position. */}
      <div aria-hidden className='scroll-progress fixed inset-x-0 top-0 z-50 h-0.5 bg-ink' style={{ scale: '0 1' }} />
      <div className='overflow-x-clip'>{children}</div>
      <div aria-hidden className='grain' />
    </>
  );
}
