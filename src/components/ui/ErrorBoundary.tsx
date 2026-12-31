import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

/**
 * Top-level React Error Boundary preventing blank white screens if any view throws unexpectedly.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AIF UI ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-5">
          <div className="max-w-md w-full bg-surface border border-hairline rounded-2xl shadow-lg p-7 text-center border-t-4 border-t-navy-900">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-royal-50 text-navy-900 flex items-center justify-center mb-4">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-navy-900">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              The Agni Incubation Foundation portal encountered a temporary display issue. Please reload the page to continue.
            </p>
            {this.state.message && (
              <p className="mt-3 text-xs text-ink-muted bg-canvas border border-hairline rounded-lg px-3 py-2 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-navy-950 bg-gold-400 hover:bg-gold-500 rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
