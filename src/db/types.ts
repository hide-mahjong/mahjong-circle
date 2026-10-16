export type PlayerCount = 3 | 4

/** 丸め方式 */
export type Rounding = 'shisha-gonyu' | 'gosha-rokunyu'

/** トビ賞の受取人：飛ばした人／トップ */
export type TobiReceiver = 'tobashita' | 'top'

/** ルールの中身（対局日にはこの内容をそのまま記録する） */
export interface RuleSettings {
  players: PlayerCount
  /** 配給原点（持ち点） */
  startPoints: number
  /** 返し点 */
  returnPoints: number
  /** 着順ごとのウマ（1位から順に。人数と同じ長さ） */
  uma: number[]
  rounding: Rounding
  tobiEnabled: boolean
  tobiPrize: number
  tobiReceiver: TobiReceiver
  /** 0点ちょうどをトビとするか */
  zeroIsTobi: boolean
  /** レート：1ポイントあたりのG（0＝ノーレート、50＝テンゴ、100＝テンピン） */
  rate: number
  /** チップ1枚あたりのG（0＝チップなし） */
  chipValue: number
}

export interface Rule extends RuleSettings {
  id?: number
  name: string
}

export interface Member {
  id?: number
  name: string
}

/** 対局日（1日分の成績表） */
export interface Day {
  id?: number
  /** 日付（例：2026-10-16） */
  date: string
  players: PlayerCount
  ruleId: number
  ruleName: string
  /** 対局日を作った時点のルールの内容 */
  rule: RuleSettings
  /** 参加者（表の列の順） */
  memberIds: number[]
  /** チップの枚数（メンバーID → 枚数） */
  chips: Record<number, number>
  createdAt: number
}

export interface PlayerScore {
  memberId: number
  /** 素点（最終持ち点） */
  score: number
}

export interface TobiRecord {
  /** 飛んだ人 */
  memberId: number
  /** 飛ばした人（受取人が「トップ」のルールでは null） */
  byMemberId: number | null
}

/** 1回戦分の結果 */
export interface Hanchan {
  id?: number
  dayId: number
  /**
   * 打った人の素点。
   * 同点のときは、この並びで前にいる人を上位（上家）とする
   */
  results: PlayerScore[]
  /** 供託（リーチ棒の本数） */
  kyotaku: number
  tobi: TobiRecord[]
  createdAt: number
}
