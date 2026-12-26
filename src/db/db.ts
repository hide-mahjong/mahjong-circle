import Dexie, { type EntityTable } from 'dexie'
import { makeBackup, type BackupData } from '../logic/backup'
import { adjustTobi } from '../logic/dayRule'
import { defaultRuleSettings } from '../logic/rules'
import type { Day, Hanchan, Member, Rule } from './types'

export const db = new Dexie('mahjong-circle') as Dexie & {
  rules: EntityTable<Rule, 'id'>
  members: EntityTable<Member, 'id'>
  days: EntityTable<Day, 'id'>
  hanchans: EntityTable<Hanchan, 'id'>
}

db.version(1).stores({
  rules: '++id, players',
  members: '++id, &name',
  games: '++id, date, players',
})

// 段階2：1回ずつの対局（games）から、対局日（days）＋回戦（hanchans）の形に変更。
// 段階1のデータは確認用なので引き継がない
db.version(2)
  .stores({
    games: null,
    days: '++id, date',
    hanchans: '++id, dayId',
  })
  .upgrade((tx) =>
    tx
      .table('rules')
      .toCollection()
      .modify((rule: Rule) => {
        rule.rate ??= 0
        rule.chipValue ??= 0
      }),
  )

// 初めて開いたときに、仕様書の例のルールを用意しておく
db.on('populate', (tx) => {
  tx.table('rules').bulkAdd([
    { name: '標準（4人打ち）', ...defaultRuleSettings(4) },
    { name: '標準（3人打ち）', ...defaultRuleSettings(3) },
  ])
})

/** 成績表のルールを変更し、入力済みの回戦のトビの記録も新しいルールに合わせる */
export async function changeDayRule(dayId: number, change: Pick<Day, 'ruleId' | 'ruleName' | 'rule'>) {
  await db.transaction('rw', db.days, db.hanchans, async () => {
    await db.days.update(dayId, change)
    await db.hanchans
      .where('dayId')
      .equals(dayId)
      .modify((h) => {
        h.tobi = adjustTobi(h, change.rule)
      })
  })
}

/** 対局日と、その日の回戦をまとめて削除する */
export async function deleteDay(dayId: number) {
  await db.transaction('rw', db.days, db.hanchans, async () => {
    await db.hanchans.where('dayId').equals(dayId).delete()
    await db.days.delete(dayId)
  })
}

/**
 * メンバーを統合する（source の対局・チップを target に移して、source を削除する）。
 * 同じ対局日に2人とも参加している場合は別人なので統合しない。そのときはその日付を返す
 */
export async function mergeMembers(sourceId: number, targetId: number): Promise<{ conflictDate?: string }> {
  return db.transaction('rw', db.days, db.hanchans, db.members, async () => {
    const days = (await db.days.toArray()).filter((d) => d.memberIds.includes(sourceId))
    const conflict = days.find((d) => d.memberIds.includes(targetId))
    if (conflict) return { conflictDate: conflict.date }

    const swap = (id: number) => (id === sourceId ? targetId : id)
    for (const day of days) {
      const chips = { ...day.chips }
      if (sourceId in chips) {
        chips[targetId] = chips[sourceId]
        delete chips[sourceId]
      }
      await db.days.update(day.id!, { memberIds: day.memberIds.map(swap), chips })
      const hanchans = await db.hanchans.where('dayId').equals(day.id!).toArray()
      for (const h of hanchans) {
        await db.hanchans.update(h.id!, {
          results: h.results.map((r) => ({ ...r, memberId: swap(r.memberId) })),
          tobi: h.tobi.map((t) => ({
            memberId: swap(t.memberId),
            byMemberId: t.byMemberId === null ? null : swap(t.byMemberId),
          })),
        })
      }
    }
    await db.members.delete(sourceId)
    return {}
  })
}

/** 全データをバックアップ用にまとめる */
export async function exportAll(): Promise<BackupData> {
  return makeBackup({
    rules: await db.rules.toArray(),
    members: await db.members.toArray(),
    days: await db.days.toArray(),
    hanchans: await db.hanchans.toArray(),
  })
}

/** 全データをバックアップの内容に置き換える */
export async function restoreAll(data: BackupData) {
  await db.transaction('rw', db.rules, db.members, db.days, db.hanchans, async () => {
    await Promise.all([db.rules.clear(), db.members.clear(), db.days.clear(), db.hanchans.clear()])
    await db.rules.bulkAdd(data.rules)
    await db.members.bulkAdd(data.members)
    await db.days.bulkAdd(data.days)
    await db.hanchans.bulkAdd(data.hanchans)
  })
}

/** 名前からメンバーIDを探し、いなければ新しく登録する */
export async function findOrAddMember(name: string): Promise<number> {
  const existing = await db.members.where('name').equals(name).first()
  return existing?.id ?? ((await db.members.add({ name })) as number)
}
