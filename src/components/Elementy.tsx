import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ROK_SZKOLNY } from '../data/schoolCalendar'
import { NAZWA_STUDIOW } from '../data/studia'
import type { LekcjaWidok } from '../logic/schedule'
import { opisWpisu } from '../logic/opis'
import { mniejRuchu, useLongPress, usePrzewiniete } from '../hooks'
import { useApp } from '../kontekst'
import type { Profil, Wpis, WpisZmiana } from '../model'
import { konfetti, rozlej, srodek } from '../efekty'
import { IkonaDalej, IkonaWstecz } from './Ikony'
import { Kafelek, kolorPrzedmiotu } from './Przedmiot'

const PROFILE: { id: Profil; etykieta: string }[] = [
  { id: 'szkola', etykieta: 'Klasa 6G' },
  { id: 'studia', etykieta: 'Studia' },
]

/** Przełącznik planów (klasa 6G / Studia) i opis okresu. */
export function Chipy() {
  const { ustawienia, zmienUstawienia } = useApp()
  return (
    <div className="chipy">
      <div className="chipy-profil" role="tablist" aria-label="Plan">
        {PROFILE.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={ustawienia.profil === p.id}
            className={`chip${ustawienia.profil === p.id ? ' pelny' : ''}`}
            onClick={(e) => {
              if (p.id !== ustawienia.profil)
                rozlej(...srodek(e.currentTarget), () => zmienUstawienia({ ...ustawienia, profil: p.id }))
            }}
          >
            {p.etykieta}
          </button>
        ))}
      </div>
      <span className="okres">{ustawienia.profil === 'studia' ? NAZWA_STUDIOW : `Rok szkolny ${ROK_SZKOLNY}`}</span>
    </div>
  )
}

export function Naglowek(props: {
  tytul: string
  podtytul?: ReactNode
  onWstecz?: () => void
  onDalej?: () => void
  onDlugi?: () => void
  etykietaWstecz?: string
  etykietaDalej?: string
}) {
  const lp = useLongPress(props.onDlugi)
  const przewiniete = usePrzewiniete(72)
  return (
    <header className="naglowek">
      {createPortal(
        <div className={`pasek-gorny${przewiniete ? ' widoczny' : ''}`} aria-hidden="true">
          {props.tytul}
        </div>,
        document.body,
      )}
      <Chipy />
      <div className="naglowek-wiersz">
        <h1 className="tytul" {...lp}>
          <span key={props.tytul}>{props.tytul}</span>
        </h1>
        {props.onWstecz && (
          <button className="strzalka" onClick={props.onWstecz} aria-label={props.etykietaWstecz ?? 'Wstecz'}>
            <IkonaWstecz />
          </button>
        )}
        {props.onDalej && (
          <button className="strzalka" onClick={props.onDalej} aria-label={props.etykietaDalej ?? 'Dalej'}>
            <IkonaDalej />
          </button>
        )}
      </div>
      {props.podtytul && <div className="podtytul">{props.podtytul}</div>}
    </header>
  )
}

