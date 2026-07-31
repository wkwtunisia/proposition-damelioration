import React from 'react';
import { useTheme } from '../context/ThemeContext';

function DarkModeToggle() {
  const { darkMode, toggleDarkMode } = useTheme();
  return (
    <button onClick={toggleDarkMode} className="dark-toggle">
      {darkMode ? '☀️' : '🌙'}
    </button>
  );
}

export default DarkModeToggle;