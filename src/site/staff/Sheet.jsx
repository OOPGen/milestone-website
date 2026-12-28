import React, { useEffect, useRef } from 'react';

/** A panel over the page. The browser keeps the keyboard inside it, and puts
    focus back where it was when it closes. */
export default function Sheet({ title, onClose, small, children }) {
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={box} className={`staff-sheet ${small ? 'is-small' : ''}`} aria-labelledby="staff-sheet-name" onCancel={e => { e.preventDefault(); if (e.target === box.current) onClose(); }}>
      <div className="staff-head"><h2 id="staff-sheet-name">{title}</h2><button type="button" className="staff-close" onClick={onClose} aria-label="Close"><span aria-hidden="true" /></button></div>
      {children}
    </dialog>
  );
}
