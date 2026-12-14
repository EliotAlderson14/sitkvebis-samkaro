import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
  animate,
} from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleCheck,
  CircleHelp,
  CircleX,
  Gamepad2,
  House,
  Lightbulb,
  ChartNoAxesColumnIncreasing,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  advance,
  answer,
  byId,
  finished,
  KEY,
  load,
  message,
  question,
  right,
  score,
  start,
  TOTAL,
  type State,
} from './game'
import { play } from './sound'
import panorama from './assets/tbilisi.webp'
import '@fontsource-variable/noto-sans-georgian/standard.css'
import '@fontsource-variable/noto-serif-georgian'
import './style.css'
import './city.css'

type Modal = 'stats' | 'help'
type Props = { s: State }
const ease = [0.22, 1, 0.36, 1] as const

function Mark() {
  return (
    <div className="mark" aria-label="აბგ">
      <span>ა</span>
      <span>ბ</span>
      <span>გ</span>
      <svg viewBox="0 0 28 28" aria-hidden="true">
        {[0, 45, 90, 135].map((n) => (
          <path
            key={n}
            d="M14 0V28"
            stroke="currentColor"
            strokeWidth="5.4"
            transform={'rotate(' + n + ' 14 14)'}
          />
        ))}
      </svg>
    </div>
  )
}
function Home({ s, begin }: Props & { begin: () => void }) {
  const ongoing = s.round.length > 0 && !finished(s)
  return (
    <div className="landing">
      <div className="poster">
        <div className="intro">
          <h1>
            {['სიტყვების', 'სამყარო'].map((t, i) => (
              <span key={t} className="line">
                <motion.span
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.6, delay: i * 0.07, ease }}
                >
                  {t}
                  {i === 0 ? ' ' : null}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.17, ease }}
          >
            გამოსცადე შენი ცოდნა და აღმოაჩინე სიტყვების ნამდვილი მნიშვნელობა!
          </motion.p>
        </div>
        <motion.div
          className="drawing"
          aria-hidden="true"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease }}
        >
          <img width="2172" height="724" src={panorama} alt="" />
          <i className="letter one">ა</i>
          <i className="letter two">შ</i>
          <i className="letter three">ხ</i>
          <i className="letter four">მ</i>
        </motion.div>
        <motion.div
          className="play"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.21, duration: 0.4, ease }}
        >
          <button onClick={begin} className="primary hero">
            {ongoing ? 'თამაშის გაგრძელება' : 'თამაშის დაწყება'}
            <ArrowRight />
          </button>
        </motion.div>
      </div>
      <footer>
        <div>
          ავტორები: <strong>ნიკა კოპალიანი, ლუკა შერგელაშვილი და ნინი ძნელაძე</strong>
        </div>
      </footer>
    </div>
  )
}

