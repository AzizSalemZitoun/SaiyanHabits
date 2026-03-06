// Gamification System - DBZ Theme

console.log('🐉 DBZ Gamification System Loaded!');

const TRANSFORMATIONS = [
  { id: 'base', name: 'Base', min: 0, max: 50, color: '#9CA3AF', aura: 'none', image: 'BASE.png' },
  { id: 'ssj', name: 'Super Saiyan', min: 50, max: 100, color: '#FFD700', aura: 'golden', image: 'SSJ.png' },
  { id: 'ssj2', name: 'Super Saiyan 2', min: 100, max: 400, color: '#00BFFF', aura: 'lightning', image: 'SS2.png' },
  { id: 'ssj3', name: 'Super Saiyan 3', min: 400, max: 1000, color: '#FFA500', aura: 'intense', image: 'SSJ3.png' },
  { id: 'ssj4', name: 'Super Saiyan 4', min: 1000, max: 2000, color: '#FF1493', aura: 'primal', image: 'SSJ4.png' },
  { id: 'ssg', name: 'Super Saiyan God', min: 2000, max: 5000, color: '#DC143C', aura: 'divine', image: 'SSG.png' },
  { id: 'ssb', name: 'Super Saiyan Blue', min: 5000, max: 10000, color: '#00CED1', aura: 'mastered', image: 'SSB.png' },
  { id: 'mui', name: 'Mastered Ultra Instinct', min: 10000, max: Infinity, color: '#C0C0C0', aura: 'ultimate', image: 'MUI.png' }
];

const ACHIEVEMENTS = [
  { id: 'warrior', name: 'Saiyan Warrior', desc: '30 day streak', requirement: 30, icon: '🏆' },
  { id: 'elite', name: 'Elite Fighter', desc: '90% monthly completion', requirement: 90, icon: '⚡' },
  { id: 'legendary', name: 'Legendary', desc: '100 day streak', requirement: 100, icon: '🔥' },
  { id: 'destroyer', name: 'God of Destruction', desc: '1000 total power', requirement: 1000, icon: '💥' },
  { id: 'master', name: 'Ultra Instinct Master', desc: '365 day streak', requirement: 365, icon: '✨' },
  { id: 'perfect', name: 'Perfect Form', desc: '30 perfect days', requirement: 30, icon: '💯' },
  { id: 'champion', name: 'World Champion', desc: '500 total power', requirement: 500, icon: '👑' },
  { id: 'immortal', name: 'Immortal', desc: '200 day streak', requirement: 200, icon: '♾️' }
];

function calculatePowerLevel(data) {
  let power = 0;
  const { dailyTracking, habits } = data;
  
  // Calculate points from each day's completions
  dailyTracking.forEach(day => {
    Object.entries(day.habitCompletions).forEach(([habitId, state]) => {
      const habit = habits.find(h => h.id === habitId);
      if (habit && habit.active) {
        const multiplier = habit.multiplier || 1;
        if (state === true) {
          power += multiplier; // Add points for done
        } else if (state === false) {
          power -= multiplier; // Deduct points for not done
        }
        // undefined/null = neutral, no effect
      }
    });
  });
  
  return Math.max(0, Math.round(power * 10) / 10); // Never below 0
}

function getCurrentTransformation(powerLevel) {
  return TRANSFORMATIONS.find(t => powerLevel >= t.min && powerLevel < t.max) || TRANSFORMATIONS[TRANSFORMATIONS.length - 1];
}

function getNextTransformation(powerLevel) {
  const current = getCurrentTransformation(powerLevel);
  const currentIndex = TRANSFORMATIONS.findIndex(t => t.id === current.id);
  return TRANSFORMATIONS[currentIndex + 1] || null;
}

