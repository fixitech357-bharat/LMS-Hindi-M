import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Plus, Trash2, CheckCircle2, Circle, ListTodo } from 'lucide-react';

interface Task {
  _id: string;
  title: string;
  completed: boolean;
  date: string;
}

export const TasksModule: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/tasks`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setTasks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: newTaskTitle })
      });
      if (res.ok) {
        setNewTaskTitle('');
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggle = async (id: string, currentStatus: boolean) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/tasks/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ completed: !currentStatus })
      });
      if (res.ok) fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    const token = localStorage.getItem('token');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '' : 'http://localhost:4000')}/api/v1/tasks/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchTasks();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2 mb-2">
          <ListTodo className="h-5 w-5 text-blue-500" /> Daily Target Checklist
        </h2>
        <p className="text-xs text-slate-500 mb-6">Complete daily self-practice checklists to master language fluencies.</p>

        {/* Add Task Form */}
        <form onSubmit={handleAddTask} className="flex gap-2 mb-6">
          <input
            type="text"
            required
            value={newTaskTitle}
            onChange={e => setNewTaskTitle(e.target.value)}
            placeholder="Add a daily practice target..."
            className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500 font-sans"
          />
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-xs py-2 h-auto shrink-0 gap-1">
            <Plus className="h-4 w-4" /> Add Target
          </Button>
        </form>

        {/* Checklist */}
        {loading && tasks.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">Connecting checklist logs...</p>
        ) : tasks.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-4">No daily targets. Write one above to start!</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.map(task => (
              <div key={task._id} className="py-3 flex items-center justify-between group">
                <button
                  onClick={() => handleToggle(task._id, task.completed)}
                  className="flex items-center gap-3 text-left transition-colors"
                >
                  {task.completed ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-300 hover:text-blue-500 shrink-0" />
                  )}
                  <span className={`text-xs font-sans ${task.completed ? 'line-through text-slate-400 font-medium' : 'text-slate-700 font-semibold'}`}>
                    {task.title}
                  </span>
                </button>

                <button
                  onClick={() => handleDelete(task._id)}
                  className="text-slate-300 hover:text-red-600 transition-colors opacity-0 group-hover:opacity-100 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
