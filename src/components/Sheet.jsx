import { useEffect, useRef } from 'react';

// Bottom sheet on phones, centered panel on wider screens. Built on <dialog> for
// focus trapping, Escape-to-close and correct screen-reader semantics.
export default function Sheet({ open, onClose, labelledBy, dismissible = true, className = '', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) onClose?.();
      }}
      onClick={(e) => {
        if (dismissible && e.target === ref.current) onClose?.(); // backdrop tap
      }}
    >
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
