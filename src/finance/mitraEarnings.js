import { chartMonths, currentMonth, periodLabel, shiftMonth } from './financeSummary'

// Penghasilan dihitung di bulan sesi berlangsung, setelah sesi ditandai Selesai.
export function earningsIn(transactions, month) {
  return transactions
    .filter((item) => item.counted && item.sessionDate?.startsWith(month))
    .reduce((sum, item) => sum + item.releasedShare, 0)
}

export function mitraTrend(transactions) {
  return chartMonths(currentMonth()).map((month) => ({
    label: periodLabel(month, 'short').split(' ')[0],
    title: periodLabel(month),
    values: [earningsIn(transactions, month)],
  }))
}

export function thisMonth(transactions) {
  const month = currentMonth()
  return {
    month,
    now: earningsIn(transactions, month),
    before: earningsIn(transactions, shiftMonth(month, -1)),
  }
}
