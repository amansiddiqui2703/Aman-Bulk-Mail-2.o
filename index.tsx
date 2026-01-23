import React, { Component, ErrorInfo, ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Explicit interfaces for Props and State to resolve TypeScript inheritance issues
interface GlobalErrorBoundaryProps {
  // Making children optional fixes the "missing in type '{}' but required" error when used with nested elements in JSX
  children?: ReactNode;
}

interface GlobalErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

// Error Boundary for the entire application to catch device-specific initialization errors
class GlobalErrorBoundary extends Component<GlobalErrorBoundaryProps, GlobalErrorBoundaryState> {
  // Explicitly initialize state property to fix "Property 'state' does not exist" errors
  public state: GlobalErrorBoundaryState = {
    hasError: false,
    error: null
  };

  // Explicitly declare props to fix "Property 'props' does not exist" errors in strict environments
  public readonly props: Readonly<GlobalErrorBoundaryProps>;

  constructor(props: GlobalErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  // Static method to update state when an error occurs - Mandatory for Error Boundaries
  public static getDerivedStateFromError(error: Error): GlobalErrorBoundaryState {
    return { hasError: true, error };
  }

  // Lifecycle method to log errors to console
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Critical System Failure:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-12 text-center font-sans">
          <div className="w-20 h-20 bg-rose-500/20 text-rose-500 rounded-3xl flex items-center justify-center mb-8 animate-pulse">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
          </div>
          <h1 className="text-white text-3xl font-black uppercase tracking-tighter mb-4">Kernel Panic</h1>
          <p className="text-slate-400 text-sm max-w-md font-medium leading-relaxed mb-8 uppercase tracking-widest">
            The application encountered a device-specific deployment error. This usually occurs due to missing environment configuration or restricted browser storage.
          </p>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 font-mono text-[10px] text-rose-300 text-left w-full max-w-lg mb-8 overflow-x-auto">
            {this.state.error?.toString()}
          </div>
          <button 
            onClick={() => window.location.reload()} 
            className="px-10 py-4 bg-indigo-600 text-white rounded-xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-indigo-500/20 hover:bg-indigo-500 transition-all"
          >
            Re-Initialize System
          </button>
        </div>
      );
    }
    // Accessing this.props.children is now correctly inferred through standard React.Component inheritance
    return this.props.children;
  }
}

const mountApp = () => {
  const rootElement = document.getElementById('root');
  if (!rootElement) return;

  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      {/* Nested App component is now correctly satisfied by the optional children prop in GlobalErrorBoundaryProps */}
      <GlobalErrorBoundary>
        <App />
      </GlobalErrorBoundary>
    </React.StrictMode>
  );
};

// Ensure DOM is fully ready before mounting to prevent device-specific race conditions
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountApp);
} else {
  mountApp();
}