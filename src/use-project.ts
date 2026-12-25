import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_PROJECT, parseProject, type Project } from './project';

const KEY = 'raytracer.project';
const MAX_UNDO = 100;

export interface History {
  past: Project[];
  present: Project;
  future: Project[];
  /** Changes with the same gesture, such as one drag, are undone together. */
  gesture: string | null;
}

export function change(history: History, next: Project, gesture: string | null): History {
  if (next === history.present) return history;
  if (gesture !== null && gesture === history.gesture) return { ...history, present: next, future: [] };
  return { past: [...history.past, history.present].slice(-MAX_UNDO), present: next, future: [], gesture };
}

export function undo({ past, present, future }: History): History {
  if (!past.length) return { past, present, future, gesture: null };
  return { past: past.slice(0, -1), present: past.at(-1)!, future: [present, ...future], gesture: null };
}

export function redo({ past, present, future }: History): History {
  if (!future.length) return { past, present, future, gesture: null };
  return { past: [...past, present], present: future[0], future: future.slice(1), gesture: null };
}

function load(): Project {
  try {
    return parseProject(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? DEFAULT_PROJECT;
  } catch {
    return DEFAULT_PROJECT; // storage is blocked or damaged
  }
}

export function useProject() {
  const [history, setHistory] = useState<History>(() => ({ past: [], present: load(), future: [], gesture: null }));
  const [saved, setSaved] = useState(true);
  const project = history.present;

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(project));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [project]);

  const edit = useCallback(
    (update: (project: Project) => Project, gesture: string | null = null) =>
      setHistory((history) => change(history, update(history.present), gesture)),
    [],
  );

  return {
    project,
    saved,
    edit,
    /** Makes the next change a separate step to undo. */
    endGesture: useCallback(() => setHistory((history) => ({ ...history, gesture: null })), []),
    undo: useCallback(() => setHistory(undo), []),
    redo: useCallback(() => setHistory(redo), []),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
