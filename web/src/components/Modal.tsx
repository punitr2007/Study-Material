import React, { useLayoutEffect, useRef } from 'react';

interface ModalProps {
  label: string;
  onClose: () => void;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/** Native modal dialog: the browser supplies the focus trap, Escape, inert background and focus return. */
export const Modal: React.FC<ModalProps> = ({ label, onClose, className = 'modal-content', style, children }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={className}
      style={style}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // StrictMode closes and reopens the dialog; only a close that sticks counts.
      onClose={() => !ref.current?.open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  );
};
