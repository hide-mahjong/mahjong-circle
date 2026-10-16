import Dexie, { type EntityTable } from 'dexie'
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

/** 対局日と、その日の回戦をまとめて削除する */
export async function deleteDay(dayId: number) {
  await db.transaction('rw', db.days, db.hanchans, async () => {
    await db.hanchans.where('dayId').equals(dayId).delete()
    await db.days.delete(dayId)
  })
}

/** 名前からメンバーIDを探し、いなければ新しく登録する */
export async function findOrAddMember(name: string): Promise<number> {
  const existing = await db.members.where('name').equals(name).first()
  return existing?.id ?? ((await db.members.add({ name })) as number)
}
