import { useState } from 'react'
import Modal from '../components/Modal'
import { addItem, removeItem, updateItem } from '../api/store'
import { useList, useRefresh } from '../api/useList'
import {
  PAYMENT_METHODS,
  formatRupiah,
  getSubscriptionStatus,
  isSubscriptionRunning,
} from '../utils/subscriptionData'

const statusClass = (status) => status.toLowerCase().replaceAll(' ', '-')

const newForm = { userEmail: '', planId: '', paymentMethod: PAYMENT_METHODS[0].id }

// Kelola langganan pengguna: tambah, ubah masa aktif/kuota, dan hapus transaksi.
function SubscriberManager() {
  const subscriptions = useList('subscriptions')
  const users = useList('users')
  const plans = useList('plans').filter((plan) => plan.active && plan.price > 0)
  useRefresh('subscriptions,users')

  const [editing, setEditing] = useState(null) // null | 'new' | data langganan
  const [form, setForm] = useState(newForm)
  const [error, setError] = useState('')

  const openNew = () => {
    setForm({ ...newForm, planId: plans[0]?.id || '' })
    setError('')
    setEditing('new')
  }

  const openEdit = (item) => {
    setForm({
      endDate: item.endDate,
      sessionQuota: String(item.sessionQuota),
      quotaUsed: String(item.quotaUsed),
      autoRenew: item.autoRenew,
      status: item.status,
    })
    setError('')
    setEditing(item)
  }

  const close = () => setEditing(null)

  const set = (key) => (event) => {
    setForm({ ...form, [key]: event.target.value })
    setError('')
  }

  const handleCreate = () => {
    const user = users.find((item) => item.email === form.userEmail)
    if (!user || !form.planId) return 'Pilih pengguna dan paket.'

    const running = subscriptions.find(
      (item) => item.userEmail === user.email && isSubscriptionRunning(item)
    )
    if (running) {
      return `${user.name} masih punya paket ${running.planName} yang aktif. Ubah atau batalkan paket itu dulu.`
    }

    const plan = plans.find((item) => item.id === form.planId)
    addItem('subscriptions', {
      id: `SUB-${Date.now()}`,
      userEmail: user.email,
      userName: user.name,
      planId: plan.id,
      planName: plan.name,
      price: plan.price,
      sessionQuota: plan.sessionQuota,
      quotaUsed: 0,
      startDate: '',
      paymentMethod: form.paymentMethod,
      autoRenew: true,
      status: 'Aktif',
    })
    return ''
  }

  const handleUpdate = () => {
    const quota = Number(form.sessionQuota)
    const used = Number(form.quotaUsed)
    if (!form.endDate) return 'Isi tanggal berakhir.'
    if (form.endDate < editing.startDate) return 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
    if (used > quota) return 'Kuota terpakai tidak boleh melebihi kuota paket.'

    updateItem('subscriptions', editing.id, {
      endDate: form.endDate,
      sessionQuota: quota,
      quotaUsed: used,
      autoRenew: form.status === 'Dibatalkan' ? false : form.autoRenew,
      status: form.status,
    })
    return ''
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const problem = editing === 'new' ? handleCreate() : handleUpdate()
    if (problem) setError(problem)
    else close()
  }

  const handleDelete = (item) => {
    if (window.confirm(`Hapus transaksi ${item.planName} milik ${item.userName}? Data ini hilang permanen.`)) {
      removeItem('subscriptions', item.id)
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Pelanggan</h2>
          <p>Transaksi paket dari semua pengguna.</p>
        </div>
        <button type="button" className="pm-btn pm-btn-primary" onClick={openNew}>
          + Tambah Langganan
        </button>
      </div>

      {subscriptions.length === 0 ? (
        <div className="pm-empty">Belum ada pengguna yang berlangganan.</div>
      ) : (
        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Pengguna</th>
                <th>Paket</th>
                <th>Periode</th>
                <th>Kuota terpakai</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.userName}</strong>
                    <small>{item.userEmail}</small>
                  </td>
                  <td>
                    {item.planName}
                    <small>{formatRupiah(item.price)} · {item.paymentMethod}</small>
                  </td>
                  <td>
                    {item.startDate}
                    <small>s.d. {item.endDate}</small>
                  </td>
                  <td>{item.quotaUsed} / {item.sessionQuota}</td>
                  <td>
                    <span className={`pm-badge ${statusClass(getSubscriptionStatus(item))}`}>
                      {getSubscriptionStatus(item)}
                    </span>
                  </td>
                  <td>
                    <div className="pm-row-actions">
                      <button type="button" className="pm-btn pm-btn-ghost pm-btn-sm" onClick={() => openEdit(item)}>
                        Ubah
                      </button>
                      <button type="button" className="pm-btn pm-btn-danger pm-btn-sm" onClick={() => handleDelete(item)}>
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <Modal
          eyebrow="Langganan"
          title={editing === 'new' ? 'Tambah langganan' : `Ubah langganan ${editing.userName}`}
          onClose={close}
        >
          <form className="ks-form" onSubmit={handleSubmit} noValidate>
            {editing === 'new' ? (
              <>
                <label htmlFor="sm-user">Pengguna</label>
                <select id="sm-user" value={form.userEmail} onChange={set('userEmail')}>
                  <option value="">Pilih pengguna</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.email}>{user.name} ({user.email})</option>
                  ))}
                </select>

                <label htmlFor="sm-plan">Paket</label>
                <select id="sm-plan" value={form.planId} onChange={set('planId')}>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>{plan.name}, {formatRupiah(plan.price)}</option>
                  ))}
                </select>

                <label htmlFor="sm-pay">Metode pembayaran</label>
                <select id="sm-pay" value={form.paymentMethod} onChange={set('paymentMethod')}>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.id} value={method.id}>{method.label}</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <label htmlFor="sm-status">Status</label>
                <select id="sm-status" value={form.status} onChange={set('status')}>
                  <option>Aktif</option>
                  <option>Dibatalkan</option>
                </select>

                <label htmlFor="sm-end">Berlaku sampai</label>
                <input id="sm-end" type="date" value={form.endDate} onChange={set('endDate')} />

                <label htmlFor="sm-quota">Kuota sesi</label>
                <input id="sm-quota" type="number" min="0" max="50" value={form.sessionQuota} onChange={set('sessionQuota')} />

                <label htmlFor="sm-used">Kuota terpakai</label>
                <input id="sm-used" type="number" min="0" max="50" value={form.quotaUsed} onChange={set('quotaUsed')} />

                <label className="pm-check">
                  <input
                    type="checkbox"
                    checked={form.autoRenew}
                    onChange={(event) => setForm({ ...form, autoRenew: event.target.checked })}
                  />
                  Pengingat saat paket hampir berakhir
                </label>
              </>
            )}

            {error && <p className="pm-error" role="alert">{error}</p>}
            <button type="submit" className="pm-btn pm-btn-primary pm-btn-block">Simpan</button>
          </form>
        </Modal>
      )}
    </section>
  )
}

export default SubscriberManager
