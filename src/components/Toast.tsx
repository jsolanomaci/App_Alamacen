import { useEffect, useState } from 'react';
import type { ToastType } from '../lib/types';
import { cn } from '../lib/utils';

interface ToastProps {
  message: string;
  type: ToastType;
  duration?: number;
  onClose: () => void;
}

export function Toast({ message, type, duration = 3000, onClose }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300); // Wait for transition
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!message) return null;

  return (
    <div className={cn('toast', visible && 'toast--visible', `toast--${type}`)}>
      {message}
    </div>
  );
}
