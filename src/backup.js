import { storage } from './storage.js'

export const progressKeys = ['session','regular-session','prefs','stars','review','scratch','concepts','paper','annotations','flags']

export function downloadJSON(name, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const string = value => typeof value === 'string'
const day = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max

export function validateBackup(file, bank) {
  if (!object(file) || file.app !== 'MacroLab' || file.version !== 1 || !object(file.data)) throw Error()
  const id = value => Number.isInteger(value) && bank.byId.has(value)
  const ids = value => Array.isArray(value) && value.every(id)
  const keyed = (value, valid) => object(value) && Object.entries(value).every(([key, item]) =>
    String(Number(key)) === key && id(Number(key)) && valid(item, Number(key)))
  const choices = (value, q) => Array.isArray(value) && new Set(value).size === value.length &&
    value.every(key => typeof key === 'string' && Object.hasOwn(q.options || {}, key))
  const optional = (value, check) => value == null || check(value)
  const chapter = value => bank.chapters.some(item => item.chapter === value)
  const range = obj => integer(obj.from,bank.min,bank.max) && integer(obj.to,obj.from,bank.max)
  const boolean = value => typeof value === 'boolean'
  const session = value => object(value) && ids(value.ids) && integer(value.index,0,value.ids.length-1) &&
    optional(value.mode, m => ['paper','due','notebook','problems','related','journey'].includes(m)) &&
    object(value.config) && range(value.config) && ['mcq','problem','all'].includes(value.config.type) &&
    Array.isArray(value.config.chapters) && value.config.chapters.every(chapter) &&
    boolean(value.config.randomQuestions) && boolean(value.config.randomOptions) &&
    keyed(value.attempts, (attempt, qid) => {
      const q = bank.byId.get(qid)
      return object(attempt) && choices(attempt.order, q) && choices(attempt.selected, q) && boolean(attempt.revealed) &&
        ['pendingRecall','quickShown','noteOpen','cloze'].every(key => optional(attempt[key], boolean)) &&
        optional(attempt.recallText, string) && optional(attempt.clozeOpen, a =>
          Array.isArray(a) && a.every(i => integer(i,1,7))) &&
        optional(attempt.problemRating, rating => ['solved','partial','unsolved'].includes(rating))
    })
  const validators = {
    session, 'regular-session': session, stars: ids, flags: ids,
    prefs: p => object(p) && ['dark','light'].includes(p.theme) && boolean(p.instant) &&
      ['recall','cloze'].every(k => optional(p[k], boolean)) &&
      ['goal','newPerDay'].every(k => optional(p[k], v => integer(v,0,850))) &&
      optional(p.textSize, v => ['normal','large','extra'].includes(v)),
    review: map => keyed(map, e => object(e) && ['new','learning','mastered'].includes(e.status) &&
      ['due','lastStudyDay','firstStudyDay','lastFlashDay'].every(k => optional(e[k],day)) &&
      optional(e.studyDays, a => Array.isArray(a) && a.every(day)) &&
      optional(e.reason,string) && optional(e.step,n => integer(n,-1,4)) &&
      optional(e.mistakes,n => integer(n,0,Number.MAX_SAFE_INTEGER)) &&
      optional(e.firstReviewCorrectAt,n => integer(n,0,Number.MAX_SAFE_INTEGER)) &&
      ['inNotebook','needsReview'].every(k => optional(e[k],boolean))),
    annotations: map => keyed(map, v => object(v) && optional(v.note,string) && optional(v.mnemonic,string)),
    scratch: map => keyed(map, string),
    concepts: map => object(map) && Object.values(map).every(string),
    paper: p => object(p) && range(p) && optional(p.sequence,string) &&
      keyed(p.picks,(v,qid) => choices(v,bank.byId.get(qid))) && Array.isArray(p.results) &&
      p.results.every(row => object(row) && id(row.id) && boolean(row.matched))
  }
  const data = {}
  for (const key of progressKeys) {
    const value = file.data[key]
    if (value != null && !validators[key](value)) throw Error()
    data[key] = value ?? null
  }
  return data
}

export function backupData() {
  return { app: 'MacroLab', version: 1, exportedAt: new Date().toISOString(),
    data: Object.fromEntries(progressKeys.map(key => [key, storage.read(key,null)])) }
}
