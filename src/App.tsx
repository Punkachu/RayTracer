import { MotionConfig } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { BUTTON, Editor, HistoryButtons, itemNames, removeItem, updateItem } from './components/editor';
import { FlipFadeText } from './components/flip-fade-text';
import { LineHoverLink } from './components/line-hover-link';
import { PictureSettings } from './components/picture-settings';
import { RenderToast } from './components/render-toast';
import { SpotlightNavbar } from './components/spotlight-navbar';
import { INITIAL_LEVEL, INITIAL_STATUS, startEngine, type Engine, type Status } from './engine';
import { LEVELS } from './levels';
import { download, loadSize, PICTURE_SIZES, saveSize } from './picture';
import { useProject } from './use-project';

const seconds = (ms: number | null) => (ms === null ? '–' : `${(ms / 1000).toFixed(1)} s`);

const STAGES: Record<Status['stage'], string> = {
  loading: 'Loading the renderer',
  building: 'Building the scene',
  compiling: 'Preparing the graphics chip',
  rendering: 'Tracing light',
  denoising: 'Cleaning up noise',
  finished: 'Finished',
};

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'color';

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<Engine | null>(null);
  const [status, setStatus] = useState(INITIAL_STATUS);
  const [level, setLevel] = useState(INITIAL_LEVEL);
  const [size, setSize] = useState(loadSize);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const history = useProject();
  const { project, edit, undo, redo } = history;

  useEffect(() => {
    void startEngine({
      canvas: canvas.current!,
      marker: marker.current!,
      project,
      size,
      report: (change) => setStatus((current) => ({ ...current, ...change })),
      onSelect: setSelected,
      onDrag: (id, x, z, drag) => edit(updateItem(id, { x, z }), `drag ${drag}`),
    }).then(setEngine);
    // The engine starts once. The effects below keep it up to date.
  }, []);
  useEffect(() => engine?.setProject(project), [engine, project]);
  useEffect(() => engine?.select(selected), [engine, selected, project]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) redo();
        else undo();
      } else if (selected && (key === 'delete' || key === 'backspace')) {
        event.preventDefault();
        edit(removeItem(selected));
        setSelected(null);
      } else if (key === 'escape') setSelected(null);
    };
    addEventListener('keydown', onKeyDown);
    return () => removeEventListener('keydown', onKeyDown);
  }, [selected, edit, undo, redo]);

  const tracing = status.mode === 'tracing';
  const showsRays = status.mode !== 'preview' && status.mode !== 'failed';
  const progress = Math.min(1, status.samples / level.maxSamples);
  const finished = status.stage === 'finished' && !status.moving;
  const savePicture = async () => {
    setSaving(true);
    const picture = await engine?.capture();
    const { width, height } = PICTURE_SIZES[size];
    setSaving(false);
    if (picture) download(picture, `raytracer-${level.id}-${width}x${height}.png`);
  };
  const facts = [
    ['First image', seconds(status.firstImageMs)],
    ['Finished', seconds(status.finishedMs)],
    ['Samples', `${status.samples} of ${level.maxSamples}`],
    ['Graphics', status.gpu],
  ];

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex min-h-dvh flex-col lg:grid lg:h-dvh lg:min-h-[640px] lg:grid-cols-[1fr_24rem] lg:grid-rows-[auto_1fr]">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-8 lg:col-span-2">
          <h1 className="text-base font-semibold sm:text-lg">Build a scene, see it at three levels of realism</h1>
          <LineHoverLink href="https://github.com/Punkachu/RayTracer">View the code</LineHoverLink>
        </header>

        <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col">
          {/* On phones the image stays in view while the controls below it scroll. */}
          <div className="sticky top-0 z-20 flex flex-col lg:static lg:min-h-0 lg:flex-1">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-black sm:aspect-video lg:aspect-auto lg:min-h-0 lg:flex-1">
              <canvas
                ref={canvas}
                role="img"
                aria-label={`A room with ${itemNames(project.items).join(', ') || 'nothing in it'}`}
                className="absolute inset-0 size-full cursor-grab object-cover object-[50%_65%] active:cursor-grabbing"
              />
              <div
                ref={marker}
                hidden
                className="pointer-events-none absolute top-0 left-0 rounded-md border-2 border-lamp outline outline-black/60"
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
          </div>

          <section aria-label="Realism" className="grid gap-x-10 gap-y-5 px-4 py-6 sm:px-8 xl:grid-cols-[1fr_28rem]">
            {status.notice && (
              <p role="alert" className="max-w-[60ch] text-lg text-pretty xl:col-span-2">
                {status.notice}
              </p>
            )}
            {showsRays && (
              <>
                <div className="xl:row-span-2">
                  <p className="text-5xl font-bold tracking-tight xl:text-6xl">
                    <FlipFadeText text={level.name} />
                  </p>
                  <p className="mt-2 min-h-[3lh] max-w-[52ch] text-pretty text-muted sm:min-h-[2lh]">{level.description}</p>
                  <button type="button" className={`${BUTTON} mt-4`} disabled={!finished || saving} onClick={savePicture}>
                    {saving ? 'Saving picture' : 'Download picture'}
                  </button>
                </div>
                <div className="max-xl:order-first">
                  <SpotlightNavbar
                    label="Realism level"
                    items={LEVELS}
                    value={level.id}
                    disabled={!tracing}
                    onChange={(id) => {
                      const next = LEVELS.find((candidate) => candidate.id === id)!;
                      setLevel(next);
                      engine?.setLevel(next);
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
          </section>
        </div>

        <aside aria-label="Scene" className="border-line max-lg:border-t lg:overflow-y-auto lg:border-l">
          {status.mode !== 'failed' && (
            <>
              <div className="grid gap-2 px-4 py-4 sm:px-6">
                <HistoryButtons {...history} />
                <p className="text-sm text-muted">
                  {history.saved
                    ? 'Saved in this browser after every change.'
                    : 'This browser blocks saving, so the scene is lost when you close the page.'}
                </p>
              </div>
              <Editor {...history} selected={selected} onSelect={setSelected} />
              {showsRays && (
                <PictureSettings
                  {...history}
                  selected={selected}
                  size={size}
                  onSize={(next) => {
                    setSize(next);
                    saveSize(next);
                    engine?.setSize(next);
                  }}
                />
              )}
            </>
          )}
          <p className="border-t border-line px-4 py-5 text-sm text-muted sm:px-6">
            Drag beside the objects to look around, and scroll to zoom. Path tracing by{' '}
            <LineHoverLink href="https://github.com/gkjohnson/three-gpu-pathtracer">three-gpu-pathtracer</LineHoverLink>,
            interface parts from{' '}
            <LineHoverLink href="https://github.com/Ashutoshx7/VengeanceUI">VengeanceUI</LineHoverLink>.
          </p>
        </aside>
      </main>
    </MotionConfig>
  );
}
