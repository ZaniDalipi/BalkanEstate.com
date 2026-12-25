import React, { Component, ErrorInfo } from 'react';
import i18n from '@/src/i18n';
import { SoftIcon } from '@/src/shared/illustrations';

/**
 * Error Boundary for Google Maps
 * Catches errors and provides retry or fallback options
 */
interface MapErrorBoundaryProps {
  children: React.ReactNode;
  onFallbackToLeaflet: () => void;
}

interface MapErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  retryCount: number;
}

export class MapErrorBoundary extends Component<MapErrorBoundaryProps, MapErrorBoundaryState> {
  constructor(props: MapErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, retryCount: 0 };
  }

  static getDerivedStateFromError(error: Error): Partial<MapErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error boundary caught map loading error
  }

  handleRetry = () => {
    this.setState(prev => ({
      hasError: false,
      error: null,
      retryCount: prev.retryCount + 1
    }));
  };

  handleFallback = () => {
    this.props.onFallbackToLeaflet();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <div className="text-center p-6 max-w-md">
            <SoftIcon name="warning" className="w-16 h-16 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{i18n.t('search:ui.mapComponent.mapLoadingError', 'Map Loading Error')}</h3>
            <p className="text-gray-500 text-sm mb-4">
              {this.state.error?.message || i18n.t('search:ui.mapComponent.unableToLoadTheMap', 'Unable to load the map. This might be a temporary issue.')}
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {this.state.retryCount < 3 && (
                <button
                  onClick={this.handleRetry}
                  className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
                >
                  {i18n.t('search:ui.mapComponent.tryAgain', 'Try Again (')}{3 - this.state.retryCount} {i18n.t('search:ui.mapComponent.left', 'left)')}
                </button>
              )}
              <button
                onClick={this.handleFallback}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
              >
                {i18n.t('search:ui.mapComponent.useAlternativeMap', 'Use Alternative Map')}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
