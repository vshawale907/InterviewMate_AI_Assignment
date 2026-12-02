import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught error:', error, info);
    }
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-cream px-4">
          <div className="w-full max-w-md rounded-[18px] border border-sand bg-ivory p-8 text-center shadow-card">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[12px] border border-status-error/25 bg-[#F9E3E0] text-status-error">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="font-serif text-2xl text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-ink-secondary">{this.state.errorMessage}</p>
            <div className="mt-6 flex justify-center">
              <Button onClick={this.handleReload} leftIcon={<RefreshCw className="h-4 w-4" />}>
                Reload Application
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
