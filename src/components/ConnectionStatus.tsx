import type { ConnectionState } from '@tensorpass/aiconnect';

export function ConnectionStatus({ state }: Readonly<{ state: ConnectionState }>) {
  const isConnected = state.status === 'connected';
  const label =
    state.status === 'connected'
      ? `Connected${state.providerName ? ` · ${state.providerName}` : ''}`
      : state.status === 'checking'
        ? 'Checking connection'
        : state.status === 'noWallet'
          ? 'Not connected'
          : state.status === 'disconnected'
            ? 'Disconnected'
            : state.status === 'connecting' || state.status === 'signingIn'
              ? 'Connecting'
              : 'Connection error';

  return (
    <span
      className={`connection-status${isConnected ? ' is-connected' : ''}${state.status === 'error' ? ' has-error' : ''}`}
      aria-live="polite"
      title={state.status === 'error' ? state.message : `TensorPass AI: ${label}`}
    >
      <span className="status-dot" aria-hidden="true" />
      <span className="status-provider">TensorPass AI</span>
      <span className="status-divider" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
