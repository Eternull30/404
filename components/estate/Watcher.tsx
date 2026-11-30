'use client';

import React, { Component, ReactNode, Suspense, lazy } from 'react';
import { WatcherFallback } from './watcher/WatcherFallback';

const LazyWatcherGame = lazy(() =>
  import('./watcher/WatcherGame').then((mod) => ({ default: mod.WatcherGame }))
);

interface WatcherErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface WatcherErrorBoundaryState {
  hasError: boolean;
}

class WatcherErrorBoundary extends Component<
  WatcherErrorBoundaryProps,
  WatcherErrorBoundaryState
> {
  constructor(props: WatcherErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WatcherErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface WatcherProps {
  anomalyIndex: number;
  calmMode: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function Watcher({
  anomalyIndex,
  calmMode,
  soundEnabled,
  onToggleSound,
}: WatcherProps) {
  const loadingScreen = (
    <div className="watcher-loading-screen" role="status">
      <div className="watcher-loading-box">
        <p className="watcher-trial-kicker">THE WATCHER</p>
        <p className="watcher-loading-text">Entering the parlor...</p>
      </div>
    </div>
  );

  const fallbackView = (
    <WatcherFallback
      anomalyIndex={anomalyIndex}
      soundEnabled={soundEnabled}
      calmMode={calmMode}
      onToggleSound={onToggleSound}
    />
  );

  return (
    <WatcherErrorBoundary fallback={fallbackView}>
      <Suspense fallback={loadingScreen}>
        <LazyWatcherGame
          anomalyIndex={anomalyIndex}
          soundEnabled={soundEnabled}
          calmMode={calmMode}
          onToggleSound={onToggleSound}
        />
      </Suspense>
    </WatcherErrorBoundary>
  );
}
