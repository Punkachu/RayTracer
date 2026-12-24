import { MotionConfig } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { FlipFadeText } from './components/flip-fade-text';
import { LineHoverLink } from './components/line-hover-link';
import { RenderToast } from './components/render-toast';
import { SpotlightNavbar } from './components/spotlight-navbar';
import { INITIAL_LEVEL, INITIAL_STATUS, startEngine, type SelectLevel, type Status } from './engine';
import { LEVELS } from './levels';

const seconds = (ms: number | null) => (ms === null ? '–' : `${(ms / 1000).toFixed(1)} s`);

const STAGES: Record<Status['stage'], string> = {
  loading: 'Loading the renderer',
  building: 'Building the scene',
  compiling: 'Preparing the graphics chip',
  rendering: 'Tracing light',
  denoising: 'Cleaning up noise',
  finished: 'Finished',
};

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const selectLevel = useRef<SelectLevel | null>(null);
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [level, setLevel] = useState(INITIAL_LEVEL);

  useEffect(() => {
    const start = startEngine(canvas.current!, (change) => setStatus((current) => ({ ...current, ...change })));
    void start.then((select) => {
      selectLevel.current = select;
    });
  }, []);

  const tracing = status.mode === 'tracing';
  const showsRays = status.mode !== 'preview' && status.mode !== 'failed';
  const progress = Math.min(1, status.samples / level.maxSamples);
  const finished = status.stage === 'finished' && !status.moving;
  const facts = [
    ['First image', seconds(status.firstImageMs)],
    ['Finished', seconds(status.finishedMs)],
    ['Samples', `${status.samples} of ${level.maxSamples}`],
    ['Graphics', status.gpu],
  ];

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh flex-col lg:h-dvh lg:min-h-[640px]">
        <header className="flex items-center justify-between gap-6 px-4 py-3 sm:px-8">
          <h1 className="text-base font-semibold sm:text-lg">One scene, three levels of realism</h1>
          <LineHoverLink href="https://github.com/Punkachu/RayTracer">View the code</LineHoverLink>
        </header>

        <div className="relative aspect-square w-full bg-black sm:aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1">
          <canvas
            ref={canvas}
            role="img"
            aria-label="A room with a rock, a chrome sphere and a glass gem"
            className="absolute inset-0 size-full cursor-grab object-cover object-[47%_65%] active:cursor-grabbing"
          />
          {showsRays && (
            <RenderToast
              done={finished}
              message={
                status.moving
                  ? 'Tracing starts when you stop'
                  : finished
                    ? `Finished in ${seconds(status.finishedMs)}`
                    : STAGES[status.stage]
              }
              progress={!status.moving && status.stage === 'rendering' ? `${Math.floor(progress * 100)}%` : undefined}
            />
          )}
        </div>

        {/* Fills as the image does, so it always shows real progress. */}
        <div className="h-0.5 bg-line" aria-hidden>
          <div
            className="h-full origin-left bg-lamp transition-transform duration-300 ease-linear"
            style={{ transform: `scaleX(${tracing ? progress : 0})` }}
          />
        </div>

        <section
          aria-label="Realism"
          className="grid gap-x-12 gap-y-6 px-4 py-6 sm:px-8 lg:grid-cols-[1fr_30rem] lg:py-7"
        >
          {status.notice && (
            <p role="alert" className="max-w-[60ch] text-lg text-pretty lg:col-span-2">
              {status.notice}
            </p>
          )}
          {showsRays && (
            <>
              <div className="lg:row-span-2">
                <h2 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
                  <FlipFadeText text={level.name} />
                </h2>
                <p className="mt-2 min-h-[3lh] max-w-[52ch] text-pretty text-muted sm:min-h-[2lh] sm:text-lg">
                  {level.description}
                </p>
              </div>
              <div className="max-lg:order-first">
                <SpotlightNavbar
                  label="Realism level"
                  items={LEVELS}
                  value={level.id}
                  disabled={!tracing}
                  onChange={(id) => {
                    const next = LEVELS.find((candidate) => candidate.id === id)!;
                    setLevel(next);
                    selectLevel.current?.(next);
                  }}
                />
              </div>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                {facts.map(([name, value]) => (
                  <div key={name}>
                    <dt className="text-sm text-muted">{name}</dt>
                    <dd className="tabular-nums">{value || '–'}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <p className="text-sm text-muted lg:col-span-2">
            Drag the image to look around. Path tracing by{' '}
            <LineHoverLink href="https://github.com/gkjohnson/three-gpu-pathtracer">three-gpu-pathtracer</LineHoverLink>,
            interface parts from{' '}
            <LineHoverLink href="https://github.com/Ashutoshx7/VengeanceUI">VengeanceUI</LineHoverLink>.
          </p>
        </section>
      </main>
    </MotionConfig>
  );
}
