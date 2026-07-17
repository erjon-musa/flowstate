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
      onClick={() => setIsLight(!isLight)}
      aria-label="Toggle visual theme"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        background: 'transparent',
        border: '1px solid var(--border-color)',
        borderRadius: '8px',
        padding: '0.45rem 0.85rem',
        color: 'var(--text-secondary)',
        fontFamily: 'var(--font-sans)',
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'color var(--transition-fast), border-color var(--transition-fast)'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.color = 'var(--text-primary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.color = 'var(--text-secondary)';
      }}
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
