# 🐉 HabitFlow - Dragon Ball Z Themed Habit Tracker

A powerful desktop habit tracking application with **Dragon Ball Z gamification**, featuring transformation levels, power points, and an immersive Saiyan training experience. Built with React and Electron for complete offline functionality.


## ✨ Features

### 🎮 DBZ Gamification System
- **8 Transformation Levels**: Progress from Base → SSJ → SSJ2 → SSJ3 → SSJ4 → SSG → SSB → MUI
- **Power Point System**: Earn points for completing habits, lose points for skipping them
- **Point Multipliers**: Assign difficulty multipliers (0.5x to 5x) to habits
- **Character Selection**: Choose your Saiyan warrior (Goku, Vegeta, Gohan)
- **Transformation Cutscenes**: Epic animations when you level up
- **Aura Effects**: Visual effects that match your current transformation

### 📊 Comprehensive Tracking
- **3-State Habit System**: Mark habits as Done (✓), Not Done (✗), or Neutral
- **Monthly Grid View**: Spreadsheet-style tracking for the entire month
- **Historical Data**: View and edit any past month's tracking
- **Habit Categories**: Health, Discipline, Productivity, Learning, Lifestyle
- **Custom Emojis**: Personalize each habit with 64+ emoji options

### 📈 Statistics & Analytics
- **Training Log**: Detailed per-habit statistics and mastery levels
- **Battle History**: Compare this week vs last week performance
- **Streak Tracking**: Current and longest streaks for motivation
- **Heatmap Calendar**: Visual representation of your consistency (30/90/365 days)
- **Achievement System**: Unlock 8+ achievements for milestones

### 📝 Additional Features
- **Task Management**: Create and track daily tasks with categories
- **Journal System**: Date-based journal entries with full history
- **Drag & Drop**: Reorder habits by dragging
- **Keyboard Shortcuts**: `Ctrl+J` for Journal, `Ctrl+N` for New Task
- **Data Export**: Reset or backup your data anytime

---

## 🚀 Installation

### Download & Run (Recommended)

**[📥 Download HabitFlow-Setup.exe] https://www.mediafire.com/file/5cl2pmzfhdc1zna/SaiyanHabit.rar/file**

1. Download and extract the rar file from the link above
2. Run the executable
3. Enjoy !

*No installation required - portable executable*

---

### Build from Source (For Developers)

**Prerequisites:**
- Node.js 16+
- Windows OS

**Steps:**
```bash
git clone https://github.com/yourusername/habitflow.git
cd habitflow
npm install
npm start
```

**Build executable:**
```bash
npm run build
```
*Note: Run as administrator to avoid permission issues*

The executable will be in `dist/` folder.

---

## 🎯 How to Use



### Creating Habits

1. Navigate to **Habits** tab
2. Click **Add Habit**
3. Choose an **emoji** from the picker
4. Enter **habit name** (e.g., "Morning Workout")
5. Select **category** (Health, Discipline, etc.)
6. Set **point multiplier** based on difficulty:
   - 0.5x - Very Easy
   - 1x - Easy
   - 1.5x - Medium
   - 2x - Hard
   - 3x - Very Hard
   - 5x - Extreme

### Daily Check-In

1. Go to **Dashboard**
2. Click habit checkboxes to cycle through states:
   - **1st click**: ✓ Done (earn points)
   - **2nd click**: ✗ Not Done (lose points)
   - **3rd click**: Neutral (no effect)

### Tracking Progress

- **Dashboard**: View today's progress and weekly summary
- **Daily Tracking**: See monthly grid with all habits
- **Statistics**: Analyze your training log and mastery levels

---

## 🎮 Transformation System

### Power Requirements

| Transformation | Points Required | Aura Effect |
|----------------|-----------------|-------------|
| Base | 0 - 50 | None |
| Super Saiyan | 50 - 100 | Golden |
| Super Saiyan 2 | 100 - 400 | Lightning |
| Super Saiyan 3 | 400 - 1,000 | Intense |
| Super Saiyan 4 | 1,000 - 2,000 | Primal |
| Super Saiyan God | 2,000 - 5,000 | Divine |
| Super Saiyan Blue | 5,000 - 10,000 | Mastered |
| Mastered Ultra Instinct | 10,000+ | Ultimate |

### How Points Work

- **Completing a habit**: +[multiplier] points
- **Marking as not done**: -[multiplier] points
- **Neutral state**: No effect
- **Minimum score**: 0 (never goes negative)

**Example:**
- Workout habit with 2x multiplier
- Complete it: +2 points
- Skip it (mark as not done): -2 points

---

## 🏆 Achievements

Unlock achievements by reaching milestones:

- 🏆 **Saiyan Warrior** - 30 day streak
- ⚡ **Elite Fighter** - 90% monthly completion
- 🔥 **Legendary** - 100 day streak
- 💥 **God of Destruction** - 1000 total power
- ✨ **Ultra Instinct Master** - 365 day streak
- 💯 **Perfect Form** - 30 perfect days
- 👑 **World Champion** - 500 total power
- ♾️ **Immortal** - 200 day streak

---

## ⌨️ Keyboard Shortcuts

- `Ctrl + J` - Open Journal
- `Ctrl + N` - New Task

---

## 💾 Data Storage

All data is stored locally in JSON format:
- **Windows**: `%APPDATA%/habit-tracker/data.json`

### Data Structure
```json
{
  "habits": [],
  "dailyTracking": [],
  "tasks": [],
  "journal": [],
  "gamification": {
    "powerLevel": 0,
    "achievements": [],
    "selectedCharacter": "goku"
  }
}
```

---

## 🎨 Customization

### Adding Custom Avatar Images

1. Place PNG images in `src/assets/avatars/`
2. Name them: `BASE.png`, `SSJ.png`, `SS2.png`, `SSJ3.png`, `SSJ4.png`, `SSG.png`, `SSB.png`, `MUI.png`
3. Restart the app

---

## 🛠️ Technologies

- **Frontend**: React 18
- **Desktop Runtime**: Electron 28
- **Storage**: Local JSON files
- **UI**: Custom CSS with DBZ theme
- **Animations**: CSS keyframes and transitions

---

## 📱 Application Structure

```
HabitFlow/
├── src/
│   ├── assets/
│   │   └── avatars/          # Transformation images
│   ├── app.jsx               # Main React application
│   ├── gamification.js       # DBZ power system logic
│   ├── styles.css            # Dark theme + animations
│   └── index.html            # Entry point
├── main.js                   # Electron main process
├── preload.js                # IPC bridge
└── package.json              # Dependencies
```

---

## 🐛 Troubleshooting

### App won't start
```bash
npm install
npm start
```

### Data not saving
- Check `%APPDATA%/habit-tracker/` folder exists
- Ensure write permissions

### Images not loading
- Verify PNG files are in `src/assets/avatars/`
- Check file names match exactly (case-sensitive)

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

Created and owned By Mohamed Aziz Salem Zitoun

---

## 🙏 Acknowledgments

- Inspired by Dragon Ball Z by Akira Toriyama
- Built for productivity enthusiasts and DBZ fans

---

## 📞 Support

For issues or questions, please open an issue on GitHub.

---

**Remember**: *"Power comes in response to a need, not a desire."* - Goku

Start your training journey today! 🐉⚡
