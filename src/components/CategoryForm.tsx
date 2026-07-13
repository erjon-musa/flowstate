import React, { useState } from 'react';
import type { Category } from '../utils/types';
import { X, Check } from 'lucide-react';
import * as Icons from 'lucide-react';

interface CategoryFormProps {
  onAddCategory: (category: Omit<Category, 'id'>) => void;
  onClose: () => void;
}

// Preset colors and icons that represent clean and modern choices
const COLOR_PRESETS = [
  'hsl(142, 72%, 40%)',  // Emerald Green
  'hsl(100, 45%, 45%)',  // Sage Green
  'hsl(199, 89%, 48%)',  // Sky Blue
  'hsl(215, 80%, 55%)',  // Deep Blue
  'hsl(262, 83%, 62%)',  // Royal Purple
  'hsl(291, 64%, 55%)',  // Plum/Magenta
  'hsl(329, 86%, 56%)',  // Neon Pink
  'hsl(350, 89%, 60%)',  // Crimson Red
  'hsl(24, 95%, 53%)',   // Coral Orange
  'hsl(28, 45%, 45%)',   // Coffee Brown
  'hsl(43, 96%, 50%)',   // Amber Yellow
  'hsl(49, 90%, 45%)',   // Gold
  'hsl(174, 84%, 41%)'   // Fresh Teal
];

const ICON_PRESETS = [
  { name: 'ShoppingBag', label: 'Shopping' },
  { name: 'Utensils', label: 'Dining' },
  { name: 'Bus', label: 'Transit' },
  { name: 'Home', label: 'Rent/Home' },
  { name: 'CreditCard', label: 'Bills' },
  { name: 'Briefcase', label: 'Salary/Work' },
  { name: 'Sparkles', label: 'Leisure' },
  { name: 'Cpu', label: 'Tech' },
  { name: 'Coffee', label: 'Coffee' },
  { name: 'Activity', label: 'Health' },
  { name: 'BookOpen', label: 'Education' },
  { name: 'Gift', label: 'Gifts' }
];

export const CategoryForm: React.FC<CategoryFormProps> = ({ onAddCategory, onClose }) => {
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0]);
  const [selectedIcon, setSelectedIcon] = useState(ICON_PRESETS[0].name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddCategory({
      name: name.trim(),
      color: selectedColor,
      icon: selectedIcon
    });

    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-labelledby="cat-form-title" aria-modal="true" style={{ zIndex: 1100 }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px' }}>
        {/* Header */}
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
          <h2 id="cat-form-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
            Add Custom Category
          </h2>
          <button className="btn btn-text" onClick={onClose} aria-label="Close category modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Name */}
          <div className="form-group">
            <label htmlFor="cat-name">Category Name</label>
            <input
              type="text"
              id="cat-name"
              className="form-input"
              placeholder="e.g. Subscriptions, Groceries, Gym"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Color Selection */}
          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label>Color Theme</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: '0.5rem',
                marginTop: '0.25rem'
              }}
            >
              {COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  style={{
                    background: color,
                    border: '2px solid transparent',
                    borderColor: selectedColor === color ? 'var(--text-primary)' : 'transparent',
                    borderRadius: '50%',
                    aspectRatio: '1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    boxShadow: selectedColor === color ? '0 0 8px ' + color : 'none',
                    transition: 'transform var(--transition-fast)'
                  }}
                >
                  {selectedColor === color && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>

          {/* Icon Selection */}
          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label>Icon Style</label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '0.5rem',
                marginTop: '0.25rem',
                maxHeight: '160px',
                overflowY: 'auto',
                padding: '0.25rem'
              }}
            >
              {ICON_PRESETS.map((preset) => {
                const IconComponent = (Icons as any)[preset.name] || Icons.HelpCircle;
                const isSelected = selectedIcon === preset.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setSelectedIcon(preset.name)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.25rem',
                      padding: '0.5rem 0.25rem',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isSelected ? selectedColor : 'var(--border-color)',
                      background: isSelected ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
                      color: isSelected ? selectedColor : 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'all var(--transition-fast)'
                    }}
                  >
                    <IconComponent size={20} />
                    <span style={{ fontSize: '0.65rem', textTransform: 'capitalize' }}>
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" style={{ background: selectedColor }}>
              Create Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