function calculateStreaks(dailyTracking, habits) {
  if (dailyTracking.length === 0) return { current: 0, longest: 0 };
  
  const sortedDays = [...dailyTracking].sort((a, b) => a.date.localeCompare(b.date));
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  
  const today = new Date().toISOString().split('T')[0];
  let lastDate = null;
  
  sortedDays.forEach(day => {
    const completed = Object.values(day.habitCompletions).filter(Boolean).length;
    
    if (completed > 0) {
      if (lastDate) {
        const dayDiff = (new Date(day.date) - new Date(lastDate)) / (1000 * 60 * 60 * 24);
        if (dayDiff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      
      longestStreak = Math.max(longestStreak, tempStreak);
      
      if (day.date === today || isYesterday(day.date)) {
        currentStreak = tempStreak;
      }
      
      lastDate = day.date;
    } else {
      tempStreak = 0;
    }
  });
  
  return { current: currentStreak, longest: longestStreak };
}

function isYesterday(dateStr) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return dateStr === yesterday.toISOString().split('T')[0];
}

function checkAchievements(data, currentAchievements) {
  const newAchievements = [];
  const powerLevel = calculatePowerLevel(data);
  const streaks = calculateStreaks(data.dailyTracking, data.habits);
  const perfectDays = countPerfectDays(data.dailyTracking, data.habits);
  const monthlyCompletion = calculateMonthlyCompletion(data.dailyTracking, data.habits);
  
  ACHIEVEMENTS.forEach(achievement => {
    const alreadyUnlocked = currentAchievements.find(a => a.id === achievement.id);
    if (alreadyUnlocked) return;
    
    let unlocked = false;
    
    switch(achievement.id) {
      case 'warrior':
        unlocked = streaks.current >= 30;
        break;
      case 'elite':
        unlocked = monthlyCompletion >= 90;
        break;
      case 'legendary':
        unlocked = streaks.current >= 100;
        break;
      case 'destroyer':
        unlocked = powerLevel >= 1000;
        break;
      case 'master':
        unlocked = streaks.current >= 365;
        break;
      case 'perfect':
        unlocked = perfectDays >= 30;
        break;
      case 'champion':
        unlocked = powerLevel >= 500;
        break;
      case 'immortal':
        unlocked = streaks.current >= 200;
        break;
    }
    
    if (unlocked) {
      newAchievements.push({
        ...achievement,
        unlockedAt: new Date().toISOString()
      });
    }
  });
  
  return newAchievements;
}

function countPerfectDays(dailyTracking, habits) {
  const activeHabits = habits.filter(h => h.active);
  return dailyTracking.filter(day => {
    const completed = Object.values(day.habitCompletions).filter(Boolean).length;
    return completed === activeHabits.length && activeHabits.length > 0;
  }).length;
}

function calculateMonthlyCompletion(dailyTracking, habits) {
  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const monthDays = dailyTracking.filter(d => d.date.startsWith(currentMonth));
  
  if (monthDays.length === 0) return 0;
  
  const activeHabits = habits.filter(h => h.active);
  let totalCompleted = 0;
  let totalPossible = 0;
  
  monthDays.forEach(day => {
    const completed = Object.values(day.habitCompletions).filter(Boolean).length;
    totalCompleted += completed;
    totalPossible += activeHabits.length;
  });
  
  return totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0;
}

function getHabitStats(habit, dailyTracking) {
  const completions = dailyTracking.filter(d => d.habitCompletions[habit.id]);
  const total = dailyTracking.length;
  
  const completionRate = total > 0 ? (completions.length / total) * 100 : 0;
  
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  
  const sortedDays = [...dailyTracking].sort((a, b) => a.date.localeCompare(b.date));
  const today = new Date().toISOString().split('T')[0];
  let lastDate = null;
  
  sortedDays.forEach(day => {
    if (day.habitCompletions[habit.id]) {
      if (lastDate) {
        const dayDiff = (new Date(day.date) - new Date(lastDate)) / (1000 * 60 * 60 * 24);
        if (dayDiff === 1) {
          tempStreak++;
        } else {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      
      longestStreak = Math.max(longestStreak, tempStreak);
      
      if (day.date === today || isYesterday(day.date)) {
        currentStreak = tempStreak;
      }
      
      lastDate = day.date;
    } else {
      tempStreak = 0;
    }
  });
  
  const dayStats = {};
  completions.forEach(day => {
    const dayOfWeek = new Date(day.date).getDay();
    dayStats[dayOfWeek] = (dayStats[dayOfWeek] || 0) + 1;
  });
  
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let bestDay = 'N/A';
  let worstDay = 'N/A';
  let maxCount = 0;
  let minCount = Infinity;
  
  Object.entries(dayStats).forEach(([day, count]) => {
    if (count > maxCount) {
      maxCount = count;
      bestDay = days[day];
    }
    if (count < minCount) {
      minCount = count;
      worstDay = days[day];
    }
  });
  
  return {
    completionRate: completionRate.toFixed(1),
    currentStreak,
    longestStreak,
    totalCompletions: completions.length,
    bestDay,
    worstDay
  };
}

// Expose to window for React components
window.TRANSFORMATIONS = TRANSFORMATIONS;
window.ACHIEVEMENTS = ACHIEVEMENTS;
window.calculatePowerLevel = calculatePowerLevel;
window.getCurrentTransformation = getCurrentTransformation;
window.getNextTransformation = getNextTransformation;
window.calculateStreaks = calculateStreaks;
window.checkAchievements = checkAchievements;
window.getHabitStats = getHabitStats;
