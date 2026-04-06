import {
  useState,
  useEffect,
  useCallback,
  ChangeEvent,
  KeyboardEvent,
  FC,
} from 'react';
import { loadTodos, saveTodos, nextId } from './utils/todoUtils';
import type { Todo } from './utils/todoUtils';
import './styles.css';

const App: FC = () => {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    saveTodos(todos);
  }, [todos]);

  const handleAdd = useCallback(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setTodos((prev) => [
      ...prev,
      { id: nextId(prev), text: trimmed, completed: false },
    ]);
    setInputValue('');
  }, [inputValue]);

  const handleToggle = useCallback((id: number) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  }, []);

  const handleDelete = useCallback((id: number) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleClearCompleted = useCallback(() => {
    setTodos((prev) => prev.filter((t) => !t.completed));
  }, []);

  const handleInputChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') handleAdd();
    },
    [handleAdd],
  );

  const activeTodos = todos.filter((t) => !t.completed);
  const completedTodos = todos.filter((t) => t.completed);

  return (
    <div className='todos'>
      <h2>Todos</h2>

      <div className='todos-input-row'>
        <input
          type='text'
          className='todos-input'
          placeholder='Add a new todo...'
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        <button className='todos-add-btn' onClick={handleAdd}>
          Add
        </button>
      </div>

      {todos.length === 0 ? (
        <p className='todos-empty'>No todos yet. Add one above!</p>
      ) : (
        <>
          <ul className='todos-list'>
            {activeTodos.map((todo) => (
              <li key={todo.id} className='todos-item'>
                <label className='todos-label'>
                  <input
                    type='checkbox'
                    checked={todo.completed}
                    onChange={() => handleToggle(todo.id)}
                  />
                  <span className='todos-text'>{todo.text}</span>
                </label>
                <button
                  className='todos-delete-btn'
                  onClick={() => handleDelete(todo.id)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>

          {completedTodos.length > 0 && (
            <div className='todos-completed-section'>
              <h3 className='todos-section-heading'>Completed</h3>
              <ul className='todos-list'>
                {completedTodos.map((todo) => (
                  <li
                    key={todo.id}
                    className='todos-item todos-item--completed'
                  >
                    <label className='todos-label'>
                      <input
                        type='checkbox'
                        checked={todo.completed}
                        onChange={() => handleToggle(todo.id)}
                      />
                      <span className='todos-text'>{todo.text}</span>
                    </label>
                    <button
                      className='todos-delete-btn'
                      onClick={() => handleDelete(todo.id)}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
              <button
                className='todos-clear-btn'
                onClick={handleClearCompleted}
              >
                Clear completed ({completedTodos.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default App;
