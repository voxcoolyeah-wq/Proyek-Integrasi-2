const kinds = [
  ['audio', 'audioinput', 'Mikrofon'],
  ['video', 'videoinput', 'Kamera'],
]

// Pilihan mikrofon dan kamera, dipakai sebelum dan selama video call.
function CallDevices({ media, voice }) {
  return (
    <div className="call-devices">
      {(voice ? kinds.slice(0, 1) : kinds).map(([kind, deviceKind, label]) => {
        const options = media.devices.filter((item) => item.kind === deviceKind)
        return (
          <label key={kind}>
            {label}
            <select
              value={media.selected[kind]}
              disabled={options.length === 0}
              onChange={(event) => media.selectDevice(kind, event.target.value)}
            >
              {!media.selected[kind] && <option value="">{options.length ? 'Pilih perangkat' : 'Tidak tersedia'}</option>}
              {options.map((item, index) => (
                <option key={item.deviceId} value={item.deviceId}>
                  {item.label || `${label} ${index + 1}`}
                </option>
              ))}
            </select>
          </label>
        )
      })}
    </div>
  )
}

export default CallDevices