export function WpisChip({ wpis, zPrzedmiotem = true, duzy }: { wpis: Wpis; zPrzedmiotem?: boolean; duzy?: boolean }) {
  const { edytujWpis } = useApp()
  const { etykieta, tekst } = opisWpisu(wpis, zPrzedmiotem)
  return (
    <button
      className={`wpis ${wpis.typ}${duzy ? ' duzy' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        edytujWpis(wpis)
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <span className="typ">{etykieta}</span>
      <span>{tekst}</span>
    </button>
  )
}

export function Kropki({ wpisy }: { wpisy: Wpis[] }) {
  if (!wpisy.length) return null
  return (
    <span className="kropki" aria-label={`${wpisy.length} wpisów`}>
      {wpisy.slice(0, 4).map((w) => (
        <i key={w.id} className={`kropka ${w.typ}`} />
      ))}
    </span>
  )
}

/** „Odwołana” albo „Zastępstwo”; w widoku dnia to przycisk otwierający edycję tej zmiany. */
function EtykietaZmiany({ zmiana, klikalna }: { zmiana: WpisZmiana; klikalna: boolean }) {
  const { edytujWpis } = useApp()
  const nazwa = zmiana.odwolana ? 'Odwołana' : 'Zastępstwo'
  if (!klikalna) return <span className="etykieta-zmiany">{nazwa}</span>
  return (
    <button
      className="etykieta-zmiany"
      aria-label={`${nazwa} – edytuj`}
      onClick={(e) => {
        e.stopPropagation()
        edytujWpis(zmiana)
      }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {nazwa}
      <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">
        <path d="m4 20 1-4L16 5l3 3L8 19l-4 1z" />
      </svg>
    </button>
  )
}

export function KartaLekcji(props: {
  lekcja: LekcjaWidok
  aktualna?: boolean
  kompakt?: boolean
  pokazWpisy?: boolean
  onKlik?: () => void
  onDlugi?: () => void
}) {
  const { lekcja, aktualna, kompakt, pokazWpisy } = props
  const { edytujWpis } = useApp()
  const zmiany = [...new Set(lekcja.zajecia.map((z) => z.zmiana).filter((z): z is NonNullable<typeof z> => !!z))]
  // W widoku dnia stuknięcie lekcji ze zmianą otwiera tę zmianę; przy dwóch (po jednej na grupę) wybiera się etykietą.
  const onKlik = props.onKlik ?? (zmiany.length === 1 ? () => edytujWpis(zmiany[0]) : undefined)
  const lp = useLongPress(props.onDlugi, onKlik)
  const kropki = kompakt ? <Kropki wpisy={[...lekcja.wpisy, ...zmiany]} /> : null

  if (lekcja.swietlica) {
    const odwolana = lekcja.zajecia.every((z) => z.odwolana)
    return (
      <div
        className="paski"
        role="button"
        tabIndex={0}
        aria-label={`Lekcja ${lekcja.nr}: Świetlica`}
        {...lp}
      >
        {!kompakt && <Kafelek przedmiot="Świetlica" />}
        <span className="pigulka" style={odwolana ? { textDecoration: 'line-through', opacity: 0.5 } : undefined}>
          Świetlica
        </span>
        {odwolana && zmiany[0] && <EtykietaZmiany zmiana={zmiany[0]} klikalna={!kompakt} />}
        {!kompakt && <small>s. {lekcja.zajecia[0].sala}</small>}
        {kropki}
        {pokazWpisy && lekcja.wpisy.length > 0 && (
          <div className="wpisy" style={{ width: '100%' }}>
            {lekcja.wpisy.map((w) => (
              <WpisChip key={w.id} wpis={w} />
            ))}
          </div>
        )}
      </div>
    )
  }

  const grupy = lekcja.zajecia.some((z) => z.grupa || z.forma)
  return (
    <div
      className={`karta${grupy ? ' grupy' : ''}${aktualna ? ' aktualna' : ''}${lekcja.zajecia.every((z) => z.odwolana) ? ' odwolana-cala' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${lekcja.od} ${lekcja.zajecia.map((z) => (z.grupa ? `gr ${z.grupa} ` : '') + z.przedmiot).join(', ')}`}
      {...lp}
    >
      {aktualna && <span className="znacznik-teraz"><i />Teraz</span>}
      {kropki}
      {lekcja.zajecia.map((z, i) => (
        <div key={i} className={`zajecia${z.grupa || z.forma ? '' : ' bez-grupy'}${z.odwolana ? ' odwolana' : ''}`} style={kolorPrzedmiotu(z.przedmiot)}>
          {!kompakt && !z.forma && <Kafelek przedmiot={z.przedmiot} />}
          <div style={{ minWidth: 0 }}>
            {z.grupa && <span className="gr">Grupa {z.grupa}</span>}
            {z.forma && (
              <span className="gr forma">
                <Kafelek przedmiot={z.przedmiot} maly />
                {z.forma}
              </span>
            )}
            {z.zmiana && <EtykietaZmiany zmiana={z.zmiana} klikalna={!kompakt} />}
            <div className="przedmiot">{z.przedmiot}</div>
            {z.nauczyciel && <div className="nauczyciel">{z.nauczyciel}</div>}
          </div>
          <span className="sala">{z.online ? 'online' : z.sala ? `s. ${z.sala}` : ''}</span>
        </div>
      ))}
      {pokazWpisy && lekcja.wpisy.length > 0 && (
        <div className="wpisy">
          {lekcja.wpisy.map((w) => (
            <WpisChip key={w.id} wpis={w} zPrzedmiotem={false} />
          ))}
        </div>
      )}
    </div>
  )
}

export function Godzina({ nr, od, doGodz }: { nr: number; od: string; doGodz: string }) {
  return (
    <div className="godzina">
      <span className="numer">{nr}</span>
      <span className="czasy">
        {od.replace(/^0/, '')}
        <span>{doGodz.replace(/^0/, '')}</span>
      </span>
    </div>
  )
}

/** Kotek-rycerz; po stuknięciu podskakuje i sypie serduszkami. */
export function Kot() {
  return (
    <button
      className="kot"
      aria-label="Kotek-rycerz"
      onClick={(e) => {
        e.stopPropagation()
        const [x, y] = srodek(e.currentTarget)
        konfetti(x, y, 22)
        if (!mniejRuchu())
          e.currentTarget.animate(
            [
              { transform: 'none' },
              { transform: 'scale(1.12, 0.84)', offset: 0.15 },
              { transform: 'translateY(-38px) scale(0.94, 1.08) rotate(-6deg)', offset: 0.45 },
              { transform: 'scale(1.08, 0.9)', offset: 0.75 },
              { transform: 'none' },
            ],
            { duration: 620, easing: 'ease-out' },
          )
      }}
    >
      <img src={`${import.meta.env.BASE_URL}kot.png`} alt="" />
    </button>
  )
}

export function Paski(props: {
  pigulka: string
  tytul?: string
  podpis?: string
  duze?: boolean
  /** Kotek-rycerz nad tekstem (dni bez lekcji). */
  kot?: boolean
  onKlik?: () => void
  className?: string
}) {
  return (
    <div
      className={`paski${props.duze ? ' duze' : ''} ${props.className ?? ''}`}
      role={props.onKlik ? 'button' : undefined}
      onClick={props.onKlik}
    >
      {props.kot && <Kot />}
      <span className="pigulka">{props.pigulka}</span>
      {props.tytul && (props.duze ? <h2>{props.tytul}</h2> : <h3>{props.tytul}</h3>)}
      {props.podpis && <small>{props.podpis}</small>}
    </div>
  )
}
