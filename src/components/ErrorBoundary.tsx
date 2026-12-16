import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Changing this key (e.g. the route) clears a previous error. */
  resetKey: string;
}
interface State {
  error: Error | null;
  resetKey: string;
}

/** Keeps a failure in one page from blanking the whole application. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.resetKey ? { error: null, resetKey: props.resetKey } : null;
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) console.error(error, info.componentStack);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container page-head" role="alert">
        <p className="eyebrow">Something went wrong</p>
        <h1>This section could not be displayed</h1>
        <p className="lede">{this.state.error.message}</p>
        <div className="cluster" style={{ marginTop: 'var(--s-4)' }}>
          <button type="button" className="btn btn--primary" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
          <a className="btn" href="/">
            Go to the start
          </a>
        </div>
      </div>
    );
  }
}
