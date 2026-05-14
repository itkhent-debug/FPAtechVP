import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'

type Board = {
  id: string
  title: string
  position: number
}

type Task = {
  id: string
  board_id: string
  title: string
  description: string
  status: string
  created_at: string | null
}

const navItems = [
  { name: 'Home', active: true },
  { name: 'Workspace' },
  { name: 'Models' },
  { name: 'Evals', badge: '10' },
  { name: 'Metrics' },
  { name: 'Members' },
]

const workspaceSections = [
  { title: 'Projects', value: 'Cortex icon set', accent: '#60a5fa' },
  { title: 'Tools', value: 'Neural Studio 3.0', accent: '#34d399' },
  { title: 'Registry', value: 'Model registry', accent: '#facc15' },
]

const defaultBoardColumns = [
  {
    id: 'ongoing',
    title: 'Ongoing',
    cards: [
      { id: '1', board_id: 'ongoing', title: 'Build AI pipeline', description: 'Design workspace boards and automation flows.', status: 'In progress', created_at: null },
      { id: '2', board_id: 'ongoing', title: 'Deploy dataset', description: 'Connect Supabase schema and import records.', status: 'In review', created_at: null },
      { id: '3', board_id: 'ongoing', title: 'Create team dashboard', description: 'Layout with three sidebar panels and cards.', status: 'Ready', created_at: null },
    ],
  },
  {
    id: 'backlog',
    title: 'Backlog',
    cards: [
      { id: '4', board_id: 'backlog', title: 'Add analytics chart', description: 'Visualize progress and metrics by team.', status: 'Planned', created_at: null },
      { id: '5', board_id: 'backlog', title: 'Enable notifications', description: 'Send reminders and webhook updates.', status: 'Planned', created_at: null },
    ],
  },
]