function Quiz({
  s,
  pick,
  next,
}: Props & { pick: (i: number) => void; next: () => void }) {
  const card = s.round[s.index],
    q = question(card),
    done = card.pick !== undefined,
    correct = right(card)
  const nextRef = useRef<HTMLButtonElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (done) {
      if (
        document.activeElement?.matches(':focus-visible') ||
        document.activeElement === document.body
      )
        nextRef.current?.focus({ preventScroll: true })
      nextRef.current?.scrollIntoView({
        block: 'nearest',
        behavior: reduce ? 'instant' : 'smooth',
      })
    }
  }, [done, reduce])
  return (
    <motion.section
      layout="position"
      transition={{ layout: { duration: 0.26, ease } }}
      className="panel quiz"
    >
      <div className="flex items-center justify-between font-semibold">
        <span>
          კითხვა {s.index + 1}/{TOTAL}
        </span>
        <span className="ink flex items-center gap-2">
          <Trophy size={19} /> ქულა: {score(s)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="თამაშის პროგრესი"
        aria-valuemin={0}
        aria-valuemax={TOTAL}
        aria-valuenow={s.index + 1}
        className="meter"
      >
        <motion.div
          animate={{ scaleX: (s.index + 1) / TOTAL }}
          initial={{ scaleX: 0 }}
          transition={{ duration: 0.45, ease }}
        />
      </div>
      <motion.div
        key={card.id}
        initial={{ opacity: 0, y: 13 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease }}
      >
        <div className="question" aria-live="polite" aria-atomic="true">
          <div className="category">
            <BookOpen size={17} />
            {q.category}
          </div>
          <h1 tabIndex={-1} className={q.word.length > 11 ? 'long' : ''}>
            {q.word}
          </h1>
          <p>რას ნიშნავს მოცემული სიტყვა?</p>
        </div>
        <div className="answers">
          {card.options.map((a, i) => {
            const good = done && a === q.correct,
              bad = done && i === card.pick && !good
            return (
              <button
                key={i}
                disabled={done}
                onClick={() => pick(i)}
                aria-keyshortcuts={String(i + 1)}
                className={
                  'option ' + (good ? 'good' : bad ? 'bad' : done ? 'idle' : '')
                }
              >
                <span className="key">
                  {good ? <Check /> : bad ? <X /> : i + 1}
                </span>
                <span>{a}</span>
                {good && <span className="sr-only">სწორი პასუხი</span>}
                {bad && <span className="sr-only">შენი პასუხი არასწორია</span>}
              </button>
            )
          })}
        </div>
        <div role="status">
          {done && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="feedback"
            >
              <div>
                <strong className={correct ? 'green' : 'red'}>
                  {correct ? <CircleCheck /> : <CircleX />}
                  {correct ? 'სწორია!' : 'არასწორია!'}
                </strong>
                <p>
                  <b>{q.word}</b> — {q.correct}. {q.explanation}
                </p>
              </div>
              <button ref={nextRef} className="primary" onClick={next}>
                {s.index === TOTAL - 1 ? 'შედეგების ნახვა' : 'შემდეგი კითხვა'}{' '}
                <ArrowRight size={20} />
              </button>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.section>
  )
}

function Result({
  s,
  begin,
  go,
}: Props & { begin: () => void; go: (v: State['view']) => void }) {
  const n = score(s),
    reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? n : 0)
  useEffect(() => {
    if (reduce) {
      setShown(n)
      return
    }
    const counter = animate(0, n, {
      duration: 1.1,
      ease,
      onUpdate: (v) => setShown(Math.round(v)),
    })
    return () => counter.stop()
  }, [n, reduce])
  return (
    <section className="panel result">
      {n >= 20 && !reduce && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 50 }, (_, i) => (
            <i
              key={i}
              style={{
                left: (i % 2 ? (i * 13) % 32 : 68 + ((i * 13) % 32)) + '%',
                background: ['#d6311a', '#17150f', '#da4327', '#827460'][i % 4],
                animationDelay: (i % 13) * 0.08 + 's',
                animationDuration: 2 + (i % 5) * 0.4 + 's',
              }}
            />
          ))}
        </div>
      )}
      <h1>თამაში დასრულებულია!</h1>
      <div className="score-ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="54" />
          <motion.circle
            opacity={n ? 1 : 0}
            cx="60"
            cy="60"
            r="54"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: n / TOTAL }}
            transition={{ duration: reduce ? 0 : 1.1, ease }}
          />
        </svg>
        <div>
          შენი შედეგი:
          <strong aria-label={n + '/' + TOTAL}>
            {shown}
            <small>/{TOTAL}</small>
          </strong>
        </div>
      </div>
      <p>{message(n)}</p>
      <div className="summary">
        <span>
          სწორი პასუხები: <b className="green">{n}</b>
        </span>
        <span>
          არასწორი პასუხები: <b className="red">{TOTAL - n}</b>
        </span>
        <span>
          სიზუსტე: <b>{n * 4}%</b>
        </span>
      </div>
      <div className="actions">
        <button className="primary" onClick={begin}>
          <RotateCcw />
          თავიდან თამაში
        </button>
        <button className="secondary" onClick={() => go('review')}>
          <BookOpen />
          პასუხების გადახედვა
        </button>
      </div>
      <button className="quiet" onClick={() => go('home')}>
        <House />
        მთავარ გვერდზე დაბრუნება
      </button>
    </section>
  )
}

