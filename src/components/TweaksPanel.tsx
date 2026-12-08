import { useState, useEffect } from 'react';

export default function TweaksPanel() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('logs.dark');
    if (stored === '1') {
      setDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('logs.dark', dark ? '1' : '0');
  }, [dark]);

  return (
    <button
      type="button"
      className="tweaks"
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setDark(d => !d)}
    >
      <span className={`sw ${dark ? 'on' : ''}`} />
    </button>
  );
}
