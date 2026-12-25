import type { ReactNode } from 'react';
import { SHAPE_IDS, shapeName } from '../library';
import {
  BRIGHTNESS,
  copyItem,
  createItem,
  DEFAULT_PROJECT,
  keepInRoom,
  MATERIALS,
  MAX_ITEMS,
  maxSize,
  reach,
  SIZE,
  type Item,
  type MaterialId,
  type Project,
} from '../project';
import type { useProject } from '../use-project';

export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lamp';
export const BUTTON = `min-h-11 cursor-pointer rounded-lg border border-line bg-raised px-4 font-medium transition-colors hover:border-muted disabled:cursor-default disabled:border-line disabled:text-muted/60 ${FOCUS}`;

const thumbnails = import.meta.glob<string>('../thumbnails/*.webp', { eager: true, import: 'default', query: '?url' });

/** "Ball", then "Ball 2" and so on. */
export function itemNames(items: readonly Item[]): string[] {
  const seen = new Map<string, number>();
  return items.map(({ shape }) => {
    const count = (seen.get(shape) ?? 0) + 1;
    seen.set(shape, count);
    return count > 1 ? `${shapeName(shape)} ${count}` : shapeName(shape);
  });
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-3 border-t border-line px-4 py-5 sm:px-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        {aside && <p className="text-sm text-muted">{aside}</p>}
      </div>
      {children}
    </section>
  );
}

interface SliderProps {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
  onDone: () => void;
}

export function Slider({ name, value, min, max, step, format, onChange, onDone }: SliderProps) {
  return (
    <label className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3">
      <span>{name}</span>
      <input
        type="range"
        className={`h-11 w-full cursor-pointer rounded-lg accent-lamp ${FOCUS}`}
        value={value}
        min={min}
        max={max}
        step={step}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        onPointerUp={onDone}
        onKeyUp={onDone}
      />
      <span className="text-right text-sm text-muted tabular-nums">{format(value)}</span>
    </label>
  );
}

