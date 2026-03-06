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

function App() {
  const [data, setData] = useState({ habits: [], dailyTracking: [], tasks: [], journal: [], gamification: { powerLevel: 0, achievements: [], selectedCharacter: 'goku', lastTransformation: 'base' } });
  const [currentView, setCurrentView] = useState('dashboard');
  const [showHabitModal, setShowHabitModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [toast, setToast] = useState(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [draggedHabit, setDraggedHabit] = useState(null);
  const [showTransformation, setShowTransformation] = useState(null);
  const [powerLevel, setPowerLevel] = useState(0);
  const [currentTransformation, setCurrentTransformation] = useState(null);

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
    const fullData = { 
      journal: [], 
      gamification: { powerLevel: 0, achievements: [], selectedCharacter: 'goku', lastTransformation: 'base' },
      ...loaded 
    };
    setData(fullData);
    updatePowerLevel(fullData);
  };

  const updatePowerLevel = (dataToCalc) => {
    const power = window.calculatePowerLevel(dataToCalc);
    const transformation = window.getCurrentTransformation(power);
    const oldTransformation = currentTransformation;
    
    setPowerLevel(power);
    setCurrentTransformation(transformation);
    
    // Check for level up
    if (oldTransformation && transformation.id !== oldTransformation.id && 
        window.TRANSFORMATIONS.findIndex(t => t.id === transformation.id) > 
        window.TRANSFORMATIONS.findIndex(t => t.id === oldTransformation.id)) {
      setShowTransformation(transformation);
      setTimeout(() => setShowTransformation(null), 4000);
    }
    
    // Check achievements
    const newAchievements = window.checkAchievements(dataToCalc, dataToCalc.gamification.achievements);
    if (newAchievements.length > 0) {
      newAchievements.forEach(achievement => {
        showToast(`Achievement Unlocked: ${achievement.name}! ${achievement.icon}`, 'success');
      });
      const updatedData = {
        ...dataToCalc,
        gamification: {
          ...dataToCalc.gamification,
          achievements: [...dataToCalc.gamification.achievements, ...newAchievements],
          powerLevel: power,
          lastTransformation: transformation.id
        }
      };
      window.electronAPI.saveData(updatedData);
      setData(updatedData);
    }
  };

  const saveData = async (newData) => {
    await window.electronAPI.saveData(newData);
    setData(newData);
    updatePowerLevel(newData);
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
      color: habit.color || getCategoryColor(habit.category),
      emoji: habit.emoji || '✅'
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
      const currentState = completions[habitId];
      
      // 3-state cycle: undefined -> true -> false -> undefined
      if (currentState === undefined) {
        completions[habitId] = true; // Mark as done
        showToast('Habit completed! 🎉', 'success');
      } else if (currentState === true) {
        completions[habitId] = false; // Mark as not done (deduct points)
      } else {
        delete completions[habitId]; // Back to neutral (no effect)
      }
      
      newTracking[trackingIndex] = { ...newTracking[trackingIndex], habitCompletions: completions };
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
      color: getCategoryColor(h.category),
      emoji: ['⏰', '💪', '📚', '📋', '💼', '📵', '🚫', '🚿', '📝'][i]
    }));
    const newData = { 
      ...data, 
      habits: sampleHabits,
      gamification: {
        ...data.gamification,
        selectedCharacter: data.gamification.selectedCharacter || 'goku'
      }
    };
    saveData(newData);
    setShowOnboarding(false);
    localStorage.setItem('hasSeenOnboarding', 'true');
    showToast('Sample habits loaded!', 'success');
  };

  const resetAllData = () => {
    if (confirm('Are you sure you want to reset ALL data? This cannot be undone!')) {
      const emptyData = { 
        habits: [], 
        dailyTracking: [], 
        tasks: [], 
        journal: [],
        gamification: {
          powerLevel: 0,
          achievements: [],
          selectedCharacter: data.gamification.selectedCharacter || 'goku',
          lastTransformation: 'base'
        }
      };
      saveData(emptyData);
      showToast('All data has been reset', 'success');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  return (
    <div className="app">
      <div className="sidebar">
        <div className="logo">HabitFlow</div>
        
        <PowerLevelWidget powerLevel={powerLevel} transformation={currentTransformation} character={data.gamification.selectedCharacter} />
        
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
          <button className={`nav-btn ${currentView === 'statistics' ? 'active' : ''}`} onClick={() => setCurrentView('statistics')}>
            <span className="nav-icon">📊</span> Statistics
          </button>
        </div>
        <div style={{ marginTop: 'auto', paddingTop: 'var(--spacing-xl)' }}>
          <button className="btn btn-danger" style={{ width: '100%', fontSize: '12px' }} onClick={resetAllData}>
            Reset All Data
          </button>
        </div>
      </div>

      <div className="main-content">
        {currentView === 'dashboard' && <Dashboard data={data} toggleHabitCompletion={toggleHabitCompletion} updateTodayTracking={updateTodayTracking} toggleTaskStatus={toggleTaskStatus} addTask={addTask} setShowTaskModal={setShowTaskModal} powerLevel={powerLevel} transformation={currentTransformation} />}
        {currentView === 'habits' && <HabitsView data={data} addHabit={addHabit} updateHabit={updateHabit} deleteHabit={deleteHabit} setShowHabitModal={setShowHabitModal} showHabitModal={showHabitModal} editingHabit={editingHabit} setEditingHabit={setEditingHabit} reorderHabits={reorderHabits} draggedHabit={draggedHabit} setDraggedHabit={setDraggedHabit} />}
        {currentView === 'tracking' && <TrackingView data={data} toggleHabitCompletion={toggleHabitCompletion} />}
        {currentView === 'tasks' && <TasksView data={data} addTask={addTask} toggleTaskStatus={toggleTaskStatus} deleteTask={deleteTask} showTaskModal={showTaskModal} setShowTaskModal={setShowTaskModal} />}
        {currentView === 'journal' && <JournalView data={data} saveJournalEntry={saveJournalEntry} />}
        {currentView === 'statistics' && <StatisticsView data={data} powerLevel={powerLevel} transformation={currentTransformation} />}
      </div>

      {toast && (
        <div className={`toast ${toast.type}`}>
          <span className="toast-icon">{toast.type === 'success' ? '✓' : '⚠'}</span>
          <span className="toast-message">{toast.message}</span>
        </div>
      )}

      {showTransformation && (
        <TransformationCutscene transformation={showTransformation} />
      )}

      {showOnboarding && (
        <div className="onboarding-overlay">
          <div className="onboarding-content">
            <h1 className="onboarding-title">Welcome to HabitFlow! 🎉</h1>
            <p className="onboarding-text">
              Track your habits, manage tasks, and journal your journey to productivity.
              Choose your Saiyan warrior and start your training!
            </p>
            <div style={{ marginBottom: 'var(--spacing-xl)' }}>
              <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: 'var(--spacing-md)', color: 'var(--color-text-primary)' }}>Select Your Character:</div>
              <div className="character-selector">
                {['goku', 'vegeta', 'gohan'].map(char => (
                  <div 
                    key={char}
                    className={`character-option ${data.gamification.selectedCharacter === char ? 'selected' : ''}`}
                    onClick={() => setData({ ...data, gamification: { ...data.gamification, selectedCharacter: char } })}
                  >
                    <div style={{ fontSize: '48px' }}>{char === 'goku' ? '🥋' : char === 'vegeta' ? '👊' : '📚'}</div>
                    <div className="character-name">{char.charAt(0).toUpperCase() + char.slice(1)}</div>
                  </div>
                ))}
              </div>
            </div>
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

function Dashboard({ data, toggleHabitCompletion, updateTodayTracking, toggleTaskStatus, addTask, setShowTaskModal, powerLevel, transformation }) {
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

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Track your daily progress and productivity</p>
      </div>
      
      <div className="dashboard">
        <div className="card hero-card">
          <h2 className="card-title">🎯 Today's Progress</h2>
          <div style={{ position: 'relative' }}>
            {transformation && transformation.aura !== 'none' && <AuraEffect type={transformation.aura} />}
            <ProgressCircle progress={progress} />
          </div>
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
              <div className="stat-value">{weekTotal}</div>
              <div className="stat-label">Week Total</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{weekTasksCompleted}</div>
              <div className="stat-label">Tasks Done</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{activeHabits.length}</div>
              <div className="stat-label">Active Habits</div>
            </div>
          </div>
        </div>

        <div className="card half-width">
          <h2 className="card-title">✅ Today's Habits</h2>
          <div className="habit-list">
            {activeHabits.length === 0 ? (
              <div className="empty-state">No active habits. Add some in the Habits tab.</div>
            ) : (
              activeHabits.map(habit => (
                <div key={habit.id} className="habit-item" data-category={habit.category}>
                  <div className="checkbox-wrapper">
                    <div
                      className={`checkbox ${todayTracking.habitCompletions[habit.id] === true ? 'checked' : todayTracking.habitCompletions[habit.id] === false ? 'unchecked' : ''}`}
                      onClick={() => toggleHabitCompletion(today, habit.id)}
                    />
                  </div>
                  <span style={{ fontSize: '20px', marginRight: 'var(--spacing-sm)' }}>{habit.emoji || '✅'}</span>
                  <span className="habit-name">{habit.name}</span>
                  <span className="habit-category" data-category={habit.category}>{habit.category}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card half-width">
          <h2 className="card-title">📝 Today's Tasks</h2>
          <div className="task-list">
            {todayTasks.length === 0 ? (
              <div className="empty-state">No tasks for today</div>
            ) : (
              todayTasks.map(task => (
                <div key={task.id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                  <div className="checkbox-wrapper">
                    <input 
                      type="checkbox" 
                      className="checkbox"
                      checked={task.status === 'completed'}
                      onChange={() => toggleTaskStatus(task.id)}
                    />
                  </div>
                  <span className="task-title">{task.title}</span>
                </div>
              ))
            )}
          </div>
          <button className="btn" style={{ marginTop: 'var(--spacing-md)', width: '100%' }} onClick={() => setShowTaskModal(true)}>Add Task</button>
        </div>

        <div className="card full-width">
          <h2 className="card-title">📈 Weekly Summary</h2>
          <div className="chart-container">
            <div className="bar-chart">
              {weeklyStats.map(day => (
                <div key={day.date} className="bar" style={{ height: `${Math.max((day.completed / (activeHabits.length || 1)) * 100, 5)}%` }}>
                  <span className="bar-value">{day.completed}</span>
                  <span className="bar-label">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card full-width">
          <h2 className="card-title">📅 Monthly Habit Grid</h2>
          <MonthlyGrid data={data} toggleHabitCompletion={toggleHabitCompletion} />
        </div>
      </div>
    </div>
  );
}

function ProgressCircle({ progress }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="progress-circle">
      <svg width="180" height="180">
        <circle className="progress-bg" cx="90" cy="90" r={radius} />
        <circle 
          className="progress-bar" 
          cx="90" 
          cy="90" 
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="progress-text">
        <span className="progress-value">{progress}%</span>
        <span className="progress-label">Complete</span>
      </div>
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
              const state = tracking?.habitCompletions[habit.id];
              return (
                <div key={date} className="grid-cell" data-date={date}>
                  <div
                    className={`grid-checkbox ${state === true ? 'checked' : state === false ? 'unchecked' : ''}`}
                    onClick={() => toggleHabitCompletion(date, habit.id)}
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

function HabitsView({ data, addHabit, updateHabit, deleteHabit, setShowHabitModal, showHabitModal, editingHabit, setEditingHabit, reorderHabits, draggedHabit, setDraggedHabit }) {
  const handleDragStart = (e, index) => {
    setDraggedHabit(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    if (draggedHabit !== null && draggedHabit !== dropIndex) {
      reorderHabits(draggedHabit, dropIndex);
    }
    setDraggedHabit(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Habits</h1>
          <p className="page-subtitle">Create and organize your daily habits</p>
        </div>
        <button className="btn" onClick={() => { setEditingHabit(null); setShowHabitModal(true); }}>Add Habit</button>
      </div>
      
      <div className="card">
        <div className="habit-list">
          {data.habits.length === 0 ? (
            <div className="empty-state">No habits yet. Click "Add Habit" to get started.</div>
          ) : (
            data.habits.map((habit, index) => (
              <div 
                key={habit.id} 
                className={`habit-item ${draggedHabit === index ? 'dragging' : ''}`}
                data-category={habit.category}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, index)}
              >
                <span className="drag-handle">⋮⋮</span>
                <span style={{ fontSize: '20px', marginRight: 'var(--spacing-sm)' }}>{habit.emoji || '✅'}</span>
                <span className="habit-name">{habit.name}</span>
                <span className="habit-category" data-category={habit.category}>{habit.category}</span>
                <span style={{ fontSize: '12px', color: habit.active ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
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
  const [emoji, setEmoji] = useState(habit?.emoji || '✅');
  const [multiplier, setMultiplier] = useState(habit?.multiplier || 1);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const commonEmojis = [
    '✅', '💪', '🏋️', '🧘', '🏃', '🚴', '🏊', '🤸',
    '📚', '📝', '💻', '🎨', '🎵', '🎬', '📱', '📧',
    '🍎', '🥗', '🥤', '🍽️', '💧', '☕', '🍵', '🧃',
    '😴', '🚿', '🧙', '🧘', '🚫', '🚬', '🍺', '🍷',
    '📋', '📅', '💼', '📊', '🎯', '💡', '⭐', '🔥',
    '❤️', '🧠', '👍', '✌️', '🙏', '🌟', '🌈', '🌻',
    '🌱', '🌿', '🌺', '🌸', '🌼', '🌽', '🍀', '🍁',
    '⏰', '⏱️', '⏲️', '⌛', '⏳', '☀️', '🌙', '⭐', '✨', '💥'
  ];

  return (
    <div className="modal" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-header">{habit ? 'Edit Habit' : 'Add Habit'}</h2>
        <div className="input-group">
          <label>Emoji</label>
          <div 
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-md)',
              padding: 'var(--spacing-md)',
              background: 'var(--color-bg-tertiary)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
              transition: 'all var(--transition-base)'
            }}
          >
            <div style={{ fontSize: '32px' }}>{emoji}</div>
            <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Click to change emoji</span>
          </div>
          {showEmojiPicker && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(10, 1fr)',
              gap: 'var(--spacing-xs)',
              marginTop: 'var(--spacing-md)',
              padding: 'var(--spacing-md)',
              background: 'var(--color-bg-tertiary)',
              borderRadius: 'var(--radius-md)',
              maxHeight: '300px',
              overflowY: 'auto',
              border: '1px solid var(--color-border)'
            }}>
              {commonEmojis.map((e, i) => (
                <div
                  key={i}
                  onClick={(ev) => { ev.stopPropagation(); setEmoji(e); setShowEmojiPicker(false); }}
                  style={{
                    fontSize: '28px',
                    padding: 'var(--spacing-sm)',
                    cursor: 'pointer',
                    borderRadius: 'var(--radius-sm)',
                    textAlign: 'center',
                    transition: 'all var(--transition-fast)',
                    background: emoji === e ? 'var(--color-primary)' : 'transparent',
                    border: '1px solid ' + (emoji === e ? 'var(--color-primary)' : 'transparent')
                  }}
                  onMouseEnter={(ev) => ev.currentTarget.style.background = emoji === e ? 'var(--color-primary)' : 'var(--color-bg-primary)'}
                  onMouseLeave={(ev) => ev.currentTarget.style.background = emoji === e ? 'var(--color-primary)' : 'transparent'}
                >
                  {e}
                </div>
              ))}
            </div>
          )}
        </div>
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
        <div className="input-group">
          <label>Point Multiplier (Difficulty)</label>
          <select value={multiplier} onChange={(e) => setMultiplier(parseFloat(e.target.value))}>
            <option value="0.5">0.5x - Very Easy</option>
            <option value="1">1x - Easy</option>
            <option value="1.5">1.5x - Medium</option>
            <option value="2">2x - Hard</option>
            <option value="3">3x - Very Hard</option>
            <option value="5">5x - Extreme</option>
          </select>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: 'var(--spacing-xs)' }}>
            Each completion earns {multiplier} point{multiplier !== 1 ? 's' : ''}
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={() => name && onSave({ name, category, emoji, multiplier })}>Save</button>
        </div>
      </div>
    </div>
  );
}

function TrackingView({ data, toggleHabitCompletion }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  const availableMonths = [...new Set(data.dailyTracking.map(t => t.date.slice(0, 7)))]
    .sort((a, b) => b.localeCompare(a));

  if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
    availableMonths.unshift(selectedMonth);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Daily Tracking</h1>
          <p className="page-subtitle">View and manage your monthly habit completion</p>
        </div>
        <div className="input-group" style={{ marginBottom: 0, minWidth: '200px' }}>
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ padding: 'var(--spacing-md)', fontSize: '14px' }}
          >
            {availableMonths.map(month => (
              <option key={month} value={month}>
                {new Date(month + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        <h3 className="card-title">Monthly Overview - {new Date(selectedMonth + '-01').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <MonthlyGridArchive data={data} toggleHabitCompletion={toggleHabitCompletion} selectedMonth={selectedMonth} />
      </div>
    </div>
  );
}

function MonthlyGridArchive({ data, toggleHabitCompletion, selectedMonth }) {
  const [year, month] = selectedMonth.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const activeHabits = data.habits.filter(h => h.active);

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = new Date(year, month - 1, i + 1);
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
            <div className="grid-cell grid-cell-habit">
              <span style={{ fontSize: '16px', marginRight: 'var(--spacing-sm)' }}>{habit.emoji || '✅'}</span>
              {habit.name}
            </div>
            {days.map(date => {
              const tracking = data.dailyTracking.find(t => t.date === date);
              const state = tracking?.habitCompletions[habit.id];
              return (
                <div key={date} className="grid-cell" data-date={date}>
                  <div
                    className={`grid-checkbox ${state === true ? 'checked' : state === false ? 'unchecked' : ''}`}
                    onClick={() => toggleHabitCompletion(date, habit.id)}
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
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">Manage your daily tasks and to-dos</p>
        </div>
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
                <div className="checkbox-wrapper">
                  <input 
                    type="checkbox" 
                    className="checkbox"
                    checked={task.status === 'completed'}
                    onChange={() => toggleTaskStatus(task.id)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <div className="task-title">{task.title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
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

  const handleDelete = () => {
    if (confirm('Delete this journal entry?')) {
      const newJournal = data.journal.filter(j => j.date !== selectedDate);
      const updatedData = { ...data, journal: newJournal };
      window.electronAPI.saveData(updatedData);
      setContent('');
      window.location.reload();
    }
  };

  const sortedEntries = [...data.journal].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 'var(--spacing-lg)' }}>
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
        <div style={{ marginTop: 'var(--spacing-lg)' }}>
          <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: 'var(--spacing-sm)', textTransform: 'uppercase', fontWeight: '600' }}>History</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-sm)', maxHeight: '500px', overflowY: 'auto' }}>
            {sortedEntries.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--spacing-lg)' }}>No entries yet</div>
            ) : (
              sortedEntries.map(entry => (
                <div 
                  key={entry.date}
                  onClick={() => setSelectedDate(entry.date)}
                  style={{
                    padding: 'var(--spacing-md)',
                    background: entry.date === selectedDate ? 'var(--color-primary)' : 'var(--color-bg-tertiary)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    transition: 'all var(--transition-base)'
                  }}
                >
                  <div style={{ fontSize: '14px', fontWeight: '500' }}>
                    {new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginTop: '4px' }}>
                    {entry.content.substring(0, 50)}{entry.content.length > 50 ? '...' : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-md)' }}>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </h2>
          <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
            {content && (
              <button className="btn btn-danger" onClick={handleDelete}>
                Delete Entry
              </button>
            )}
            <button className="btn" onClick={handleSave}>
              {saved ? '✓ Saved' : 'Save Entry'}
            </button>
          </div>
        </div>
        <textarea 
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write about your day, thoughts, goals, reflections..."
          style={{
            width: '100%',
            minHeight: '500px',
            padding: 'var(--spacing-md)',
            background: 'var(--color-bg-tertiary)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text-secondary)',
            fontSize: '15px',
            lineHeight: '1.6',
            resize: 'vertical',
            fontFamily: 'inherit'
          }}
        />
        {data.journal.find(j => j.date === selectedDate)?.updatedAt && (
          <div style={{ marginTop: 'var(--spacing-sm)', fontSize: '12px', color: 'var(--color-text-muted)' }}>
            Last updated: {new Date(data.journal.find(j => j.date === selectedDate).updatedAt).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));

function PowerLevelWidget({ powerLevel, transformation, character }) {
  if (!transformation) return null;
  
  const next = window.getNextTransformation(powerLevel);
  const progress = next ? ((powerLevel - transformation.min) / (next.min - transformation.min)) * 100 : 100;
  
  return (
    <div style={{ padding: 'var(--spacing-md)', marginBottom: 'var(--spacing-lg)' }}>
      <div className={`power-level-display ${transformation.id}`}>
        <div className={`avatar-container ${transformation.id}`}>
          <AvatarImage character={character} transformation={transformation} />
        </div>
        <div style={{ flex: 1 }}>
          <div className="power-number" style={{ fontSize: '28px' }}>{powerLevel}</div>
          <div className="transformation-name" style={{ fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{transformation.name}</div>
        </div>
      </div>
      {next && (
        <div>
          <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginBottom: 'var(--spacing-xs)', marginTop: 'var(--spacing-sm)' }}>
            {(next.min - powerLevel).toFixed(1)} to {next.name}
          </div>
          <div className="ki-bar-container">
            <div className="ki-bar" style={{ width: `${Math.min(progress, 100)}%`, background: transformation.color }}></div>
          </div>
        </div>
      )}
    </div>
  );
}

function AvatarImage({ character, transformation }) {
  const imagePath = `assets/avatars/${transformation.image}`;
  const [imageExists, setImageExists] = useState(false);
  
  useEffect(() => {
    const img = new Image();
    img.onload = () => setImageExists(true);
    img.onerror = () => setImageExists(false);
    img.src = imagePath;
  }, [imagePath]);
  
  if (imageExists) {
    return <img src={imagePath} alt={transformation.name} className="avatar-image" />;
  }
  
  // Fallback to emoji
  const characterEmojis = {
    goku: '🥋',
    vegeta: '👊',
    gohan: '📚'
  };
  
  return <span style={{ fontSize: '40px' }}>{characterEmojis[character] || '🥋'}</span>;
}

function TransformationCutscene({ transformation }) {
  return (
    <div className="transformation-overlay">
      <div className="transformation-content">
        <div className="transformation-title" style={{ color: transformation.color }}>
          {transformation.name}
        </div>
        <div className="transformation-subtitle">
          Transformation Complete!
        </div>
        <AuraEffect type={transformation.aura} />
      </div>
    </div>
  );
}

function AuraEffect({ type }) {
  if (type === 'none') return null;
  
  const particleCount = type === 'ultimate' ? 15 : 10;
  const particles = Array.from({ length: particleCount }, (_, i) => {
    const angle = (i / particleCount) * 360;
    const distance = 60 + Math.random() * 40;
    const x = Math.cos(angle * Math.PI / 180) * distance;
    const y = Math.sin(angle * Math.PI / 180) * distance;
    const size = 20 + Math.random() * 30;
    const delay = Math.random() * 2;
    
    return (
      <div
        key={i}
        className="aura-particle"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          left: `calc(50% + ${x}px)`,
          top: `calc(50% + ${y}px)`,
          animationDelay: `${delay}s`
        }}
      />
    );
  });
  
  return (
    <div className={`aura-container aura-${type}`}>
      {particles}
      {type === 'lightning' && (
        <>
          <div className="lightning-effect" style={{ left: '30%', animationDelay: '0s' }} />
          <div className="lightning-effect" style={{ left: '50%', animationDelay: '0.5s' }} />
          <div className="lightning-effect" style={{ left: '70%', animationDelay: '1s' }} />
        </>
      )}
    </div>
  );
}

function StatisticsView({ data, powerLevel, transformation }) {
  const streaks = window.calculateStreaks(data.dailyTracking, data.habits);
  const activeHabits = data.habits.filter(h => h.active);
  
  // Calculate weekly comparison
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return d.toISOString().split('T')[0];
  });
  
  const prev7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (7 + i));
    return d.toISOString().split('T')[0];
  });
  
  const thisWeekTotal = data.dailyTracking
    .filter(d => last7Days.includes(d.date))
    .reduce((sum, d) => sum + Object.values(d.habitCompletions).filter(Boolean).length, 0);
    
  const lastWeekTotal = data.dailyTracking
    .filter(d => prev7Days.includes(d.date))
    .reduce((sum, d) => sum + Object.values(d.habitCompletions).filter(Boolean).length, 0);
  
  const weekComparison = thisWeekTotal > lastWeekTotal ? 'win' : thisWeekTotal < lastWeekTotal ? 'loss' : 'draw';
  
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Training Log</h1>
        <p className="page-subtitle">Analyze your progress and power growth</p>
      </div>
      
      <div className="dashboard">
        <div className="card full-width">
          <h2 className="card-title">⚡ Power Analysis</h2>
          <div className="stats-card-large">
            <div className="stat-row">
              <span className="stat-row-label">Current Power Level</span>
              <span className="stat-row-value" style={{ color: transformation?.color }}>{powerLevel}</span>
            </div>
            <div className="stat-row">
              <span className="stat-row-label">Rank</span>
              <span className="stat-row-value">{transformation?.name}</span>
            </div>
            <div className="stat-row">
              <span className="stat-row-label">Current Streak</span>
              <span className="stat-row-value">{streaks.current} days 🔥</span>
            </div>
            <div className="stat-row">
              <span className="stat-row-label">Longest Streak</span>
              <span className="stat-row-value">{streaks.longest} days</span>
            </div>
          </div>
        </div>
        
        <div className="card full-width">
          <h2 className="card-title">🥊 Battle History</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value" style={{ color: weekComparison === 'win' ? 'var(--color-success)' : weekComparison === 'loss' ? 'var(--color-danger)' : 'var(--color-text-primary)' }}>
                {weekComparison === 'win' ? 'Victory' : weekComparison === 'loss' ? 'Defeat' : 'Draw'}
              </div>
              <div className="stat-label">This Week vs Last Week</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{thisWeekTotal}</div>
              <div className="stat-label">This Week Total</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{lastWeekTotal}</div>
              <div className="stat-label">Last Week Total</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{data.dailyTracking.length}</div>
              <div className="stat-label">Training Days</div>
            </div>
          </div>
        </div>
        
        <div className="card full-width">
          <h2 className="card-title">💪 Habit Mastery Levels</h2>
          {activeHabits.length === 0 ? (
            <div className="empty-state">No active habits to analyze</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-md)' }}>
              {activeHabits.map(habit => {
                const stats = window.getHabitStats(habit, data.dailyTracking);
                const masteryLevel = parseFloat(stats.completionRate);
                const masteryRank = masteryLevel >= 90 ? 'SSJ3' : masteryLevel >= 75 ? 'SSJ2' : masteryLevel >= 50 ? 'SSJ1' : 'Base';
                
                return (
                  <div key={habit.id} className="stats-card-large">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginBottom: 'var(--spacing-md)' }}>
                      <span style={{ fontSize: '24px' }}>{habit.emoji || '✅'}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--color-text-primary)' }}>{habit.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Mastery: {masteryRank} Level</div>
                      </div>
                      <div style={{ fontSize: '24px', fontWeight: '700', color: 'var(--color-success)' }}>{stats.completionRate}%</div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--spacing-md)' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Current Streak</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{stats.currentStreak} days 🔥</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Record</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{stats.longestStreak} days</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Total Reps</div>
                        <div style={{ fontSize: '18px', fontWeight: '600' }}>{stats.totalCompletions}</div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-md)', paddingTop: 'var(--spacing-md)', borderTop: '1px solid var(--color-border)' }}>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Strongest Day</div>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--color-success)' }}>{stats.bestDay}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>Needs Training</div>
                        <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--color-warning)' }}>{stats.worstDay}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="card full-width">
          <h2 className="card-title">📅 Training Calendar</h2>
          <HeatmapCalendar data={data} />
        </div>
        
        <div className="card full-width">
          <h2 className="card-title">🏆 Achievements</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--spacing-md)' }}>
            {window.ACHIEVEMENTS.map(achievement => {
              const unlocked = data.gamification.achievements.find(a => a.id === achievement.id);
              return (
                <div key={achievement.id} className={`achievement-badge ${unlocked ? 'unlocked' : ''}`}>
                  <span className="achievement-icon">{achievement.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: '600' }}>{achievement.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{achievement.desc}</div>
                  </div>
                  {unlocked && <span style={{ color: 'var(--color-success)' }}>✓</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function HeatmapCalendar({ data }) {
  const [timeRange, setTimeRange] = useState(90);
  
  const days = Array.from({ length: timeRange }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (timeRange - 1 - i));
    return d.toISOString().split('T')[0];
  });
  
  const activeHabits = data.habits.filter(h => h.active);
  
  return (
    <div>
      <div style={{ display: 'flex', gap: 'var(--spacing-sm)', marginBottom: 'var(--spacing-md)' }}>
        <button className={`filter-tab ${timeRange === 30 ? 'active' : ''}`} onClick={() => setTimeRange(30)}>30 Days</button>
        <button className={`filter-tab ${timeRange === 90 ? 'active' : ''}`} onClick={() => setTimeRange(90)}>90 Days</button>
        <button className={`filter-tab ${timeRange === 365 ? 'active' : ''}`} onClick={() => setTimeRange(365)}>1 Year</button>
      </div>
      <div className="heatmap-container">
        {days.map(date => {
          const tracking = data.dailyTracking.find(t => t.date === date);
          const completed = tracking ? Object.values(tracking.habitCompletions).filter(Boolean).length : 0;
          const total = activeHabits.length;
          const percentage = total > 0 ? (completed / total) * 100 : 0;
          
          let level = 0;
          if (percentage > 0) level = 1;
          if (percentage >= 25) level = 2;
          if (percentage >= 50) level = 3;
          if (percentage >= 75) level = 4;
          
          const isPerfect = completed === total && total > 0;
          
          return (
            <div
              key={date}
              className={`heatmap-cell level-${level}`}
              title={`${date}: ${completed}/${total} habits (${percentage.toFixed(0)}%)`}
              style={{ position: 'relative' }}
            >
              {isPerfect && <span className="perfect-day-marker">⭐</span>}
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', marginTop: 'var(--spacing-md)', fontSize: '12px', color: 'var(--color-text-muted)' }}>
        <span>Less</span>
        <div className="heatmap-cell level-0" style={{ width: '14px', height: '14px' }}></div>
        <div className="heatmap-cell level-1" style={{ width: '14px', height: '14px' }}></div>
        <div className="heatmap-cell level-2" style={{ width: '14px', height: '14px' }}></div>
        <div className="heatmap-cell level-3" style={{ width: '14px', height: '14px' }}></div>
        <div className="heatmap-cell level-4" style={{ width: '14px', height: '14px' }}></div>
        <span>More</span>
      </div>
    </div>
  );
}
