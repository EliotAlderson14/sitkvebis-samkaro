import bank from './questions.json' with { type: 'json' }

export const TOTAL = 25
export const KEY = 'sitkvebi.v1'
export const byId = new Map(bank.map((q) => [q.id, q]))
export type Card = { id: string; options: string[]; pick?: number }
export type State = {
  view: 'home' | 'quiz' | 'result' | 'review'
  sound: boolean
  best: number
  games: number
  discovered: string[]
  seen: string[]
  round: Card[]
  index: number
}
export const initial: State = {
  view: 'home',
  sound: true,
  best: 0,
  games: 0,
  discovered: [],
  seen: [],
  round: [],
  index: 0,
}
export const question = (card: Card) => byId.get(card.id)!
export const right = (card: Card) =>
  card.pick !== undefined && card.options[card.pick] === question(card).correct
export const score = (s: State) => s.round.filter(right).length
export const finished = (s: State) =>
  s.round.length === TOTAL && s.round.every((c) => c.pick !== undefined)
export const message = (points: number) =>
  points === 25
    ? 'შესანიშნავია! ქართული ენის ნამდვილი მცოდნე ხარ!'
    : points >= 20
      ? 'ყოჩაღ! შესანიშნავი შედეგია!'
      : points >= 15
        ? 'კარგი შედეგია! კიდევ ცოტაოდენი ვარჯიში და უკეთეს შედეგსაც მიაღწევ.'
        : points >= 10
          ? 'არ დანებდე! ცოდნა ვარჯიშით უმჯობესდება.'
          : 'სცადე თავიდან და აღმოაჩინე მეტი ახალი სიტყვა!'

export function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as State
    if (
      s &&
      ['home', 'quiz', 'result', 'review'].includes(s.view) &&
      Array.isArray(s.seen) &&
      Array.isArray(s.discovered) &&
      Array.isArray(s.round) &&
      (s.round.length === 0
        ? s.view === 'home'
        : s.round.length === TOTAL &&
          s.round[s.index] &&
          s.round.every(
            (c) =>
              byId.has(c.id) &&
              c.options.length === 4 &&
              new Set(c.options).size === 4 &&
              c.options.every((a) => question(c).answers.includes(a)) &&
              (c.pick === undefined ||
                (Number.isInteger(c.pick) && !!c.options[c.pick])),
          ) &&
          (s.view === 'home' || s.view === 'quiz' || finished(s)))
    )
      return s
  } catch {
    /* Corrupt or unavailable browser storage */
  }
  return initial
}

function shuffle<T>(input: T[]) {
  const items = input.slice()
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

// Alternate categories in random order, keeping near-equal counts while available.
function draw(pool: typeof bank, size: number) {
  const buckets = new Map<string, typeof bank>()
  for (const q of shuffle(pool)) {
    if (!buckets.has(q.category)) buckets.set(q.category, [])
    buckets.get(q.category)!.push(q)
  }
  const picked: typeof bank = []
  while (picked.length < Math.min(pool.length, size)) {
    for (const bucket of shuffle([...buckets.values()])) {
      if (bucket.length && picked.length < size) picked.push(bucket.pop()!)
    }
  }
  return shuffle(picked)
}

// Only a card actually displayed advances the current cycle.
function reveal(s: State, index: number): State {
  const id = s.round[index].id
  const seen = s.seen.length === bank.length ? [] : s.seen
  return {
    ...s,
    view: 'quiz',
    index,
    seen: [...seen, id],
    discovered: s.discovered.includes(id)
      ? s.discovered
      : [...s.discovered, id],
  }
}
export function start(s: State): State {
  if (s.round.length && !finished(s)) return { ...s, view: 'quiz' }
  const unseen = bank.filter((q) => !s.seen.includes(q.id))
  const first = draw(unseen, TOTAL)
  // A partial cycle ends before the next begins. Exclude the current and previous
  // rounds from the refill when possible so a boundary never yields a duplicate.
  const blocked = new Set([...first, ...s.round].map((q) => q.id))
  const refill = draw(
    bank.filter((q) => !blocked.has(q.id)),
    TOTAL - first.length,
  )
  const round = [...first, ...refill].map((q) => ({
    id: q.id,
    options: shuffle(q.answers),
  }))
  return reveal({ ...s, round }, 0)
}

export function answer(s: State, pick: number): State {
  const card = s.round[s.index]
  if (
    s.view !== 'quiz' ||
    !card ||
    card.pick !== undefined ||
    !card.options[pick]
  )
    return s
  const next = {
    ...s,
    round: s.round.map((c) => (c === card ? { ...c, pick } : c)),
  }
  if (finished(next)) {
    next.best = Math.max(s.best, score(next))
    next.games++
  }
  return next
}

export function advance(s: State): State {
  if (s.view !== 'quiz' || s.round[s.index].pick === undefined) return s
  return finished(s) ? { ...s, view: 'result' } : reveal(s, s.index + 1)
}
