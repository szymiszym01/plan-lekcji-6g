import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Edytor } from './components/Edytor'
import {
  IkonaDzis, IkonaMiesiac, IkonaNadchodzace, IkonaPlus, IkonaTydzien, IkonaUstawienia,
} from './components/Ikony'
import {
  DOMYSLNE_USTAWIENIA, poprosOTrwalyZapis, wczytajUstawienia, wszystkieWpisy, zapiszUstawienia, zasiejJesliTrzeba,
} from './db'
import { doISO, dodajDni, dzienTygodnia } from './logic/dates'
import { AppKontekst, type Kontekst, type OpcjeOkna, type Szablon } from './kontekst'
import { profilWpisu, type DataISO, type Ustawienia, type Wpis } from './model'
import { DNI_ZAJEC_STUDIA } from './data/studia'
import { WidokDzien } from './views/Dzien'
import { WidokMiesiac } from './views/Miesiac'
import { WidokNadchodzace } from './views/Nadchodzace'
import { WidokTydzien } from './views/Tydzien'
import { WidokUstawienia } from './views/Ustawienia'
import { mniejRuchu, useTeraz } from './hooks'

type Widok = 'dzis' | 'tydzien' | 'miesiac' | 'nadchodzace' | 'ustawienia'

const ZAKLADKI: { id: Widok; etykieta: string; ikona: () => JSX.Element }[] = [
  { id: 'dzis', etykieta: 'Dziś', ikona: IkonaDzis },
  { id: 'tydzien', etykieta: 'Tydzień', ikona: IkonaTydzien },
  { id: 'miesiac', etykieta: 'Miesiąc', ikona: IkonaMiesiac },
  { id: 'nadchodzace', etykieta: 'Nadchodzące', ikona: IkonaNadchodzace },
  { id: 'ustawienia', etykieta: 'Ustawienia', ikona: IkonaUstawienia },
]

type Edycja = { wpis?: Wpis; szablon?: Szablon }
type Okno = OpcjeOkna & { resolve: (id: string | null) => void; zamyka?: boolean }

