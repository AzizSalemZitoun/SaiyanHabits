# Quick Start Guide

## Running the Application

```bash
npm start
```

This will launch the Habit Tracker desktop application.

## Building Windows Executable

```bash
npm run build
```

The .exe installer will be created in the `dist/` folder.

## First Time Setup

1. Launch the application
2. Go to "Habits" tab
3. Click "Add Habit" to create your first habit
4. Return to "Dashboard" to start tracking

## Daily Workflow

1. Open the app each morning
2. Check off completed habits as you complete them
3. Add tasks for the day
4. Log your sleep hours
5. Add notes about your day
6. View your progress and analytics

## Features Overview

### Dashboard
- Today's progress circle showing completion percentage
- Habit checklist for quick daily check-ins
- Sleep hours tracking
- Daily notes
- Weekly bar chart showing habit completions
- Today's task list
- Analytics cards with key metrics

### Habits
- Add new habits with name and category
- Edit existing habits
- Enable/disable habits without deleting them
- Delete habits permanently

### Daily Tracking
- Monthly grid view (spreadsheet style)
- Each row is a habit
- Each column is a day of the month
- Click checkboxes to mark habits complete for any day

### Tasks
- Add tasks with title, date, and optional category
- Filter by: All, Today, Pending, Completed
- Mark tasks complete with checkbox
- Delete completed tasks

## Data Location

Your data is stored locally at:
- `%APPDATA%/habit-tracker/data.json` (Windows)

## Tips

- Use categories to organize habits (Health, Discipline, Productivity, Learning, Lifestyle)
- Disable habits temporarily instead of deleting them
- Check the monthly grid to see your consistency patterns
- Use the weekly chart to track your progress trends
- Add daily notes to reflect on your productivity