function Review({ s, back }: Props & { back: () => void }) {
  return (
    <section className="panel review">
      <h1>პასუხების გადახედვა</h1>
      <ol>
        {s.round.map((card, i) => {
          const q = question(card),
            ok = right(card)
          return (
            <li key={card.id}>
              <h2>
                {ok ? (
                  <CircleCheck className="green" />
                ) : (
                  <CircleX className="red" />
                )}
                {i + 1}. {q.word}
              </h2>
              <p>
                შენი პასუხი:{' '}
                <b className={ok ? 'green' : 'red'}>
                  {card.options[card.pick!]}
                </b>
              </p>
              <p>
                სწორი პასუხი: <b className="green">{q.correct}</b>
              </p>
              <p>{q.explanation}</p>
              <small>
                {q.category} · {q.source}
              </small>
            </li>
          )
        })}
      </ol>
      <button className="secondary" onClick={back}>
        <ArrowLeft />
        შედეგებზე დაბრუნება
      </button>
    </section>
  )
}

function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-labelledby="dialog-title"
    >
      <div className="panel pop">
        <div className="flex justify-between items-center gap-3">
          <h2 id="dialog-title">{title}</h2>
          <button
            className="secondary round"
            onClick={close}
            aria-label="დახურვა"
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function App() {
  const [s, set] = useState(load),
    [popup, show] = useState<Modal | null>(null),
    [failed, warn] = useState(false)
  const home = s.view === 'home',
    reduce = useReducedMotion()
  const go = (view: State['view']) => set((current) => ({ ...current, view }))
  const begin = () => {
    if (s.sound) play('start')
    const game = start(s)
    set((current) => (current === s ? game : current))
  }
  function pick(i: number) {
    const updated = answer(s, i)
    if (updated === s) return
    if (s.sound) play(right(updated.round[s.index]) ? 'good' : 'bad')
    set((current) => (current === s ? updated : current))
  }
  const next = () => {
    if (s.sound) play(finished(s) ? 'end' : 'click')
    set((current) => (current === s ? advance(s) : current))
  }
  useLayoutEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s))
    } catch {
      warn(true)
    }
  }, [s])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        popup ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        s.view !== 'quiz'
      )
        return
      if (/^[1-4]$/.test(e.key)) pick(Number(e.key) - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    document
      .querySelector<HTMLElement>('.question h1')
      ?.focus({ preventScroll: true })
  }, [s.view, s.index])
  const back = () => go(s.view === 'review' ? 'result' : 'home')
  const openStats = () => show('stats')
  return (
    <div
      className={'app ' + s.view}
      onClickCapture={(e) => {
        const btn = (e.target as Element).closest('button')
        if (
          btn &&
          s.sound &&
          !btn.closest('.option,.hero,.feedback,.actions .primary,.sound')
        )
          play('click')
      }}
    >
      <header>
        {home ? (
          <Mark />
        ) : (
          <button className="nav-link back" onClick={back}>
            <ArrowLeft />
            {s.view === 'review' ? 'შედეგები' : 'მთავარი'}
          </button>
        )}
        <nav aria-label="მენიუ">
          {home && (
            <button className="nav-link stats" onClick={openStats}>
              <ChartNoAxesColumnIncreasing strokeWidth={3} />
              სტატისტიკა
            </button>
          )}
          <button
            className="nav-link rules"
            aria-label="თამაშის წესები"
            title="თამაშის წესები"
            onClick={() => show('help')}
          >
            <CircleHelp />
            <span>წესები</span>
          </button>
          <button
            className="secondary round sound"
            aria-pressed={s.sound}
            aria-label="ხმა"
            title={s.sound ? 'ხმის გამორთვა' : 'ხმის ჩართვა'}
            onClick={() => {
              if (!s.sound) play('click')
              set((current) => ({ ...current, sound: !current.sound }))
            }}
          >
            {s.sound ? <Volume2 /> : <VolumeX />}
          </button>
        </nav>
      </header>
      {failed && (
        <p className="warning" role="alert">
          ბრაუზერში პროგრესის შენახვა ვერ მოხერხდა.
        </p>
      )}
      <AnimatePresence mode="wait" initial={!reduce}>
        <motion.main
          key={s.view}
          initial={{ opacity: 0, scale: home ? 1 : 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: home ? 1.035 : 0.98 }}
          transition={{ duration: reduce ? 0 : home ? 0.42 : 0.26, ease }}
          onAnimationComplete={() => {
            if (
              s.view === 'quiz' &&
              !finished(s) &&
              s.round[s.index]?.pick === undefined &&
              !document.querySelector('dialog[open]')
            )
              document
                .querySelector<HTMLElement>('.question h1')
                ?.focus({ preventScroll: true })
          }}
        >
          {home ? (
            <Home s={s} begin={begin} />
          ) : s.view === 'quiz' ? (
            <Quiz s={s} pick={pick} next={next} />
          ) : s.view === 'result' ? (
            <Result s={s} begin={begin} go={go} />
          ) : (
            <Review s={s} back={back} />
          )}
        </motion.main>
      </AnimatePresence>
      {popup && (
        <Dialog
          close={() => show(null)}
          title={popup === 'stats' ? 'სტატისტიკა' : 'თამაშის წესები'}
        >
          {popup === 'stats' ? (
            <>
              <dl>
                {[
                  [Trophy, 'საუკეთესო შედეგი', s.best + '/25'],
                  [Gamepad2, 'დასრულებული თამაშები', s.games],
                  [
                    BookOpen,
                    'აღმოჩენილი სიტყვები',
                    s.discovered.length + '/' + byId.size,
                  ],
                ].map(([Icon, label, value]) => {
                  const IconComponent = Icon as typeof Trophy
                  return (
                    <div key={String(label)}>
                      <dt>
                        <IconComponent />
                        {String(label)}
                      </dt>
                      <dd>{String(value)}</dd>
                    </div>
                  )
                })}
              </dl>
              {finished(s) && (
                <button
                  className="secondary"
                  onClick={() => {
                    show(null)
                    go('result')
                  }}
                >
                  ბოლო შედეგის ნახვა
                  <ArrowRight />
                </button>
              )}
            </>
          ) : (
            <>
              <p>
                თამაშში 25 კითხვაა. თითოეულ სიტყვას ოთხი განმარტებიდან მხოლოდ
                ერთი შეესაბამება.
              </p>
              <p>
                დააკვირდი კატეგორიას. სიტყვა შეიძლება ბარბარიზმი იყოს,
                ჟარგონულად იხმარებოდეს ან პოეტური მნიშვნელობა ჰქონდეს.
              </p>
              <p>
                აირჩიე პასუხი ან დააჭირე კლავიშს 1–4. სწორ პასუხზე ერთ ქულას
                მიიღებ. არჩევანს ვეღარ შეცვლი.
              </p>
              <p className="flex gap-3">
                <Lightbulb className="ink" />
                პროგრესი ამ ბრაუზერში ინახება. სიტყვები მხოლოდ ყველა სიტყვის
                ნახვის შემდეგ განმეორდება.
              </p>
              <details>
                <summary>სიტყვების წყაროები</summary>
                <p>ბარბარიზმების ლექსიკონი</p>
                <p>ქართული ენის განმარტებითი ლექსიკონი (ქეგლ)</p>
                <p>
                  ნიკოლოზ ესაკიას სადისერტაციო ნაშრომი ქართულ და იტალიურ
                  ჟარგონებზე, თსუ, 2022
                </p>
              </details>
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
)
