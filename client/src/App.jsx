import { useEffect, useMemo, useState } from 'react';

const API = 'http://localhost:5000/api';
const getToken = () => localStorage.getItem('taskflow_token');
async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data;
}
const emptyForm = { title: '', description: '', priority: 'Medium', dueDate: '' };

export default function App() {
  const [token, setToken] = useState(getToken());
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [page, setPage] = useState('tasks');
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadTasks() {
    const params = new URLSearchParams();
    if (status !== 'all') params.set('status', status);
    if (priority !== 'all') params.set('priority', priority);
    if (search.trim()) params.set('search', search.trim());
    const data = await request(`/tasks?${params.toString()}`);
    setTasks(data.tasks);
  }
  useEffect(() => {
    if (!token) return;
    request('/auth/me').then(data => setUser(data.user)).catch(() => logout());
  }, [token]);
  useEffect(() => {
    if (token && user) loadTasks().catch(e => setError(e.message));
  }, [token, user, status, priority, search]);

  function logout() {
    localStorage.removeItem('taskflow_token');
    setToken(null); setUser(null); setTasks([]); setPage('tasks');
  }
  async function submitAuth(e) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
      const data = await request(endpoint, { method: 'POST', body: JSON.stringify(authForm) });
      localStorage.setItem('taskflow_token', data.token);
      setToken(data.token); setUser(data.user); setMessage(`Welcome, ${data.user.name}!`);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function submitTask(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      const payload = { ...form, dueDate: form.dueDate || null };
      if (editingId) await request(`/tasks/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await request('/tasks', { method: 'POST', body: JSON.stringify(payload) });
      setForm(emptyForm); setEditingId(null); await loadTasks(); setMessage(editingId ? 'Task updated.' : 'Task added.');
    } catch (e) { setError(e.message); }
  }
  function startEdit(task) {
    setEditingId(task._id);
    setForm({ title: task.title, description: task.description || '', priority: task.priority, dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function deleteTask(id) {
    if (!window.confirm('Delete this task?')) return;
    try { await request(`/tasks/${id}`, { method: 'DELETE' }); await loadTasks(); setMessage('Task deleted.'); }
    catch (e) { setError(e.message); }
  }
  async function toggleTask(id) {
    try { await request(`/tasks/${id}/toggle`, { method: 'PATCH' }); await loadTasks(); }
    catch (e) { setError(e.message); }
  }
  async function changePassword(e) {
    e.preventDefault(); setError(''); setMessage('');
    try {
      const data = await request('/auth/change-password', { method: 'PUT', body: JSON.stringify(passwordForm) });
      setMessage(data.message); setPasswordForm({ currentPassword: '', newPassword: '' }); logout();
    } catch (e) { setError(e.message); }
  }

  const counts = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return {
      total: tasks.length,
      completed: tasks.filter(t => t.completed).length,
      pending: tasks.filter(t => !t.completed).length,
      overdue: tasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < today).length
    };
  }, [tasks]);

  if (!token || !user) return <main className="auth-wrap"><section className="auth-card">
    <div className="brand-mark">T</div><p className="eyebrow">YOUR PERSONAL WORKSPACE</p><h1>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
    <p className="muted">Plan your day. Focus on what matters.</p>
    {error && <div className="alert error">{error}</div>}
    <form onSubmit={submitAuth} className="stack">
      {authMode === 'register' && <label>Full name<input required value={authForm.name} onChange={e => setAuthForm({ ...authForm, name: e.target.value })} placeholder="Your name" /></label>}
      <label>Email address<input type="email" required value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} placeholder="you@example.com" /></label>
      <label>Password<input type="password" required minLength="8" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} placeholder="At least 8 characters" /></label>
      <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Sign in' : 'Create account'}</button>
    </form>
    <p className="switch-auth">{authMode === 'login' ? "New to TaskFlow?" : 'Already have an account?'} <button className="link" onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setError(''); }}> {authMode === 'login' ? 'Create account' : 'Sign in'}</button></p>
  </section></main>;

  return <div className="layout">
    <aside className="sidebar"><div className="brand"><span className="brand-mark small">T</span> TaskFlow</div>
      <p className="nav-label">WORKSPACE</p>
      <button className={`nav-item ${page === 'tasks' ? 'active' : ''}`} onClick={() => setPage('tasks')}>▦ <span>My Tasks</span></button>
      <button className={`nav-item ${page === 'profile' ? 'active' : ''}`} onClick={() => setPage('profile')}>◎ <span>Profile & Settings</span></button>
      <div className="sidebar-bottom"><div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div><div className="user-mini"><b>{user.name}</b><small>{user.email}</small></div><button className="logout" onClick={logout} title="Sign out">↪</button></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><p className="eyebrow">PERSONAL WORKSPACE</p><h1>{page === 'tasks' ? 'My Tasks' : 'Profile & Settings'}</h1></div><span className="today">{new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span></header>
      {error && <div className="alert error">{error}</div>}{message && <div className="alert success">{message}</div>}
      {page === 'tasks' ? <>
        <section className="stats">
          <div className="stat-card"><span>Total tasks</span><strong>{counts.total}</strong><small>In your workspace</small></div>
          <div className="stat-card"><span>Pending</span><strong>{counts.pending}</strong><small>Still to do</small></div>
          <div className="stat-card"><span>Completed</span><strong>{counts.completed}</strong><small>Great progress</small></div>
          <div className="stat-card"><span>Overdue</span><strong>{counts.overdue}</strong><small>Past due date</small></div>
        </section>
        <section className="panel">
          <div className="panel-heading"><div><p className="eyebrow">STAY ON TRACK</p><h2>{editingId ? 'Update task' : 'Add a new task'}</h2></div></div>
          <form className="task-form" onSubmit={submitTask}>
            <label>Task title<input required maxLength="120" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Finish React assignment" /></label>
            <label>Description<textarea maxLength="1000" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Add a few details (optional)" /></label>
            <div className="form-row"><label>Priority<select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Due date<input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} /></label></div>
            <div className="actions"><button className="primary">{editingId ? 'Save changes' : '+ Add task'}</button>{editingId && <button type="button" className="secondary" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel</button>}</div>
          </form>
        </section>
        <section className="task-section">
          <div className="task-toolbar"><div><p className="eyebrow">YOUR LIST</p><h2>Tasks <span className="count">{tasks.length}</span></h2></div>
            <div className="filters"><input aria-label="Search tasks" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…" /><select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All status</option><option value="pending">Pending</option><option value="completed">Completed</option></select><select value={priority} onChange={e => setPriority(e.target.value)}><option value="all">All priority</option><option>High</option><option>Medium</option><option>Low</option></select></div>
          </div>
          <div className="task-list">{tasks.length === 0 ? <div className="empty"><div>✦</div><h3>No tasks found</h3><p>Add a task above or adjust your filters.</p></div> : tasks.map(task => {
            const overdue = !task.completed && task.dueDate && new Date(task.dueDate) < new Date(new Date().setHours(0,0,0,0));
            return <article className={`task-card ${task.completed ? 'is-done' : ''}`} key={task._id}>
              <button className={`check ${task.completed ? 'checked' : ''}`} onClick={() => toggleTask(task._id)} aria-label="Toggle completed">{task.completed ? '✓' : ''}</button>
              <div className="task-content"><h3>{task.title}</h3>{task.description && <p>{task.description}</p>}<div className="meta"><span className={`priority ${task.priority.toLowerCase()}`}>{task.priority}</span>{task.dueDate && <span className={overdue ? 'overdue' : 'due'}>Due {new Date(task.dueDate).toLocaleDateString()}</span>}{overdue && <span className="overdue-tag">Overdue</span>}</div></div>
              <div className="task-actions"><button className="icon-btn" onClick={() => startEdit(task)} title="Edit task">✎</button><button className="icon-btn danger" onClick={() => deleteTask(task._id)} title="Delete task">×</button></div>
            </article>;
          })}</div>
        </section>
      </> : <section className="panel profile-panel"><p className="eyebrow">ACCOUNT</p><h2>Your profile</h2><div className="profile-row"><div className="avatar large">{user.name.slice(0,1).toUpperCase()}</div><div><h3>{user.name}</h3><p className="muted">{user.email}</p></div></div><div className="divider"></div><h3>Change password</h3><form className="stack narrow" onSubmit={changePassword}><label>Current password<input type="password" required value={passwordForm.currentPassword} onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} /></label><label>New password<input type="password" minLength="8" required value={passwordForm.newPassword} onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} /></label><button className="primary">Update password</button></form></section>}
      <footer>TaskFlow <span>·</span> Make today count.</footer>
    </main>
  </div>;
}