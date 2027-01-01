import {
  BookOpen, Brain, Briefcase, Calculator, ChartColumn, Dumbbell, Globe, GraduationCap, HeartCrack, HeartPulse, Landmark,
  Languages, Laptop, Leaf, type LucideIcon, MessageCircleHeart, Music, Palette, Scale, Search, ShieldAlert, ToyBrick, Wrench,
} from 'lucide-react'
import type { CSSProperties } from 'react'

/** Ikona i kolor przedmiotu, dopasowane po fragmencie nazwy. Nowy przedmiot bez wpisu dostaje książkę. */
const WZORY: [string, LucideIcon, string][] = [
  ['polski', BookOpen, '#e8457c'],
  ['angielski', Languages, '#8b7be8'],
  ['językowych', Languages, '#8b7be8'],
  ['matematyka', Calculator, '#f4775f'],
  ['historia', Landmark, '#b5657a'],
  ['wf', Dumbbell, '#ef8f3c'],
  ['plastyka', Palette, '#c766c4'],
  ['technika', Wrench, '#9a6a8a'],
  ['biologia', Leaf, '#3fa98c'],
  ['geografia', Globe, '#4d9fd1'],
  ['muzyka', Music, '#e0569f'],
  ['informatyka', Laptop, '#6a78d6'],
  ['zdrowotna', HeartPulse, '#e5566b'],
  ['świetlica', ToyBrick, '#e7a0b6'],
  ['biegły', Scale, '#a8325f'],
  ['małżeństwa', HeartCrack, '#e5566b'],
  ['statystyka', ChartColumn, '#f4775f'],
  ['psychopatologia', Brain, '#c766c4'],
  ['tutor', MessageCircleHeart, '#e0569f'],
  ['praktyki', Briefcase, '#9a6a8a'],
  ['jakościow', Search, '#4d9fd1'],
  ['przemoc', ShieldAlert, '#ef8f3c'],
  ['seminarium', GraduationCap, '#e8457c'],
]

const wzor = (przedmiot: string) => {
  const p = przedmiot.toLocaleLowerCase('pl')
  return WZORY.find(([fragment]) => p.includes(fragment)) ?? (['', BookOpen, '#d4608a'] as const)
}

export const kolorPrzedmiotu = (przedmiot: string) => ({ '--s': wzor(przedmiot)[2] }) as CSSProperties

export function IkonaPrzedmiotu({ przedmiot, rozmiar = 21 }: { przedmiot: string; rozmiar?: number }) {
  const Ikona = wzor(przedmiot)[1]
  return <Ikona size={rozmiar} strokeWidth={2} aria-hidden="true" />
}

/** Kolorowy kafelek z ikoną, jak ikona aplikacji. */
export const Kafelek = ({ przedmiot, maly }: { przedmiot: string; maly?: boolean }) => (
  <span className={`kafelek${maly ? ' maly' : ''}`} style={kolorPrzedmiotu(przedmiot)}>
    <IkonaPrzedmiotu przedmiot={przedmiot} rozmiar={maly ? 13 : 21} />
  </span>
)
