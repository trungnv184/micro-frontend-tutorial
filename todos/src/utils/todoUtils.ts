export interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

const STORAGE_KEY = 'mfe_todos_items';

// ── Persistence ──────────────────────────────────────────────────────────────

export const loadTodos = (): Todo[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Todo[]) : [];
  } catch {
    return [];
  }
};

export const saveTodos = (todos: Todo[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
};

// ── ID generation ────────────────────────────────────────────────────────────

export const nextId = (todos: Todo[]): number =>
  todos.length === 0 ? 1 : Math.max(...todos.map((t) => t.id)) + 1;
