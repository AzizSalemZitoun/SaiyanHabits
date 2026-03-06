const { useState, useEffect, useRef } = React;

const CATEGORIES = ['Health', 'Discipline', 'Productivity', 'Learning', 'Lifestyle'];

const EXAMPLE_HABITS = [
  { name: 'Wake up at 05:00', category: 'Discipline' },
  { name: 'Gym', category: 'Health' },
  { name: 'Reading / Learning', category: 'Learning' },
  { name: 'Day Planning', category: 'Productivity' },
  { name: 'Project Work', category: 'Productivity' },
  { name: 'Social Media Detox', category: 'Discipline' },
  { name: 'No Alcohol', category: 'Health' },
  { name: 'Cold Shower', category: 'Health' },
  { name: 'Goal Journaling', category: 'Productivity' }
];

function App() {
  const [data, setData] = useState({ habits: [], dailyTracking: [], tasks: [], journal: [] });
  const [currentView, setCurrentView] = useState('dashboard');
  const [showHabitModal, setShowHabitModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [toast, setToast] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [draggedHabit, setDraggedHabit] = useState(null);

  useEffect(() => {
    loadData();
    const hasSeenOnboarding = localStorage.getItem('hasSeenOnboarding');
    if (!hasSeenOnboarding) {
      setShowOnboarding(true);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === 'j') {
        e.preventDefault();
        setCurrentView('journal');
        showToast('Opened Journal', 'success');
      }
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        setShowTaskModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const loadData = async () => {
    const loaded = await window.electronAPI.loadData();
    setData({ journal: [], ...loaded });
  };

  const saveData = async (newData) => {
    await window.electronAPI.saveData(newData);
    setData(newData);
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const addHabit = (habit) => {
    const newHabit = {
      id: Date.now().toString(),
      ...habit,
      active: true,
      createdAt: new Date().toISOString(),
      color: habit.color || getCategoryColor(habit.category)
    };
    saveData({ ...data, habits: [...data.habits, newHabit] });
    showToast('Habit added successfully!', 'success');
  };

  const updateHabit = (id, updates) => {
    const habits = data.habits.map(h => h.id === id ? { ...h, ...updates } : h);
    saveData({ ...data, habits });
  };

  const deleteHabit = (id) => {
    const habits = data.habits.filter(h => h.id !== id);
    saveData({ ...data, habits });
  };

  const getTodayTracking = () => {
    const today = new Date().toISOString().split('T')[0];
    let tracking = data.dailyTracking.find(t => t.date === today);
    if (!tracking) {
      tracking = {
        id: Date.now().toString(),
        date: today,
        sleepHours: 0,
        habitCompletions: {},
        notes: ''
      };
      saveData({ ...data, dailyTracking: [...data.dailyTracking, tracking] });
    }
    return tracking;
  };

  const updateTodayTracking = (updates) => {
    const today = new Date().toISOString().split('T')[0];
    const trackingIndex = data.dailyTracking.findIndex(t => t.date === today);
    let newTracking;
    
    if (trackingIndex >= 0) {
      newTracking = [...data.dailyTracking];
      newTracking[trackingIndex] = { ...newTracking[trackingIndex], ...updates };
    } else {
      newTracking = [...data.dailyTracking, {
        id: Date.now().toString(),
        date: today,
        sleepHours: 0,
        habitCompletions: {},
        notes: '',
        ...updates
      }];
    }
    saveData({ ...data, dailyTracking: newTracking });
  };

  const toggleHabitCompletion = (date, habitId) => {
    const trackingIndex = data.dailyTracking.findIndex(t => t.date === date);
    let newTracking = [...data.dailyTracking];
    
    if (trackingIndex >= 0) {
      const completions = { ...newTracking[trackingIndex].habitCompletions };
      const wasCompleted = completions[habitId];
      completions[habitId] = !completions[habitId];
      newTracking[trackingIndex] = { ...newTracking[trackingIndex], habitCompletions: completions };
      if (!wasCompleted) {
        showToast('Habit completed! 🎉', 'success');
      }
    } else {
      newTracking.push({
        id: Date.now().toString(),
        date,
        sleepHours: 0,
        habitCompletions: { [habitId]: true },
        notes: ''
      });
      showToast('Habit completed! 🎉', 'success');
    }
    saveData({ ...data, dailyTracking: newTracking });
  };

  const addTask = (task) => {
    const newTask = {
      id: Date.now().toString(),
      ...task,
      status: 'pending'
    };
    saveData({ ...data, tasks: [...data.tasks, newTask] });
  };

  const toggleTaskStatus = (id) => {
    const tasks = data.tasks.map(t => 
      t.id === id ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } : t
    );
    saveData({ ...data, tasks });
  };

  const deleteTask = (id) => {
    const tasks = data.tasks.filter(t => t.id !== id);
    saveData({ ...data, tasks });
  };

  const saveJournalEntry = (date, content) => {
    const existingIndex = data.journal.findIndex(j => j.date === date);
    let newJournal = [...data.journal];
    
    if (existingIndex >= 0) {
      newJournal[existingIndex] = { date, content, updatedAt: new Date().toISOString() };
    } else {
      newJournal.push({ date, content, updatedAt: new Date().toISOString() });
    }
    saveData({ ...data, journal: newJournal });
    showToast('Journal entry saved', 'success');
  };

  const reorderHabits = (fromIndex, toIndex) => {
    const newHabits = [...data.habits];
    const [moved] = newHabits.splice(fromIndex, 1);
    newHabits.splice(toIndex, 0, moved);
    saveData({ ...data, habits: newHabits });
  };

  const loadSampleData = () => {
    const sampleHabits = EXAMPLE_HABITS.map((h, i) => ({
      id: Date.now().toString() + i,
      ...h,
      active: true,
      createdAt: new Date().toISOString(),
      color: getCategoryColor(h.category)
    }));
    saveData({ ...data, habits: sampleHabits });
    setShowOnboarding(false);
    localStorage.setItem('hasSeenOnboarding', 'true');
    showToast('Sample habits loaded!', 'success');
  };

  return (
    <div className="app">
      <div className="sidebar">
        <div className="logo">HabitFlow</div>
        <div className="nav">
          <button className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentView('dashboard')}>
            <span className="nav-icon">📊</span> Dashboard
          </button>
          <button className={`nav-btn ${currentView === 'habits' ? 'active' : ''}`} onClick={() => setCurrentView('habits')}>
            <span className="nav-icon">✅</span> Habits
          </button>
          <button className={`nav-btn ${currentView === 'tracking' ? 'active' : ''}`} onClick={() => setCurrentView('tracking')}>
            <span className="nav-icon">📅</span> Daily Tracking
          </button>
          <button className={`nav-btn ${currentView === 'tasks' ? 'active' : ''}`} onClick={() => setCurrentView('tasks')}>
            <span className="nav-icon">📝</span> Tasks
          </button>
          <button className={`nav-btn ${currentView === 'journal' ? 'active' : ''}`} onClick={() => setCurrentView('journal')}>
            <span className="nav-icon">📖</span> Journal
          </button>
        </div>
      </div>

      <div className="main-content">
        {currentView === 'dashboard' && <Dashboard data={data} toggleHabitCompletion={toggleHabitCompletion} updateTodayTracking={updateTodayTracking} toggleTaskStatus={toggleTaskStatus} addTask={addTask} setShowTaskModal={setShowTaskModal} />}
        {currentView === 'habits' && <HabitsView data={data} addHabit={addHabit} updateHabit={updateHabit} deleteHabit={deleteHabit} setShowHabitModal={setShowHabitModal} showHabitModal={showHabitModal} editingHabit={editingHabit} setEditingHabit={setEditingHabit} reorderHabits={reorderHabits} draggedHabit={draggedHabit} setDraggedHabit={setDraggedHabit} />}
        {currentView === 'tracking' && <TrackingView data={data} toggleHabitCompletion={toggleHabitCompletion} />}
        {currentView === 'tasks' && <TasksView data={data} addTask={addTask} toggleTaskStatus={toggleTaskStatus} deleteTask={deleteTask} showTaskModal={showTaskModal} setShowTaskModal={setShowTaskModal} />}
        {currentView === 'journal' && <JournalView data={data} saveJournalEntry={saveJournalEntry} />}
      </div>

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-icon">{toast.type === 'success' ? '✓' : '⚠'}</span>
          <span className="toast-message">{toast.message}</span>
        </div>
      )}

      {showOnboarding && (
        <div className="onboarding-overlay">
          <div className="onboarding-content">
            <h1 className="onboarding-title">Welcome to HabitFlow! 🎉</h1>
            <p className="onboarding-text">
              Track your habits, manage tasks, and journal your journey to productivity.
              Get started by loading sample habits or create your own.
            </p>
            <div className="onboarding-actions">
              <button className="btn btn-secondary" onClick={() => { setShowOnboarding(false); localStorage.setItem('hasSeenOnboarding', 'true'); }}>
                Start Fresh
              </button>
              <button className="btn" onClick={loadSampleData}>
                Load Sample Habits
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getCategoryColor(category) {
  const colors = {
    'Health': '#ec4899',
    'Discipline': '#8b5cf6',
    'Productivity': '#3b82f6',
    'Learning': '#10b981',
    'Lifestyle': '#f59e0b'
  };
  return colors[category] || '#3b82f6';
}

function Dashboard({ data, toggleHabitCompletion, updateTodayTracking, toggleTaskStatus, addTask, setShowTaskModal }) {
  const today = new Date().toISOString().split('T')[0];
  const todayTracking = data.dailyTracking.find(t => t.date === today) || { habitCompletions: {}, sleepHours: 0, notes: '' };
  const activeHabits = data.habits.filter(h => h.active);
  const completedCount = Object.values(todayTracking.habitCompletions).filter(Boolean).length;
  const progress = activeHabits.length > 0 ? Math.round((completedCount / activeHabits.length) * 100) : 0;
  const todayTasks = data.tasks.filter(t => t.date === today);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

  const weeklyStats = last7Days.map(date => {
    const tracking = data.dailyTracking.find(t => t.date === date);
    const completed = tracking ? Object.values(tracking.habitCompletions).filter(Boolean).length : 0;
    return { date, completed };
  });

  const prevWeekTotal = weeklyStats.slice(0, 3).reduce((sum, day) => sum + day.completed, 0);
  const currentWeekTotal = weeklyStats.slice(4).reduce((sum, day) => sum + day.completed, 0);
  const weekTotal = weeklyStats.reduce((sum, day) => sum + day.completed, 0);
  const weekTrend = currentWeekTotal > prevWeekTotal ? 'up' : currentWeekTotal < prevWeekTotal ? 'down' : 'neutral';
  
  const weekTasksCompleted = data.tasks.filter(t => last7Days.includes(t.date) && t.status === 'completed').length;
  const avgSleep = data.dailyTracking.length > 0 
    ? (data.dailyTracking.reduce((sum, t) => sum + (t.sleepHours || 0), 0) / data.dailyTracking.length).toFixed(1)
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Track your daily progress and productivity</p>
      </div>
      
      <div className="dashboard">
        <div className="card hero-card">
          <h2 className="card-title">🎯 Today's Progress</h2>
          <ProgressCircle progress={progress} />
          <div style={{ textAlign: 'center', marginTop: 'var(--spacing-md)', color: 'var(--color-text-tertiary)', fontSize: '14px' }}>
            {completedCount} / {activeHabits.length} habits completed
          </div>
        </div>

        <div className="card stats-sidebar">
          <h2 className="card-title">📊 Quick Stats</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">
                {progress}%
                {weekTrend === 'up' && <span className="stat-trend up">↑</span>}
                {weekTrend === 'down' && <span className="stat-trend down">↓</span>}
              </div>
              <div className="stat-label">Completion Rate</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{avgSleep}h</div>
              <div className="stat-label">Avg Sleep</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{weekTotal}</div>
              <div className="stat-label">Week Total</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{weekTasksCompleted}</div>
              <div className="stat-label">Tasks Done</div>
            </div>
          </div>
        </div>

      <div className="card full-width">
        <h2 className="card-title">Monthly Habit Grid</h2>
        <MonthlyGrid data={data} toggleHabitCompletion={toggleHabitCompletion} />
      </div>

      <div className="card">
        <h2 className="card-title">Weekly Summary</h2>
        <div className="chart-container">
          <div className="bar-chart">
            {weeklyStats.map(day => (
              <div key={day.date} className="bar" style={{ height: `${(day.completed / (activeHabits.length || 1)) * 100}%` }}>
                <span className="bar-value">{day.completed}</span>
                <span className="bar-label">{new Date(day.date).getDate()}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="stats-grid" style={{ marginTop: '40px' }}>
          <div className="stat-card">
            <div className="stat-value">{weekTotal}</div>
            <div className="stat-label">Habits This Week</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{weekTasksCompleted}</div>
            <div className="stat-label">Tasks Completed</div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Today's Tasks</h2>
        <div className="task-list">
          {todayTasks.length === 0 ? (
            <div className="empty-state">No tasks for today</div>
          ) : (
            todayTasks.map(task => (
              <div key={task.id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                <input 
                  type="checkbox" 
                  className="checkbox"
                  checked={task.status === 'completed'}
                  onChange={() => toggleTaskStatus(task.id)}
                />
                <span className="task-title">{task.title}</span>
              </div>
            ))
          )}
        </div>
        <button className="btn" style={{ marginTop: '15px', width: '100%' }} onClick={() => setShowTaskModal(true)}>Add Task</button>
      </div>

      <div className="card">
        <h2 className="card-title">Analytics</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{progress}%</div>
            <div className="stat-label">Today's Completion</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{avgSleep}h</div>
            <div className="stat-label">Avg Sleep</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{activeHabits.length}</div>
            <div className="stat-label">Active Habits</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{data.tasks.filter(t => t.status === 'completed').length}</div>
            <div className="stat-label">Total Tasks Done</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProgressCircle({ progress }) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="progress-circle">
      <svg width="150" height="150">
        <circle className="progress-bg" cx="75" cy="75" r={radius} />
        <circle 
          className="progress-bar" 
          cx="75" 
          cy="75" 
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="progress-text">{progress}%</div>
    </div>
  );
}

function MonthlyGrid({ data, toggleHabitCompletion }) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const activeHabits = data.habits.filter(h => h.active);

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month, i + 1);
    return d.toISOString().split('T')[0];
  });

  return (
    <div className="grid-container">
      <div className="habit-grid">
        <div className="grid-row">
          <div className="grid-cell grid-header grid-cell-habit">Habit</div>
          {days.map((date, i) => (
            <div key={date} className="grid-cell grid-header">{i + 1}</div>
          ))}
        </div>
        {activeHabits.map(habit => (
          <div key={habit.id} className="grid-row">
            <div className="grid-cell grid-cell-habit">{habit.name}</div>
            {days.map(date => {
              const tracking = data.dailyTracking.find(t => t.date === date);
              const completed = tracking?.habitCompletions[habit.id] || false;
              return (
                <div key={date} className="grid-cell">
                  <input 
                    type="checkbox" 
                    className="grid-checkbox"
                    checked={completed}
                    onChange={() => toggleHabitCompletion(date, habit.id)}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function HabitsView({ data, addHabit, updateHabit, deleteHabit, setShowHabitModal, showHabitModal, editingHabit, setEditingHabit }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600' }}>Manage Habits</h2>
        <button className="btn" onClick={() => { setEditingHabit(null); setShowHabitModal(true); }}>Add Habit</button>
      </div>
      
      <div className="card">
        <div className="habit-list">
          {data.habits.length === 0 ? (
            <div className="empty-state">No habits yet. Click "Add Habit" to get started.</div>
          ) : (
            data.habits.map(habit => (
              <div key={habit.id} className="habit-item">
                <span className="habit-name">{habit.name}</span>
                <span className="habit-category">{habit.category}</span>
                <span style={{ fontSize: '12px', color: habit.active ? '#10b981' : '#666' }}>
                  {habit.active ? 'Active' : 'Inactive'}
                </span>
                <div className="habit-actions">
                  <button 
                    className="btn btn-small btn-secondary" 
                    onClick={() => updateHabit(habit.id, { active: !habit.active })}
                  >
                    {habit.active ? 'Disable' : 'Enable'}
                  </button>
                  <button 
                    className="btn btn-small btn-secondary" 
                    onClick={() => { setEditingHabit(habit); setShowHabitModal(true); }}
                  >
                    Edit
                  </button>
                  <button 
                    className="btn btn-small btn-danger" 
                    onClick={() => deleteHabit(habit.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showHabitModal && (
        <HabitModal 
          habit={editingHabit}
          onSave={(habit) => {
            if (editingHabit) {
              updateHabit(editingHabit.id, habit);
            } else {
              addHabit(habit);
            }
            setShowHabitModal(false);
            setEditingHabit(null);
          }}
          onClose={() => { setShowHabitModal(false); setEditingHabit(null); }}
        />
      )}
    </div>
  );
}

function HabitModal({ habit, onSave, onClose }) {
  const [name, setName] = useState(habit?.name || '');
  const [category, setCategory] = useState(habit?.category || CATEGORIES[0]);

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-header">{habit ? 'Edit Habit' : 'Add Habit'}</h2>
        <div className="input-group">
          <label>Habit Name</label>
          <input 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Morning Exercise"
          />
        </div>
        <div className="input-group">
          <label>Category</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={() => name && onSave({ name, category })}>Save</button>
        </div>
      </div>
    </div>
  );
}

function TrackingView({ data, toggleHabitCompletion }) {
  return (
    <div>
      <h2 style={{ fontSize: '24px', fontWeight: '600', marginBottom: '20px' }}>Daily Tracking</h2>
      <div className="card">
        <h3 className="card-title">Monthly Overview</h3>
        <MonthlyGrid data={data} toggleHabitCompletion={toggleHabitCompletion} />
      </div>
    </div>
  );
}

function TasksView({ data, addTask, toggleTaskStatus, deleteTask, showTaskModal, setShowTaskModal }) {
  const [filter, setFilter] = useState('all');
  
  const filteredTasks = data.tasks.filter(task => {
    if (filter === 'completed') return task.status === 'completed';
    if (filter === 'pending') return task.status === 'pending';
    if (filter === 'today') return task.date === new Date().toISOString().split('T')[0];
    return true;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: '600' }}>Tasks</h2>
        <button className="btn" onClick={() => setShowTaskModal(true)}>Add Task</button>
      </div>

      <div className="card">
        <div className="filter-tabs">
          <button className={`filter-tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>All</button>
          <button className={`filter-tab ${filter === 'today' ? 'active' : ''}`} onClick={() => setFilter('today')}>Today</button>
          <button className={`filter-tab ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>Pending</button>
          <button className={`filter-tab ${filter === 'completed' ? 'active' : ''}`} onClick={() => setFilter('completed')}>Completed</button>
        </div>

        <div className="task-list">
          {filteredTasks.length === 0 ? (
            <div className="empty-state">No tasks found</div>
          ) : (
            filteredTasks.map(task => (
              <div key={task.id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                <input 
                  type="checkbox" 
                  className="checkbox"
                  checked={task.status === 'completed'}
                  onChange={() => toggleTaskStatus(task.id)}
                />
                <div style={{ flex: 1 }}>
                  <div className="task-title">{task.title}</div>
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                    {task.date} {task.category && `• ${task.category}`}
                  </div>
                </div>
                <button className="btn btn-small btn-danger" onClick={() => deleteTask(task.id)}>Delete</button>
              </div>
            ))
          )}
        </div>
      </div>

      {showTaskModal && (
        <TaskModal 
          onSave={(task) => {
            addTask(task);
            setShowTaskModal(false);
          }}
          onClose={() => setShowTaskModal(false)}
        />
      )}
    </div>
  );
}

function TaskModal({ onSave, onClose }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('');

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-header">Add Task</h2>
        <div className="input-group">
          <label>Task Title</label>
          <input 
            type="text" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complete project report"
          />
        </div>
        <div className="input-group">
          <label>Date</label>
          <input 
            type="date" 
            value={date} 
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="input-group">
          <label>Category (optional)</label>
          <input 
            type="text" 
            value={category} 
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g., Work, Personal"
          />
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={() => title && onSave({ title, date, category })}>Add Task</button>
        </div>
      </div>
    </div>
  );
}

function JournalView({ data, saveJournalEntry }) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [content, setContent] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const entry = data.journal.find(j => j.date === selectedDate);
    setContent(entry?.content || '');
    setSaved(false);
  }, [selectedDate, data.journal]);

  const handleSave = () => {
    saveJournalEntry(selectedDate, content);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const sortedEntries = [...data.journal].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '20px' }}>
      <div className="card" style={{ height: 'fit-content' }}>
        <h2 className="card-title">Journal Entries</h2>
        <div className="input-group">
          <label>Select Date</label>
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
        <div style={{ marginTop: '20px' }}>
          <div style={{ fontSize: '12px', color: '#888', marginBottom: '10px', textTransform: 'uppercase' }}>History</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '500px', overflowY: 'auto' }}>
            {sortedEntries.length === 0 ? (
              <div className="empty-state" style={{ padding: '20px' }}>No entries yet</div>
            ) : (
              sortedEntries.map(entry => (
                <div 
                  key={entry.date}
                  onClick={() => setSelectedDate(entry.date)}
                  style={{
                    padding: '10px',
                    background: entry.date === selectedDate ? '#2563eb' : '#0f0f0f',
                    border: '1px solid #2a2a2a',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>
                    {new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>
                    {entry.content.substring(0, 50)}{entry.content.length > 50 ? '...' : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </h2>
          <button className="btn" onClick={handleSave}>
            {saved ? '✓ Saved' : 'Save Entry'}
          </button>
        </div>
        <textarea 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write about your day, thoughts, goals, reflections..."
          style={{
            width: '100%',
            minHeight: '500px',
            padding: '15px',
            background: '#0f0f0f',
            border: '1px solid #2a2a2a',
            borderRadius: '6px',
            color: '#e0e0e0',
            fontSize: '15px',
            lineHeight: '1.6',
            resize: 'vertical',
            fontFamily: 'inherit'
          }}
        />
        {data.journal.find(j => j.date === selectedDate)?.updatedAt && (
          <div style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>
            Last updated: {new Date(data.journal.find(j => j.date === selectedDate).updatedAt).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));
