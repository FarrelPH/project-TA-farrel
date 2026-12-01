import { Component } from 'react';
import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('e-RKK error:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, fontFamily: 'Segoe UI, Arial, sans-serif' }}>
          <h2 style={{ color: '#a00' }}>Aplikasi gagal dimuat</h2>
          <p>Error: {this.state.error.message}</p>
          <p style={{ color: '#666' }}>
            Coba refresh (Ctrl+R). Kalau masih muncul, kirim teks error ini ke developer.
          </p>
          <button onClick={() => window.location.reload()}>Refresh</button>
        </div>
      );
    }
    return this.props.children;
  }
}