function App() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [boards, setBoards] = useState<Board[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [newTaskDescription, setNewTaskDescription] = useState('')
  const [newTaskBoardId, setNewTaskBoardId] = useState('')
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    const restoreSession = async () => {
      const { data } = await supabase.auth.getSession()
      setUserEmail(data.session?.user?.email ?? null)
    }

    restoreSession()
    void loadBoardData()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setUserEmail(session?.user?.email ?? null)
      if (event === 'SIGNED_IN' && session) {
        void loadBoardData()
      }

      if (event === 'SIGNED_OUT') {
        setBoards([])
        setTasks([])
      }
    })

    return () => {
      authListener.subscription?.unsubscribe()
    }
  }, [])

  const loadBoardData = async () => {
    setRefreshing(true)
    setMessage('')

    const { data: boardData, error: boardError } = await supabase
      .from('boards')
      .select('*')
      .order('position', { ascending: true })

    if (boardError) {
      setMessage(boardError.message)
      setRefreshing(false)
      return
    }

    const { data: taskData, error: taskError } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    if (taskError) {
      setMessage(taskError.message)
      setRefreshing(false)
      return
    }

    const boardsList = (boardData ?? []) as Board[]
    setBoards(boardsList)
    setTasks((taskData ?? []) as Task[])
    if (!newTaskBoardId && boardsList.length > 0) {
      setNewTaskBoardId(boardsList[0].id)
    }
    setRefreshing(false)
  }

  const handleLogin = async () => {
    setLoading(true)
    setMessage('')

    const { error } = await supabase.auth.signInWithOtp({ email })
    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Magic link sent. Check your email.')
    }
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUserEmail(null)
    setMessage('Signed out successfully.')
    setBoards([])
    setTasks([])
  }

  const handleCreateTask = async () => {
    if (!newTaskTitle || !newTaskBoardId) {
      setMessage('Enter a task title and choose a board.')
      return
    }

    setRefreshing(true)
    setMessage('')

    const { error } = await (supabase.from('tasks') as any).insert({
      title: newTaskTitle,
      description: newTaskDescription,
      board_id: newTaskBoardId,
      status: 'Planned',
    })

    if (error) {
      setMessage(error.message)
      setRefreshing(false)
      return
    }

    setNewTaskTitle('')
    setNewTaskDescription('')
    await loadBoardData()
    setMessage('Task added successfully.')
    setRefreshing(false)
  }

  const boardColumns = boards.length > 0
    ? boards.map((board) => ({
        id: board.id,
        title: board.title,
        cards: tasks.filter((task) => task.board_id === board.id),
      }))
    : defaultBoardColumns

  const authSection = useMemo(() => {
    if (userEmail) {
      return (
        <div className="workspace-card">
          <strong>Welcome back</strong>
          <p>Signed in as <span style={{ color: '#93c5fd' }}>{userEmail}</span>.</p>
          <p className="footer-info">Your Monday-style workspace is connected to Supabase.</p>
          <button
            onClick={handleLogout}
            style={{ width: '100%', marginTop: 16, borderRadius: 16, border: 'none', padding: '12px 16px', background: '#ef4444', color: '#fff' }}
          >
            Sign out
          </button>
        </div>
      )
    }

    return (
      <div className="login-card">
        <h2>Sign in</h2>
        <p>Use your email and Supabase magic link to connect.</p>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="action-row">
          <button onClick={handleLogin} disabled={!email || loading}>
            {loading ? 'Sending…' : 'Send magic link'}
          </button>
          <button className="secondary-link" onClick={() => setEmail('')}>
            Clear
          </button>
        </div>
        {message && <p style={{ marginTop: 16, color: '#93c5fd' }}>{message}</p>}
      </div>
    )
  }, [email, loading, message, userEmail])

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div>
          <h2>Workspace</h2>
          <div className="nav-group">
            {navItems.map((item) => (
              <a key={item.name} className={`nav-item${item.active ? ' active' : ''}`}>
                <span className="nav-icon">•</span>
                <span>{item.name}</span>
                {item.badge && <span className="badge">{item.badge}</span>}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h2>Projects</h2>
          <div className="nav-group">
            {workspaceSections.map((section) => (
              <div key={section.title} className="workspace-card" style={{ borderColor: section.accent }}>
                <strong>{section.title}</strong>
                <p>{section.value}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="footer-info">
          <p>Compute</p>
          <div style={{ margin: '12px 0', background: 'rgba(148,163,184,0.1)', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ width: '78%', height: 10, background: '#60a5fa' }} />
          </div>
          <p>7,820 / 10,000 GPU-hr</p>
          <p style={{ marginTop: 12 }}>Resets in 12 days</p>
        </div>
      </aside>

      <section className="content">
        <div className="topbar">
          <div>
            <h1>Workspace dashboard</h1>
            <p>Monday-style layout with workspace controls, boards, and task view.</p>
          </div>
          <div className="badge">Beta</div>
        </div>

        <div className="board-list">
          {boardColumns.map((column) => (
            <div key={column.id} className="board-card">
              <div className="group-title">
                <h3>{column.title}</h3>
                <span className="count">{column.cards.length}</span>
              </div>
              <div className="card-list">
                {column.cards.length > 0 ? (
                  column.cards.map((card) => (
                    <article key={card.id} className="task-card">
                      <h4>{card.title}</h4>
                      <p>{card.description}</p>
                      <div style={{ marginTop: 12 }} className="status-pill">
                        {card.status}
                      </div>
                    </article>
                  ))
                ) : (
                  <p style={{ color: '#94a3b8' }}>No tasks yet for this board.</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="panel">
        <div className="workspace-card">
          <h2>Insights</h2>
          <p>Today’s status, work requests, and project health metrics.</p>
          <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
            <div className="workspace-card" style={{ padding: '16px' }}>
              <strong>Board count</strong>
              <p>{boards.length || defaultBoardColumns.length} boards</p>
            </div>
            <div className="workspace-card" style={{ padding: '16px' }}>
              <strong>Tasks</strong>
              <p>{tasks.length || defaultBoardColumns.reduce((count, board) => count + board.cards.length, 0)} items</p>
            </div>
          </div>
        </div>

        <div className="workspace-card">
          <h2>Quick actions</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            <button
              style={{ width: '100%', border: 'none', borderRadius: 16, padding: '14px 16px', background: '#2563eb', color: '#fff' }}
              onClick={loadBoardData}
              disabled={refreshing}
            >
              {refreshing ? 'Refreshing…' : 'Refresh data'}
            </button>
            {userEmail && (
              <button
                style={{ width: '100%', border: '1px solid rgba(148,163,184,0.2)', borderRadius: 16, padding: '14px 16px', background: 'transparent', color: '#cbd5e1' }}
                onClick={handleCreateTask}
                disabled={refreshing}
              >
                Create task
              </button>
            )}
          </div>
        </div>

        <div className="workspace-card">
          <h2>{userEmail ? 'New task' : 'Auth'}</h2>
          {userEmail ? (
            <div className="login-card" style={{ padding: '20px', margin: 0 }}>
              <div className="form-group">
                <label htmlFor="task-title">Task title</label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="Launch new workspace feature"
                  value={newTaskTitle}
                  onChange={(event) => setNewTaskTitle(event.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="task-desc">Description</label>
                <input
                  id="task-desc"
                  type="text"
                  placeholder="A quick Monday-style board item"
                  value={newTaskDescription}
                  onChange={(event) => setNewTaskDescription(event.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="task-board">Board</label>
                <select
                  id="task-board"
                  value={newTaskBoardId}
                  onChange={(event) => setNewTaskBoardId(event.target.value)}
                  style={{ padding: '12px 14px', borderRadius: 16, border: '1px solid rgba(148,163,184,0.16)', background: 'rgba(15,23,42,0.75)', color: '#e2e8f0' }}
                >
                  {boards.length > 0
                    ? boards.map((board) => (
                        <option key={board.id} value={board.id}>
                          {board.title}
                        </option>
                      ))
                    : defaultBoardColumns.map((board) => (
                        <option key={board.id} value={board.id}>
                          {board.title}
                        </option>
                      ))}
                </select>
              </div>
              <div className="action-row">
                <button onClick={handleCreateTask} disabled={refreshing || !newTaskTitle}>
                  {refreshing ? 'Saving…' : 'Save task'}
                </button>
              </div>
              {message && <p style={{ marginTop: 16, color: '#93c5fd' }}>{message}</p>}
            </div>
          ) : (
            authSection
          )}
        </div>
      </aside>
    </main>
  )
}

export default App
