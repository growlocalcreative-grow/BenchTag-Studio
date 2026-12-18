import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendlyMessage = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        friendlyMessage = `Cloud sync permission error (${parsed.operationType || 'access'}): ${parsed.error}`;
      }
    } catch {
      // Plain error string
    }
    return { hasError: true, message: friendlyMessage };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8F8F7] p-6">
          <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-8">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h1 className="text-xl font-bold text-stone-900">Something interrupted your workshop</h1>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">{this.state.message}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
              >
                <RotateCcw className="h-4 w-4" />
                Reload App
              </button>
              <a
                href="/"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50"
              >
                Back to Home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
