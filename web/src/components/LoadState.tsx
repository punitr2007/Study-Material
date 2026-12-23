import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadStateProps {
  /** What is loading, e.g. "GATE questions" */
  what: string;
  error?: string | null;
  onRetry?: () => void;
}

export const LoadState: React.FC<LoadStateProps> = ({ what, error, onRetry }) =>
  error ? (
    <div className="load-state" role="alert">
      <h2>Could not load {what}</h2>
      <p>{error}</p>
      {onRetry && <button type="button" className="btn-action" onClick={onRetry}>Try again</button>}
    </div>
  ) : (
    <div className="load-state" role="status">
      <Loader2 size={24} className="spin-animation" />
      <p>Loading {what}</p>
    </div>
  );
