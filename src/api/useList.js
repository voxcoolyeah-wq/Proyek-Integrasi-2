import { useEffect, useSyncExternalStore } from 'react'
import { DATA_EVENT, getList, refreshLists } from './store'

function subscribe(onChange) {
  window.addEventListener(DATA_EVENT, onChange)
  return () => window.removeEventListener(DATA_EVENT, onChange)
}

// Baca satu daftar dari database. Tampilan ikut berubah setiap kali data
// ditambah, diubah, dihapus, atau disegarkan dari server.
export function useList(name) {
  return useSyncExternalStore(subscribe, () => getList(name))
}

// Ambil data terbaru dari server saat halaman dibuka.
// names: daftar nama data dipisah koma, misalnya 'communityPosts,communityReports'.
export function useRefresh(names) {
  useEffect(() => {
    refreshLists(names.split(','))
  }, [names])
}
