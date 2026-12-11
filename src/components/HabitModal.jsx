import { useEffect, useRef, useState } from 'react';
import { CheckIcon, XIcon } from './Icons';
import '../styles/modal.css';

export const HABIT_ACCENTS = [
  '#00f0ff',
  '#3b82f6',
  '#b026ff',
  '#39ff14',
  '#f59e0b',
  '#ec4899',
];

export default function HabitModal({
  isOpen,
  mode, // 'add' | 'edit' | 'delete'
  title,
  initialValue = '',
  initialColor = '#00f0ff',
  placeholder = 'e.g., 30 min Deep Work, Morning Run...',
  confirmText,
  onClose,
  onConfirm,
}) {
  const [rendered, setRendered] = useState(isOpen);
  const [closing, setClosing] = useState(false);
  const [value, setValue] = useState(initialValue);
  const [color, setColor] = useState(initialColor);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      setClosing(false);
      setValue(initialValue);
      setColor(initialColor || '#00f0ff');
      const timer = setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      }, 30);
      return () => clearTimeout(timer);
    } else if (rendered) {
      setClosing(true);
      const timer = setTimeout(() => {
        setRendered(false);
        setClosing(false);
      }, 180);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialValue, initialColor, rendered]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!rendered) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'delete') {
      onConfirm();
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed, color);
  };

  return (
    <div
      className={`modal-backdrop ${closing ? 'is-closing' : ''}`}
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-shimmer-top" />
        <form className="modal-body" onSubmit={handleSubmit}>
          <div className="modal-header">
            <h3 className="modal-title">{title}</h3>
            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close"
            >
              <XIcon size={16} />
            </button>
          </div>

          {mode === 'delete' ? (
            <p className="modal-confirm-text">
              {confirmText ||
                'Are you sure you want to delete this habit? All logs will be lost.'}
            </p>
          ) : (
            <>
              <div className="modal-field-group">
                <label className="modal-label">Habit Name</label>
                <input
                  ref={inputRef}
                  type="text"
                  className="modal-input"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={placeholder}
                  required
                />
              </div>

              <div className="modal-field-group">
                <label className="modal-label">Accent Glow</label>
                <div className="modal-swatches">
                  {HABIT_ACCENTS.map((swatch) => {
                    const isSelected = color.toLowerCase() === swatch.toLowerCase();
                    return (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setColor(swatch)}
                        className={`modal-swatch ${isSelected ? 'selected' : ''}`}
                        style={{
                          backgroundColor: swatch,
                          boxShadow: isSelected ? `0 0 16px ${swatch}` : `0 0 6px ${swatch}55`,
                          color: '#020617',
                        }}
                        aria-label={`Select color ${swatch}`}
                      >
                        {isSelected && <CheckIcon size={13} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div className="modal-actions">
            <button type="button" className="modal-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            {mode === 'delete' ? (
              <button type="submit" className="modal-btn-danger">
                Delete Habit
              </button>
            ) : (
              <button type="submit" className="modal-btn-primary" disabled={!value.trim()}>
                {mode === 'edit' ? 'Save Changes' : 'Create Habit'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
