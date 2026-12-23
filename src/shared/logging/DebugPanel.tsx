/** Developer tool, shown in debug mode only. Not translated on purpose. */

import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { debugMode, getEntries, subscribe, type LogLevel } from './logger';

const buttonStyle: CSSProperties = {
  minHeight: 'var(--target-floor)',
  minWidth: 'var(--target-floor)',
  padding: '0 12px',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-sm)',
  background: 'var(--color-panel)',
  color: 'var(--color-text)',
  cursor: 'pointer',
};

/** `navigator.clipboard` is unavailable over plain HTTP on the home network. */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const area = document.createElement('textarea');
  area.value = text;
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

function Panel() {
  const entries = useSyncExternalStore(subscribe, getEntries);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<LogLevel | 'all'>('all');
  const [copied, setCopied] = useState(false);
  const shown = filter === 'all' ? entries : entries.filter((entry) => entry.level === filter);

  const copy = () => {
    copyText(JSON.stringify(shown, null, 2))
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  return (
    <div style={{ position: 'fixed', right: 12, bottom: 84, zIndex: 300, textAlign: 'right' }}>
      {open && (
        <section
          aria-label="Debug log"
          style={{
            width: 'min(520px, calc(100vw - 24px))',
            maxHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginBottom: 8,
            padding: 12,
            textAlign: 'left',
            background: 'var(--color-panel)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow-raised)',
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              aria-label="Filter by level"
              value={filter}
              onChange={(event) => {
                setFilter(event.target.value as LogLevel | 'all');
                setCopied(false);
              }}
              style={buttonStyle}
            >
              <option value="all">all</option>
              <option value="debug">debug</option>
              <option value="info">info</option>
              <option value="warn">warn</option>
              <option value="error">error</option>
            </select>
            <button type="button" onClick={copy} style={buttonStyle}>
              {copied ? 'Copied' : 'Copy'}
            </button>
            <span style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
              {shown.length} entries
            </span>
          </div>
          <ol
            style={{
              margin: 0,
              padding: 0,
              listStyle: 'none',
              overflow: 'auto',
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              wordBreak: 'break-all',
            }}
          >
            {[...shown].reverse().map((entry, index) => (
              <li key={shown.length - index} style={{ borderTop: '1px solid var(--color-border)', padding: '4px 0' }}>
                <strong>{entry.level}</strong> {entry.timestamp.slice(11, 19)} {entry.event}{' '}
                {entry.message} {entry.reqId && `reqId=${entry.reqId}`}{' '}
                {entry.data && JSON.stringify(entry.data)}
              </li>
            ))}
          </ol>
        </section>
      )}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setCopied(false);
        }}
        style={{ ...buttonStyle, boxShadow: 'var(--shadow-raised)' }}
      >
        Debug
      </button>
    </div>
  );
}

export function DebugPanel() {
  return debugMode ? <Panel /> : null;
}
