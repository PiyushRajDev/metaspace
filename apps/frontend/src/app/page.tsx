'use client'
import Link from 'next/link'
import { motion } from 'framer-motion'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' },
  }),
}

const FEATURES = [
  {
    title: 'Build Your World',
    icon: '🏗️',
    desc: 'Drag-and-drop map editor with walls, desks, plants, and more.',
  },
  {
    title: 'Move Freely',
    icon: '🎮',
    desc: 'Navigate with keyboard controls. See teammates as animated avatars.',
  },
  {
    title: 'Invite Your Team',
    icon: '👥',
    desc: 'Share your space URL. Anyone with an account can join instantly.',
  },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <nav className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800 md:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600">
            <span className="text-xs font-bold text-white">M</span>
          </div>
          <span className="font-semibold text-gray-900 dark:text-gray-100">Metaspace</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 sm:block"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-700"
          >
            Get started
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-3xl px-6 py-20 text-center md:px-8 md:py-28">
        <motion.h1
          custom={0}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="mb-6 text-4xl font-bold leading-tight text-gray-900 dark:text-white md:text-5xl"
        >
          Your team&apos;s virtual office, <span className="text-violet-600">reimagined</span>
        </motion.h1>
        <motion.p
          custom={1}
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="mb-10 text-lg text-gray-500 dark:text-gray-400 md:text-xl"
        >
          Build custom 2D spaces, invite your team, and collaborate in real time.
        </motion.p>
        <motion.div custom={2} initial="hidden" animate="visible" variants={fadeUp}>
          <Link
            href="/signup"
            className="inline-block rounded-xl bg-violet-600 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-violet-200 transition-colors hover:bg-violet-700 dark:shadow-violet-900/40"
          >
            Get started free →
          </Link>
        </motion.div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16 md:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i + 3}
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">{f.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <footer className="border-t border-gray-100 px-6 py-8 dark:border-gray-800 md:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-violet-600">
              <span className="text-[10px] font-bold text-white">M</span>
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Metaspace</span>
          </div>
          <div className="flex items-center gap-6">
            <Link
              href="/login"
              className="text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Sign up
            </Link>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-600">
            © {new Date().getFullYear()} Metaspace. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
