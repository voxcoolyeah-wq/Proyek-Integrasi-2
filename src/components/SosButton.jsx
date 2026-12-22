import { useState } from 'react'
import './Public.css'
import Icon from './Icon'
import Modal from './Modal'

// Tombol bantuan darurat di halaman Masuk, Daftar, dan Lupa Password.
function SosButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button type="button" className="auth-sos" onClick={() => setOpen(true)} aria-label="Bantuan darurat">
        <Icon name="sos" size={20} />
        <span>SOS</span>
      </button>

      {open && (
        <Modal eyebrow="Bantuan darurat" title="Butuh bantuan sekarang?" onClose={() => setOpen(false)}>
          <p>
            Bila kamu berpikir untuk menyakiti diri sendiri atau sedang tidak aman, hubungi
            layanan krisis Kementerian Kesehatan. Kamu tidak harus menghadapinya sendiri.
          </p>
          <div className="pub-sos-actions">
            <a className="pm-btn pm-btn-primary" href="tel:119,8">Telepon 119, lalu tekan 8</a>
            <a className="pm-btn pm-btn-ghost" href="https://www.healing119.id" target="_blank" rel="noreferrer">
              Buka healing119.id
            </a>
          </div>
        </Modal>
      )}
    </>
  )
}

export default SosButton
