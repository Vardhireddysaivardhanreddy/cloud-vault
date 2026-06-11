import React, { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

let toastId = 0;
let addToastGlobal = null;

// Global toast function so any component can trigger toasts
export function showToast(message, type = 'success') {
  if (addToastGlobal) {
    addToastGlobal({ id: ++toastId, message, type });
  }
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    addToastGlobal = (toast) => {
      setToasts(prev => [...prev, toast]);
      // Auto-remove after 3.5 seconds
      setTimeout(() => {
        setToasts(prev => prev.map(t =>
          t.id === toast.id ? { ...t, exiting: true } : t
        ));
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== toast.id));
        }, 250);
      }, 3500);
    };
    return () => { addToastGlobal = null; };
  }, []);

  const removeToast = (id) => {
    setToasts(prev => prev.map(t =>
      t.id === id ? { ...t, exiting: true } : t
    ));
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 250);
  };

  const icons = {
    success: <CheckCircle className="toast-icon success" size={20} />,
    error: <AlertCircle className="toast-icon error" size={20} />,
    info: <Info className="toast-icon info" size={20} />,
    warning: <AlertTriangle className="toast-icon warning" size={20} />
  };

  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`toast ${toast.exiting ? 'exiting' : ''}`}
        >
          {icons[toast.type] || icons.info}
          <span className="toast-message">{toast.message}</span>
          <button className="toast-close" onClick={() => removeToast(toast.id)}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
