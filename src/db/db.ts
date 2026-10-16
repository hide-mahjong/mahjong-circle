import Dexie, { type EntityTable } from 'dexie'
import { defaultRuleSettings } from '../logic/rules'
import type { Game, Member, Rule } from './types'

export const db = new Dexie('mahjong-circle') as Dexie & {
  rules: EntityTable<Rule, 'id'>
  members: EntityTable<Member, 'id'>
  games: EntityTable<Game, 'id'>
}

db.version(1).stores({
  rules: '++id, players',
  members: '++id, &name',
  games: '++id, date, players',
})

// 初めて開いたときに、仕様書の例のルールを用意しておく
db.on('populate', (tx) => {
  tx.table('rules').bulkAdd([
    { name: '標準（4人打ち）', ...defaultRuleSettings(4) },
    { name: '標準（3人打ち）', ...defaultRuleSettings(3) },
  ])
})
