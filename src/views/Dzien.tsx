import { useRef, type CSSProperties } from 'react'
import { Godzina, KartaLekcji, Kot, Kropki, Naglowek, Paski, WpisChip } from '../components/Elementy'
import { IkonaPrzedmiotu } from '../components/Przedmiot'
import { POCZATEK_ZAJEC } from '../data/schoolCalendar'
import {
  DNI, DNI_KROTKIE, dataSlownie, dodajDni, dzienTygodnia, minuty, poczatekTygodnia, zISO, roznicaDni, wielka, zakresSlownie, zaIleDni,
} from '../logic/dates'
import { najblizszyDzienZLekcjami, opisDnia, type Dzien, type LekcjaWidok } from '../logic/schedule'
import { useKierunek, useSwipe, useTeraz } from '../hooks'
import { useApp } from '../kontekst'
import { ETYKIETY_WOLNEGO, type DataISO } from '../model'

const czyLekcja = (l: LekcjaWidok) => !l.swietlica && !l.zajecia.every((z) => z.odwolana)

function formatCzas(sekundy: number) {
  const s = Math.max(0, Math.round(sekundy))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`
  return `${m}:${String(ss).padStart(2, '0')}`
}

/** Czas, w którym przewija się tylko ta cyfra, która się zmieniła. */
function Cyfry({ tekst }: { tekst: string }) {
  return (
    <span className={`odliczanie-czas${tekst.length > 5 ? ' dlugi' : ''}`} aria-label={tekst}>
      {[...tekst].map((z, i) => (
        // pozycja liczona od końca, żeby 10:00 → 9:59 nie przesuwało wszystkich cyfr
        <span key={`${tekst.length - i}${z}`} aria-hidden="true">
          {z === ' ' ? '\u00a0' : z}
        </span>
      ))}
    </span>
  )
}

const OBWOD = 2 * Math.PI * 42

/** Pierścień postępu z ikoną przedmiotu w środku. */
function Pierscien({ postep, przedmiot }: { postep: number; przedmiot: string }) {
  return (
    <span className="pierscien" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" />
        <circle
          className="luk"
          cx="50"
          cy="50"
          r="42"
          strokeDasharray={OBWOD}
          strokeDashoffset={OBWOD * (1 - postep)}
          style={{ '--obwod': OBWOD } as CSSProperties}
        />
      </svg>
      <span key={przedmiot}>
        <IkonaPrzedmiotu przedmiot={przedmiot} rozmiar={32} />
      </span>
    </span>
  )
}

const Iskry = () => (
  <span className="iskry" aria-hidden="true">
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <i key={i} />
    ))}
  </span>
)

function Odliczanie({ lekcje, teraz, studia }: { lekcje: LekcjaWidok[]; teraz: Date; studia: boolean }) {
  const sek = teraz.getHours() * 3600 + teraz.getMinutes() * 60 + teraz.getSeconds()
  const od = (l: LekcjaWidok) => minuty(l.od) * 60
  const koniec = (l: LekcjaWidok) => minuty(l.do) * 60
  const biezaca = lekcje.find((l) => sek >= od(l) && sek < koniec(l))
  const nastepna = lekcje.find((l) => od(l) > sek)
  const poprzednia = lekcje.filter((l) => koniec(l) <= sek).pop()
  const nazwa = (l: LekcjaWidok) =>
    l.swietlica ? 'Świetlica' : l.zajecia.map((z) => z.przedmiot + (z.odwolana ? ' (odwołana)' : '')).join(' / ')

  const l = biezaca ?? nastepna
  if (!l)
    return (
      <div className="odliczanie koniec">
        <Iskry />
        <span className="odliczanie-opis">
          <b>Na dziś koniec!</b>
          <small>{studia ? 'Wszystkie zajęcia za Tobą' : 'Wszystkie lekcje za Tobą'}</small>
        </span>
        <Kot />
      </div>
    )

  const start = biezaca ? od(l) : poprzednia ? koniec(poprzednia) : null
  const cel = biezaca ? koniec(l) : od(l)
  const etykieta = biezaca
    ? studia ? 'Do końca zajęć' : `Do końca lekcji ${l.nr}`
    : studia
      ? l.nr === 1 ? 'Do początku zajęć' : 'Do następnych zajęć'
      : `${l.nr === 1 ? 'Do początku lekcji' : 'Przerwa · do lekcji'} ${l.nr}`
  return (
    <div className="odliczanie" role="timer">
      <Iskry />
      <span className="odliczanie-opis">
        <small>{etykieta}</small>
        <Cyfry tekst={formatCzas(cel - sek)} />
        <b>{nazwa(l)}</b>
        {biezaca && nastepna ? <small>potem {nazwa(nastepna)}</small> : !biezaca && <small>od {l.od.replace(/^0/, '')}</small>}
      </span>
      <Pierscien
        postep={start === null ? 0 : (sek - start) / (cel - start)}
        przedmiot={l.swietlica ? 'Świetlica' : l.zajecia[0].przedmiot}
      />
    </div>
  )
}

/** Dni tygodnia pod tytułem; zaznaczenie przesuwa się na wybrany dzień. */
function PasekTygodnia({ data, ustawDate }: { data: DataISO; ustawDate: (d: DataISO) => void }) {
  const { wpisy, dzis, ustawienia } = useApp()
  const poniedzialek = poczatekTygodnia(data)
  const wjazd = useKierunek(poniedzialek)
  return (
    <div className="pasek-tygodnia" style={{ '--w': dzienTygodnia(data) } as CSSProperties}>
      <i className="zaznaczenie" aria-hidden="true" />
      <div key={poniedzialek} className={wjazd}>
        {DNI_KROTKIE.map((nazwa, i) => {
          const d = dodajDni(poniedzialek, i)
          const dzien = opisDnia(d, wpisy, ustawienia)
          return (
            <button
              key={d}
              className={`${d === data ? 'wybrany' : ''}${d === dzis ? ' dzis' : ''}${dzien.stan.rodzaj === 'lekcje' ? '' : ' wolny'}`}
              aria-label={`${DNI[i]}, ${dataSlownie(d)}`}
              aria-current={d === data ? 'date' : undefined}
              onClick={() => ustawDate(d)}
            >
              <small>{nazwa}</small>
              <b>{zISO(d).getDate()}</b>
              <Kropki wpisy={dzien.wszystkie.filter((w) => w.typ !== 'wolne').slice(0, 3)} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ListaLekcji({ dzien, teraz, czyDzis }: { dzien: Dzien; teraz?: Date; czyDzis: boolean }) {
  const { nowyWpis } = useApp()
  if (dzien.stan.rodzaj !== 'lekcje') return null
  const min = teraz ? teraz.getHours() * 60 + teraz.getMinutes() : -1
  return (
    <div className="lista-lekcji">
      {dzien.stan.lekcje.map((l) => {
        const aktualna = czyDzis && min >= minuty(l.od) && min < minuty(l.do)
        const minela = czyDzis && min >= minuty(l.do)
        const postep = aktualna ? (min - minuty(l.od)) / (minuty(l.do) - minuty(l.od)) : 0
        const grupa = l.zajecia.length === 1 ? l.zajecia[0].grupa : undefined
        return (
          <div key={l.nr} className={`wiersz${minela ? ' minela' : ''}${aktualna ? ' teraz' : ''}`} style={aktualna ? ({ '--p': postep } as CSSProperties) : undefined}>
            <Godzina nr={l.nr} od={l.od} doGodz={l.do} />
            <KartaLekcji
              lekcja={l}
              aktualna={aktualna}
              pokazWpisy
              onDlugi={() => nowyWpis({ typ: 'notatka', data: dzien.data, lekcja: l.nr, grupa })}
            />
          </div>
        )
      })}
    </div>
  )
}

function PodgladNajblizszego({ od }: { od: DataISO }) {
  const { wpisy, ustawienia, dzis, otworzDzien } = useApp()
  const nast = najblizszyDzienZLekcjami(od, wpisy, ustawienia)
  if (!nast || nast.stan.rodzaj !== 'lekcje') return null
  const lekcje = nast.stan.lekcje.filter((l) => czyLekcja(l) || l.wpisy.length)
  const ile = roznicaDni(dzis, nast.data)
  return (
    <>
      <h2 className="sekcja-tytul">
        {ustawienia.profil === 'studia' ? 'Najbliższe zajęcia' : 'Najbliższe lekcje'}{' '}
        <small>
          {wielka(DNI[dzienTygodnia(nast.data)])}, {dataSlownie(nast.data)}
          {ile >= 0 ? ` · ${zaIleDni(ile)}` : ''}
        </small>
      </h2>
      {[...nast.wydarzenia, ...nast.luzne].length > 0 && (
        <div className="sekcja-wpisow">
          {[...nast.wydarzenia, ...nast.luzne].map((w) => (
            <WpisChip key={w.id} wpis={w} duzy />
          ))}
        </div>
      )}
      <div className="lista-lekcji">
        {lekcje.map((l) => (
          <div key={l.nr} className="wiersz">
            <Godzina nr={l.nr} od={l.od} doGodz={l.do} />
            <KartaLekcji lekcja={l} pokazWpisy onKlik={() => otworzDzien(nast.data)} />
          </div>
        ))}
      </div>
    </>
  )
}

export function WidokDzien({ data, ustawDate }: { data: DataISO; ustawDate: (d: DataISO) => void }) {
  const { wpisy, ustawienia, dzis, nowyWpis, edytujWpis } = useApp()
  const teraz = useTeraz(1000)
  const tresc = useRef<HTMLDivElement>(null)
  const wjazd = useKierunek(data)
  const czyDzis = data === dzis
  const studia = ustawienia.profil === 'studia'
  const dzien = opisDnia(data, wpisy, ustawienia)

  const idz = (n: number) => ustawDate(dodajDni(data, n))
  const swipe = useSwipe(
    () => idz(1),
    () => idz(-1),
    tresc,
  )

  const roznica = roznicaDni(dzis, data)
  const ktory =
    roznica === 0 ? 'dziś' : roznica === 1 ? 'jutro' : roznica === -1 ? 'wczoraj' : null

  let podsumowanie: string | null = null
  if (dzien.stan.rodzaj === 'lekcje') {
    const lekcje = dzien.stan.lekcje.filter(czyLekcja)
    const ostatnia = lekcje[lekcje.length - 1]
    if (ostatnia && studia) podsumowanie = `zajęcia ${lekcje[0].od.replace(/^0/, '')}–${ostatnia.do}`
    else if (ostatnia)
      podsumowanie = `${lekcje.length} ${lekcje.length === 1 ? 'lekcja' : lekcje.length < 5 ? 'lekcje' : 'lekcji'} · do ${ostatnia.do}`
  }

  const { stan } = dzien
  let blok: JSX.Element | null = null
  if (stan.rodzaj === 'przed')
    blok = (
      <Paski
        duze
        kot
        pigulka="Przed rokiem szkolnym"
        tytul="Rok szkolny jeszcze się nie zaczął"
        podpis={`Pierwszy dzień zajęć: ${DNI[dzienTygodnia(POCZATEK_ZAJEC)]}, ${dataSlownie(POCZATEK_ZAJEC)}`}
      />
    )
  else if (stan.rodzaj === 'po')
    blok = (
      <Paski
        duze
        kot
        pigulka="Wakacje"
        tytul={stan.wolne?.nazwa ?? 'Wakacje'}
        podpis="Rok szkolny się skończył"
        onKlik={stan.wolne ? () => edytujWpis(stan.wolne!) : undefined}
      />
    )
  else if (stan.rodzaj === 'wolne')
    blok = (
      <Paski
        duze
        kot
        pigulka={ETYKIETY_WOLNEGO[stan.wolne.rodzaj]}
        tytul={stan.wolne.nazwa}
        podpis={stan.wolne.od !== stan.wolne.do ? zakresSlownie(stan.wolne.od, stan.wolne.do) : 'Dzień wolny od zajęć'}
        onKlik={() => edytujWpis(stan.wolne)}
      />
    )
  else if (stan.rodzaj === 'weekend')
    blok = <Paski duze kot pigulka="Weekend" tytul={wielka(DNI[dzienTygodnia(data)])} podpis="Brak lekcji" />
  else if (stan.rodzaj === 'brak')
    blok = <Paski duze kot pigulka="Studia" tytul="Brak zajęć" podpis={`${wielka(DNI[dzienTygodnia(data)])}, ${dataSlownie(data)}`} />

  return (
    <div className="gest" {...swipe}>
      <Naglowek
        tytul={wielka(DNI[dzienTygodnia(data)])}
        onWstecz={() => idz(-1)}
        onDalej={() => idz(1)}
        etykietaWstecz="Poprzedni dzień"
        etykietaDalej="Następny dzień"
        onDlugi={() => nowyWpis({ typ: 'wydarzenie', data })}
        podtytul={
          <>
            <span>
              {dataSlownie(data)}
              {ktory ? ` · ${ktory}` : ''}
              {podsumowanie ? ` · ${podsumowanie}` : ''}
            </span>
            {!czyDzis && (
              <button
                className="przycisk-dzis"
                onClick={() => ustawDate(dzis)}
              >
                Dziś
              </button>
            )}
          </>
        }
      />

      <PasekTygodnia data={data} ustawDate={ustawDate} />

      <div
        key={data}
        ref={tresc}
        className={wjazd}
      >
        {czyDzis && stan.rodzaj === 'lekcje' && <Odliczanie lekcje={stan.lekcje} teraz={teraz} studia={studia} />}

        {dzien.wydarzenia.length + dzien.luzne.length > 0 && (
          <div className="sekcja-wpisow">
            {dzien.wydarzenia.map((w) => (
              <WpisChip key={w.id} wpis={w} duzy />
            ))}
            {dzien.luzne.map((w) => (
              <WpisChip key={w.id} wpis={w} duzy />
            ))}
          </div>
        )}

        {blok}
        <ListaLekcji dzien={dzien} teraz={czyDzis ? teraz : undefined} czyDzis={czyDzis} />
        {stan.rodzaj !== 'lekcje' && <PodgladNajblizszego od={data} />}
      </div>
    </div>
  )
}
