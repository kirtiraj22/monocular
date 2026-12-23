'use client'

import { motion } from 'framer-motion'
import { Mark } from '../../../app/components/Mark'
import { ButtonLink } from './ui'

const links = [
  ['Playground', '#playground'],
  ['Zoom', '#timeline'],
  ['Shapes', '#shapes'],
  ['Privacy', '#private'],
  ['Tools', '/tools'],
] as const

export function Nav() {
  return (
    <motion.header initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }} className="absolute inset-x-0 top-0 z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="/" className="flex items-center gap-2 font-display text-2xl font-black tracking-tight text-white no-underline drop-shadow-[0_2px_10px_rgb(14_27_19/0.5)]">
          <Mark size={26} />
          Monocular
        </a>
        <nav aria-label="Main" className="hidden gap-1 rounded-full bg-white/85 p-1.5 shadow-pill backdrop-blur md:flex">
          {links.map(([label, href]) => (
            <a key={href} href={href} className="rounded-full px-4 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:bg-ink hover:text-cream">{label}</a>
          ))}
        </nav>
        <ButtonLink href="/editor">Open editor</ButtonLink>
      </div>
    </motion.header>
  )
}