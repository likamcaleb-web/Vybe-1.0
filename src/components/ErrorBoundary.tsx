import React from 'react';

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
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F7FF] dark:bg-[#0A0A0F] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#14141D] border border-black/10 dark:border-white/10 p-6 text-center space-y-4">
            <h1 className="text-xl font-display font-bold text-[#0A0A0F] dark:text-[#F5F7FF]">
              Something interrupted VYBE
            </h1>
            <p className="text-sm text-[#5A5F7A] dark:text-[#9CA1BA] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl vybe-gradient-bg text-white text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Reload VYBE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
