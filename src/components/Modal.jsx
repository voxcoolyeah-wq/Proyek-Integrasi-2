import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import '../styles/Premium.css'

// Jendela form/detail bersama. Dirender ke body agar tidak ikut animasi halaman.
function Modal({ eyebrow, title, onClose, children }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  return createPortal(
    <div
      className="pm-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="pm-modal" role="dialog" aria-modal="true" aria-labelledby="pm-modal-title">
        <button type="button" className="pm-modal-close" onClick={onClose} aria-label="Tutup">
          ×
        </button>
        {eyebrow && <span className="pm-eyebrow">{eyebrow}</span>}
        <h2 id="pm-modal-title">{title}</h2>
        {children}
      </div>
    </div>,
    document.body
  )
}

export default Modal
