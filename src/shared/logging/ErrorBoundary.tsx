import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useI18n } from '../../i18n';
import { flush, getLastFailedRequestId, log } from './logger';

function Fallback({ requestId }: { requestId?: string }) {
  const { t } = useI18n();
  return (
    <main role="alert" style={{ maxWidth: 420, margin: '15vh auto', padding: 24, textAlign: 'center' }}>
      <h1>{t('errorTitle')}</h1>
      <p>{t('errorBody')}</p>
      {requestId && (
        <p style={{ color: 'var(--color-text-muted)', wordBreak: 'break-all' }}>
          {t('requestId')}: {requestId}
        </p>
      )}
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          minHeight: 'var(--target-min)',
          padding: '0 24px',
          border: 'none',
          borderRadius: 'var(--radius-sm)',
          background: 'var(--color-primary-strong)',
          color: 'var(--color-on-primary)',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {t('reload')}
      </button>
    </main>
  );
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    log.error('ui.render_error', {
      message: error.message,
      stack: error.stack?.slice(0, 700),
      componentStack: info.componentStack?.slice(0, 700),
    });
    flush();
  }

  render() {
    return this.state.failed ? (
      <Fallback requestId={getLastFailedRequestId()} />
    ) : (
      this.props.children
    );
  }
}
