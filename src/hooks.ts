import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject, type TouchEvent } from 'react'

/** Długie przytrzymanie (500 ms) + zwykłe kliknięcie, bez wywołania kliknięcia po przytrzymaniu. */
export function useLongPress(onLong?: () => void, onClick?: () => void, ms = 500) {
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const clear = () => {
    window.clearTimeout(timer.current)
    start.current = null
  }

  return {
    onPointerDown(e: PointerEvent) {
      fired.current = false
      if (!onLong || e.button !== 0) return
      start.current = { x: e.clientX, y: e.clientY }
      timer.current = window.setTimeout(() => {
        fired.current = true
        navigator.vibrate?.(15)
        onLong()
      }, ms)
    },
    onPointerMove(e: PointerEvent) {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear()
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu(e: MouseEvent) {
      if (onLong) e.preventDefault()
    },
    onClick(e: MouseEvent) {
      if (fired.current) {
        fired.current = false
        e.preventDefault()
        return
      }
      onClick?.()
    },
  }
}

export const mniejRuchu = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Przesunięcie palcem w poziomie. Gdy podano `cel`, jego zawartość jedzie za palcem
 * i albo odjeżdża w bok (zmiana), albo sprężynuje z powrotem.
 */
export function useSwipe(onLeft: () => void, onRight: () => void, cel?: RefObject<HTMLElement>) {
  const s = useRef<{ x: number; y: number; os: 'x' | 'y' | null } | null>(null)

  const ustaw = (dx: number, przejscie: string) => {
    const el = cel?.current
    if (!el) return
    el.style.transition = przejscie
    el.style.transformOrigin = dx < 0 ? '0% 300px' : '100% 300px'
    el.style.transform = dx ? `perspective(900px) translate3d(${dx}px, 0, 0) rotateY(${dx / -14}deg)` : ''
    el.style.opacity = dx ? String(Math.max(0.15, 1 - Math.abs(dx) / 420)) : ''
  }
  const wroc = () => ustaw(0, 'transform 0.4s var(--sprezyna), opacity 0.2s')

  return {
    onTouchStart(e: TouchEvent) {
      // Drugi palec przerywa gest.
      if (e.touches.length > 1) {
        if (s.current?.os === 'x') wroc()
        s.current = null
        return
      }
      const t = e.touches[0]
      s.current = { x: t.clientX, y: t.clientY, os: null }
    },
    onTouchMove(e: TouchEvent) {
      const g = s.current
      if (!g) return
      const t = e.touches[0]
      const dx = t.clientX - g.x
      const dy = t.clientY - g.y
      if (!g.os && Math.hypot(dx, dy) > 10) g.os = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'x' : 'y'
      if (g.os === 'x' && !mniejRuchu()) ustaw(dx * 0.85, 'none')
    },
    onTouchEnd(e: TouchEvent) {
      const g = s.current
      s.current = null
      if (!g || g.os !== 'x') return
      const dx = e.changedTouches[0].clientX - g.x
      if (Math.abs(dx) < 60) return wroc()
      const zmien = dx < 0 ? onLeft : onRight
      if (!cel?.current || mniejRuchu()) return zmien()
      ustaw(Math.sign(dx) * 260, 'transform 0.13s ease-in, opacity 0.13s ease-in')
      window.setTimeout(() => {
        // Zawartość ma klucz zależny od daty, więc po zmianie montuje się od nowa; czyścimy na wypadek, gdyby została.
        ustaw(0, 'none')
        zmien()
      }, 130)
    },
    onTouchCancel() {
      if (s.current?.os === 'x') wroc()
      s.current = null
    },
  }
}

/** Klasa animacji wjazdu po zmianie daty: nowsza wjeżdża z prawej, starsza z lewej. */
export function useKierunek(klucz: string) {
  const r = useRef({ klucz, klasa: '' })
  if (r.current.klucz !== klucz) r.current = { klucz, klasa: klucz > r.current.klucz ? 'przesun-lewo' : 'przesun-prawo' }
  return r.current.klasa
}

/** Czy strona jest przewinięta poniżej dużego tytułu. */
export function usePrzewiniete(prog: number) {
  const [tak, setTak] = useState(false)
  useEffect(() => {
    const sprawdz = () => setTak(window.scrollY > prog)
    sprawdz()
    window.addEventListener('scroll', sprawdz, { passive: true })
    return () => window.removeEventListener('scroll', sprawdz)
  }, [prog])
  return tak
}

/** Aktualny czas odświeżany co `ms` i po powrocie do aplikacji. */
export function useTeraz(ms: number) {
  const [teraz, setTeraz] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setTeraz(new Date())
    const id = window.setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [ms])
  return teraz
}
