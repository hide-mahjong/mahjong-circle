/** 今日の日付（例：2026-10-16） */
export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 表示用（例：2026/10/16） */
export function formatDate(date: string): string {
  return date.replaceAll('-', '/')
}
