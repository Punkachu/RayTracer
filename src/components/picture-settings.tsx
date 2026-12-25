import { isLargeScreen, PICTURE_SIZES, type PictureSize } from '../picture';
import type { Project } from '../project';
import type { useProject } from '../use-project';
import { FOCUS, itemNames, percent, Section, Slider } from './editor';

interface Props extends Pick<ReturnType<typeof useProject>, 'project' | 'edit' | 'endGesture'> {
  selected: string | null;
  size: PictureSize;
  onSize: (size: PictureSize) => void;
}

export function PictureSettings({ project, edit, endGesture, selected, size, onSize }: Props) {
  const { items, lens } = project;
  const names = itemNames(items);
  const sizes = (Object.keys(PICTURE_SIZES) as PictureSize[]).filter((id) => id !== 'print' || isLargeScreen());
  const { width, height } = PICTURE_SIZES[size];
  const editLens = (change: Partial<Project['lens']>, gesture: string | null = null) =>
    edit((current) => ({ ...current, lens: { ...current.lens, ...change } }), gesture);

  return (
    <Section title="Picture" aside={`${width} × ${height}`}>
      <div role="group" aria-label="Picture size" className="grid auto-cols-fr grid-flow-col gap-2">
        {sizes.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={size === id}
            onClick={() => onSize(id)}
            className={`min-h-11 cursor-pointer rounded-lg border border-line text-muted transition-colors hover:text-ink aria-pressed:border-lamp aria-pressed:bg-raised aria-pressed:text-ink ${FOCUS}`}
          >
            {PICTURE_SIZES[id].name}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted">Larger pictures show finer detail and take longer.</p>
      <Slider
        name="Lens blur"
        value={lens.blur}
        min={0}
        max={1}
        step={0.05}
        format={(value) => (value === 0 ? 'Off' : percent(value))}
        onChange={(blur) => editLens(lens.blur === 0 && selected ? { blur, focus: selected } : { blur }, 'lens blur')}
        onDone={endGesture}
      />
      {lens.blur > 0 && (
        <label className="grid grid-cols-[6.5rem_1fr] items-center gap-3">
          <span>Keep sharp</span>
          <select
            className={`h-11 w-full cursor-pointer rounded-lg border border-line bg-raised px-3 ${FOCUS}`}
            value={items.some(({ id }) => id === lens.focus) ? lens.focus! : ''}
            onChange={(event) => editLens({ focus: event.target.value || null })}
          >
            <option value="">Middle of the room</option>
            {items.map(({ id }, i) => (
              <option key={id} value={id}>
                {names[i]}
              </option>
            ))}
          </select>
        </label>
      )}
    </Section>
  );
}
