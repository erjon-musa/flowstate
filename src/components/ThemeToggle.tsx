import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const [isLight, setIsLight] = useState<boolean>(() => {
    return localStorage.getItem('flowstate_theme') === 'light';
  });

  useEffect(() => {
    if (isLight) {
      document.documentElement.classList.add('light-theme');
      localStorage.setItem('flowstate_theme', 'light');
    } else {
      document.documentElement.classList.remove('light-theme');
      localStorage.setItem('flowstate_theme', 'dark');
    }
  }, [isLight]);

  return (
    <button
      className="btn btn-secondary flex-row"
      onClick={() => setIsLight(!isLight)}
      aria-label="Toggle visual theme"
      style={{ padding: '0.5rem 1rem', borderRadius: '12px' }}
    >
      {isLight ? (
        <>
          <Moon size={18} />
          <span style={{ fontSize: '0.875rem' }}>Dark Mode</span>
        </>
      ) : (
        <>
          <Sun size={18} />
          <span style={{ fontSize: '0.875rem' }}>Light Mode</span>
        </>
      )}
    </button>
  );
};
