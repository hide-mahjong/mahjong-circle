import type { Day, Hanchan, Member, Rule } from '../db/types'

export const BACKUP_APP = 'mahjong-circle'
export const BACKUP_VERSION = 2

export interface BackupData {
  app: typeof BACKUP_APP
  version: number
  exportedAt: string
  rules: Rule[]
  members: Member[]
  days: Day[]
  hanchans: Hanchan[]
}

export function makeBackup(data: Omit<BackupData, 'app' | 'version' | 'exportedAt'>): BackupData {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), ...data }
}

/**
 * 読み込んだファイルの中身を確かめる。
 * このアプリのバックアップでなければ、理由を書いたエラーを投げる
 */
export function parseBackup(text: string): BackupData {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('ファイルを読み取れませんでした。このアプリで書き出したファイルか確認してください')
  }
  const d = data as Partial<BackupData>
  if (d?.app !== BACKUP_APP) {
    throw new Error('このアプリのバックアップファイルではありません')
  }
  if (typeof d.version !== 'number' || d.version > BACKUP_VERSION) {
    throw new Error('新しいバージョンのアプリで書き出されたファイルです。アプリを更新してから読み込んでください')
  }
  for (const key of ['rules', 'members', 'days', 'hanchans'] as const) {
    if (!Array.isArray(d[key])) throw new Error('ファイルの中身が壊れています')
  }
  return d as BackupData
}

export function backupSummary(data: BackupData): string {
  return `成績表 ${data.days.length}日分（${data.hanchans.length}回戦）、メンバー ${data.members.length}人、ルール ${data.rules.length}件`
}
