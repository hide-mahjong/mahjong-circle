export type PlayerCount = 3 | 4

/** 丸め方式 */
export type Rounding = 'shisha-gonyu' | 'gosha-rokunyu'

/** トビ賞の受取人：飛ばした人／トップ */
export type TobiReceiver = 'tobashita' | 'top'

/** ルールの中身（対局にはこの内容をそのまま記録する） */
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
}

export interface Rule extends RuleSettings {
  id?: number
  name: string
}

export interface Member {
  id?: number
  name: string
}

/** 座順ごとの結果（seats[0] が起家＝東） */
export interface SeatResult {
  memberId: number
  /** 素点（最終持ち点） */
  score: number
}

export interface TobiRecord {
  /** 飛んだ人の座順 */
  seat: number
  /** 飛ばした人の座順（受取人が「トップ」のルールでは null） */
  bySeat: number | null
}

export interface Game {
  id?: number
  /** 日付（例：2026-10-16） */
  date: string
  players: PlayerCount
  ruleId: number
  ruleName: string
  /** 保存した時点のルールの内容 */
  rule: RuleSettings
  seats: SeatResult[]
  /** 供託（リーチ棒の本数） */
  kyotaku: number
  tobi: TobiRecord[]
  createdAt: number
  updatedAt: number
}