function ColorField({ value, onChange, onDone }: { value: string; onChange: (value: string) => void; onDone: () => void }) {
  return (
    <label className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
      <span>Colour</span>
      <input
        type="color"
        className={`h-11 w-full cursor-pointer rounded-lg border border-line bg-raised p-1 ${FOCUS}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onDone}
      />
    </label>
  );
}

const metres = (value: number) => `${value.toFixed(1)} m`;
export const percent = (value: number) => `${Math.round(value * 100)}%`;

interface Props extends Pick<ReturnType<typeof useProject>, 'project' | 'edit' | 'endGesture'> {
  selected: string | null;
  onSelect: (id: string | null) => void;
}

export function Editor({ project, edit, endGesture, selected, onSelect }: Props) {
  const { items, lamp } = project;
  const names = itemNames(items);
  const index = items.findIndex(({ id }) => id === selected);
  const item = items[index];
  const full = items.length >= MAX_ITEMS;

  const append = (added: Item) => {
    edit((current) => ({ ...current, items: [...current.items, added] }));
    onSelect(added.id);
  };
  const editItem = (change: Partial<Item>, gesture: string) => edit(updateItem(item.id, change), `${gesture} ${item.id}`);
  const editLamp = (change: Partial<Project['lamp']>, gesture: string) =>
    edit((current) => ({ ...current, lamp: { ...current.lamp, ...change } }), gesture);

  return (
    <>
      <Section title="Add an object" aside={full ? `The room is full at ${MAX_ITEMS}` : `${items.length} of ${MAX_ITEMS}`}>
        <div className="grid grid-cols-4 gap-2">
          {SHAPE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              disabled={full}
              onClick={() => append(createItem(id, items))}
              className={`cursor-pointer overflow-hidden rounded-lg border border-line bg-raised pb-1.5 text-sm transition-colors hover:border-muted disabled:cursor-default disabled:opacity-50 ${FOCUS}`}
            >
              <img src={thumbnails[`../thumbnails/${id}.webp`]} alt="" width={160} height={120} className="w-full" />
              {shapeName(id)}
            </button>
          ))}
        </div>
      </Section>

      <Section title="In the room">
        {items.length === 0 ? (
          <p className="text-muted">The room is empty. Add an object above to start.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((entry, i) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={entry.id === selected}
                onClick={() => onSelect(entry.id === selected ? null : entry.id)}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 transition-colors hover:border-muted aria-pressed:border-lamp aria-pressed:bg-raised ${FOCUS}`}
              >
                <span className="size-4 rounded-full border border-line" style={{ background: entry.color }} />
                {names[i]}
              </button>
            ))}
          </div>
        )}
        {items.length > 0 && !item && (
          <p className="text-sm text-muted">Select an object here or in the image to change it. Drag it in the image to move it.</p>
        )}
      </Section>

      {item && (
        <Section title={names[index]}>
          <div role="group" aria-label="Material" className="grid grid-cols-4 gap-2">
            {(Object.keys(MATERIALS) as MaterialId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={item.material === id}
                onClick={() =>
                  item.material !== id && edit(updateItem(item.id, { material: id, color: MATERIALS[id].color }))
                }
                className={`min-h-11 cursor-pointer rounded-lg border border-line text-muted transition-colors hover:text-ink aria-pressed:border-lamp aria-pressed:bg-raised aria-pressed:text-ink ${FOCUS}`}
              >
                {MATERIALS[id].name}
              </button>
            ))}
          </div>
          <ColorField value={item.color} onChange={(color) => editItem({ color }, 'color')} onDone={endGesture} />
          <div>
            <Slider
              name="Left, right"
              value={item.x}
              min={-reach(item).side}
              max={reach(item).side}
              step={0.05}
              format={metres}
              onChange={(x) => editItem({ x }, 'x')}
              onDone={endGesture}
            />
            <Slider
              name="Back, front"
              value={item.z}
              min={-reach(item).side}
              max={reach(item).side}
              step={0.05}
              format={metres}
              onChange={(z) => editItem({ z }, 'z')}
              onDone={endGesture}
            />
            <Slider
              name="Height"
              value={item.lift}
              min={0}
              max={reach(item).lift}
              step={0.05}
              format={metres}
              onChange={(lift) => editItem({ lift }, 'lift')}
              onDone={endGesture}
            />
            <Slider
              name="Turn"
              value={item.turn}
              min={0}
              max={359}
              step={1}
              format={(value) => `${Math.round(value)}°`}
              onChange={(turn) => editItem({ turn }, 'turn')}
              onDone={endGesture}
            />
            <Slider
              name="Size"
              value={item.size}
              min={SIZE.min}
              max={maxSize(item.shape)}
              step={0.05}
              format={percent}
              onChange={(size) => editItem({ size }, 'size')}
              onDone={endGesture}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={BUTTON} disabled={full} onClick={() => append(copyItem(item, items))}>
              Copy
            </button>
            <button
              type="button"
              className={BUTTON}
              onClick={() => {
                edit(removeItem(item.id));
                onSelect(null);
              }}
            >
              Delete
            </button>
          </div>
        </Section>
      )}

      <Section title="Lamp">
        <ColorField value={lamp.color} onChange={(color) => editLamp({ color }, 'lamp color')} onDone={endGesture} />
        <Slider
          name="Brightness"
          value={lamp.brightness}
          min={BRIGHTNESS.min}
          max={BRIGHTNESS.max}
          step={0.05}
          format={percent}
          onChange={(brightness) => editLamp({ brightness }, 'lamp brightness')}
          onDone={endGesture}
        />
      </Section>
    </>
  );
}

export const updateItem = (id: string, change: Partial<Item>) => (project: Project): Project => ({
  ...project,
  items: project.items.map((item) => (item.id === id ? keepInRoom({ ...item, ...change }) : item)),
});

export const removeItem = (id: string) => (project: Project): Project => ({
  ...project,
  items: project.items.filter((item) => item.id !== id),
});

export function HistoryButtons({
  undo,
  redo,
  canUndo,
  canRedo,
  edit,
  project,
}: Pick<ReturnType<typeof useProject>, 'undo' | 'redo' | 'canUndo' | 'canRedo' | 'edit' | 'project'>) {
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={BUTTON} disabled={!canUndo} onClick={undo}>
        Undo
      </button>
      <button type="button" className={BUTTON} disabled={!canRedo} onClick={redo}>
        Redo
      </button>
      <button type="button" className={BUTTON} disabled={project === DEFAULT_PROJECT} onClick={() => edit(() => DEFAULT_PROJECT)}>
        Start over
      </button>
    </div>
  );
}
