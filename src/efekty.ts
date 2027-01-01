import { flushSync } from 'react-dom'
import { mniejRuchu } from './hooks'

const SERCE =
  'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.6 4.5 6.3 4.1 8.7 3.8 10.8 5.1 12 7c1.2-1.9 3.3-3.2 5.7-2.9 3.7.4 5.4 4.3 3.9 7.7C19.5 16.4 12 21 12 21z'
const KOLORY = ['#ff5c8f', '#ffa3c0', '#c9285f', '#ffc46b', '#c79bf2', '#ffffff']

const los = (od: number, doW: number) => od + Math.random() * (doW - od)

/** Wybuch serduszek i płatków z punktu na ekranie. */
export function konfetti(x: number, y: number, ile = 30) {
  if (mniejRuchu()) return
  const warstwa = document.createElement('div')
  warstwa.className = 'konfetti'
  warstwa.setAttribute('aria-hidden', 'true')
  document.body.appendChild(warstwa)
  const koniec: Promise<unknown>[] = []
  for (let i = 0; i < ile; i++) {
    const el = document.createElement('i')
    const r = los(9, 20)
    const kolor = KOLORY[i % KOLORY.length]
    if (i % 3) el.innerHTML = `<svg viewBox="0 0 24 24" width="${r}" height="${r}"><path fill="${kolor}" d="${SERCE}"/></svg>`
    else el.style.cssText = `width:${r * 0.5}px;height:${r * 0.8}px;border-radius:60% 0;background:${kolor}`
    el.style.left = `${x}px`
    el.style.top = `${y}px`
    warstwa.appendChild(el)
    const kat = los(-Math.PI * 0.92, -Math.PI * 0.08)
    const sila = los(90, 300)
    const dx = Math.cos(kat) * sila
    const dy = Math.sin(kat) * sila
    const obrot = los(-300, 300)
    koniec.push(
      el.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0)', opacity: 1, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' },
          { transform: `translate(${dx}px, ${dy}px) rotate(${obrot * 0.6}deg) scale(1)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
          { transform: `translate(${dx * 1.25}px, ${dy + los(220, 420)}px) rotate(${obrot}deg) scale(0.7)`, opacity: 0 },
        ],
        { duration: los(1100, 1900), fill: 'both' },
      ).finished,
    )
  }
  Promise.allSettled(koniec).then(() => warstwa.remove())
}

/** Nowy ekran rozlewa się kołem z podanego punktu (Safari 18+; starsze od razu pokazują nowy ekran). */
export function rozlej(x: number, y: number, zmiana: () => void) {
  if (!('startViewTransition' in document) || mniejRuchu()) return zmiana()
  const html = document.documentElement
  html.style.setProperty('--vx', `${x}px`)
  html.style.setProperty('--vy', `${y}px`)
  html.style.setProperty('--vr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`)
  html.classList.add('rozlewa')
  const t = document.startViewTransition(() => flushSync(zmiana))
  t.ready.catch(() => {})
  t.finished.catch(() => {}).finally(() => html.classList.remove('rozlewa'))
}

/** Środek elementu na ekranie. */
export const srodek = (el: Element): [number, number] => {
  const r = el.getBoundingClientRect()
  return [r.left + r.width / 2, r.top + r.height / 2]
}