export default function App() {
  const teraz = useTeraz(30_000)
  const dzis = doISO(teraz)
  const [gotowe, setGotowe] = useState(false)
  const [wpisy, setWpisy] = useState<Wpis[]>([])
  const [ustawienia, setUstawienia] = useState<Ustawienia>(DOMYSLNE_USTAWIENIA)
  const [widok, setWidok] = useState<Widok>('dzis')
  const [data, setData] = useState<DataISO>(dzis)
  const [edycja, setEdycja] = useState<Edycja | null>(null)
  const [okno, setOkno] = useState<Okno | null>(null)
  const [tekst, setTekst] = useState<{ t: string; nr: number; sukces?: boolean } | null>(null)
  const [start, setStart] = useState(() => !mniejRuchu())
  const timerKomunikatu = useRef<number | undefined>(undefined)

  // Po północy (lub po powrocie do aplikacji następnego dnia) „Dziś” przeskakuje na nowy dzień.
  const poprzedniDzis = useRef(dzis)
  useEffect(() => {
    const poprzedni = poprzedniDzis.current
    if (poprzedni !== dzis) {
      setData((d) => (d === poprzedni ? dzis : d))
      poprzedniDzis.current = dzis
    }
  }, [dzis])

  const odswiez = useCallback(async () => setWpisy(await wszystkieWpisy()), [])

  useEffect(() => {
    ;(async () => {
      await zasiejJesliTrzeba()
      const [w, u] = await Promise.all([wszystkieWpisy(), wczytajUstawienia()])
      setWpisy(w)
      setUstawienia(u)
      setGotowe(true)
      poprosOTrwalyZapis().catch(() => {})
    })()
  }, [])

  // Gdy wysuwa się arkusz, ekran pod nim cofa się względem widocznego miejsca, a nie początku strony.
  useLayoutEffect(() => {
    if (edycja) document.documentElement.style.setProperty('--sy', `${window.scrollY}px`)
  }, [edycja])

  // Każdy plan (klasa 6G / studia) ma własne wpisy.
  const wpisyProfilu = useMemo(() => wpisy.filter((w) => profilWpisu(w) === ustawienia.profil), [wpisy, ustawienia.profil])

  const kontekst = useMemo<Kontekst>(
    () => ({
      wpisy: wpisyProfilu,
      ustawienia,
      dzis,
      odswiez,
      zmienUstawienia(u) {
        setUstawienia(u)
        zapiszUstawienia(u)
      },
      otworzDzien(d) {
        setData(d)
        setWjazd('widok-przyblizenie')
        setWidok('dzis')
        window.scrollTo(0, 0)
      },
      nowyWpis: (szablon) => setEdycja({ szablon }),
      edytujWpis: (wpis) => setEdycja({ wpis }),
      zapytaj: (o) => new Promise((resolve) => setOkno({ ...o, resolve })),
      komunikat(t, sukces) {
        setTekst((p) => ({ t, sukces, nr: (p?.nr ?? 0) + 1 }))
        window.clearTimeout(timerKomunikatu.current)
        timerKomunikatu.current = window.setTimeout(() => setTekst(null), 2400)
      },
    }),
    [wpisyProfilu, ustawienia, dzis, odswiez],
  )

  const zamknijOkno = (id: string | null) => {
    if (!okno || okno.zamyka) return
    okno.resolve(id)
    // Okno znika z animacją; w tym czasie mogło już pojawić się następne, więc usuwamy tylko to zamykane.
    setOkno({ ...okno, zamyka: true })
    window.setTimeout(() => setOkno((o) => (o?.zamyka ? null : o)), mniejRuchu() ? 0 : 160)
  }

  const indeks = ZAKLADKI.findIndex((z) => z.id === widok)
  const poprzedniIndeks = useRef(indeks)
  useEffect(() => {
    poprzedniIndeks.current = indeks
  }, [indeks])
  const [wjazd, setWjazd] = useState('')

  const zmienWidok = (w: Widok) => {
    const nowy = ZAKLADKI.findIndex((z) => z.id === w)
    if (nowy !== indeks) setWjazd(nowy > poprzedniIndeks.current ? 'widok-z-prawej' : 'widok-z-lewej')
    if (w === widok && w === 'dzis') setData(dzis)
    setWidok(w)
    window.scrollTo(0, 0)
  }

  const nowyZWidoku = () => {
    let d = widok === 'dzis' || widok === 'tydzien' ? data : dzis
    if (ustawienia.profil === 'studia') {
      // Bez zajęć w tym dniu proponujemy najbliższy dzień zjazdu.
      if (!DNI_ZAJEC_STUDIA.includes(d)) d = DNI_ZAJEC_STUDIA.find((x) => x > d) ?? d
    } else if (dzienTygodnia(d) > 4) {
      // W weekend proponujemy najbliższy poniedziałek.
      d = dodajDni(d, 7 - dzienTygodnia(d))
    }
    setEdycja({ szablon: { typ: widok === 'nadchodzace' ? 'sprawdzian' : 'notatka', data: d } })
  }

  return (
    <AppKontekst.Provider value={kontekst}>
      <div className="kolo-tla" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <main className={`app${widok === 'tydzien' ? ' szeroka' : ''}`}>
        {gotowe && (
          <div key={widok} className={wjazd}>
            {widok === 'dzis' && <WidokDzien data={data} ustawDate={setData} />}
            {widok === 'tydzien' && <WidokTydzien data={data} ustawDate={setData} />}
            {widok === 'miesiac' && <WidokMiesiac data={data} />}
            {widok === 'nadchodzace' && <WidokNadchodzace />}
            {widok === 'ustawienia' && <WidokUstawienia />}
          </div>
        )}
      </main>

      {widok !== 'ustawienia' && (
        <button className={`fab${edycja ? ' otwarty' : ''}`} onClick={nowyZWidoku} aria-label="Dodaj wpis">
          <IkonaPlus />
        </button>
      )}

      <nav className="tabbar" aria-label="Widoki" style={{ '--i': indeks } as CSSProperties}>
        <i className="podswietlenie" aria-hidden="true">
          <i key={indeks} />
        </i>
        {ZAKLADKI.map(({ id, etykieta, ikona: Ikona }) => (
          <button
            key={id}
            className={`tab${widok === id ? ' aktywna' : ''}`}
            aria-current={widok === id ? 'page' : undefined}
            onClick={() => zmienWidok(id)}
          >
            <Ikona />
            {etykieta}
          </button>
        ))}
      </nav>

      {edycja && <Edytor {...edycja} onZamknij={() => setEdycja(null)} />}

      {okno && (
        <div className={`zaslona srodek${okno.zamyka ? ' zamyka' : ''}`} onClick={() => zamknijOkno(null)}>
          <div className="okno" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{okno.tytul}</h3>
            {okno.tresc && <p>{okno.tresc}</p>}
            <div className="przyciski">
              {okno.przyciski.map((p) => (
                <button
                  key={p.id}
                  className={`przycisk ${p.styl ?? 'zwykly'}`}
                  onClick={() => zamknijOkno(p.id)}
                >
                  {p.etykieta}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {start && (
        <div className="start" aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && setStart(false)}>
          <img src={`${import.meta.env.BASE_URL}kot.png`} alt="" />
        </div>
      )}

      {tekst && (
        <div key={tekst.nr} className="komunikat" role="status">
          {tekst.sukces && (
            <svg className="ptaszek" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <circle cx="12" cy="12" r="11" />
              <path d="m7 12.5 3.5 3.5 6.5-7.5" />
            </svg>
          )}
          <span>{tekst.t}</span>
        </div>
      )}
    </AppKontekst.Provider>
  )
}
