import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="flex items-center justify-between px-8 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-violet-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">M</span>
          </div>
          <span className="font-semibold text-gray-900">Metaspace</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign in</Link>
          <Link href="/signup" className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 transition-colors">Get started</Link>
        </div>
      </nav>
      <section className="px-8 py-24 text-center max-w-3xl mx-auto">
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Your team&apos;s virtual office,{' '}
          <span className="text-violet-600">reimagined</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10">
          Build custom 2D spaces, invite your team, and collaborate in real time.
        </p>
        <Link href="/signup" className="inline-block rounded-xl bg-violet-600 px-8 py-4 text-base font-semibold text-white hover:bg-violet-700 transition-colors shadow-lg shadow-violet-200">
          Get started free →
        </Link>
      </section>
      <section className="px-8 py-16 max-w-5xl mx-auto">
        <div className="grid grid-cols-3 gap-8">
          {[
            { title: 'Build Your World', icon: '🏗️', desc: 'Drag-and-drop map editor with walls, desks, plants, and more.' },
            { title: 'Move Freely', icon: '🎮', desc: 'Navigate with keyboard controls. See teammates as animated avatars.' },
            { title: 'Invite Your Team', icon: '👥', desc: 'Share your space URL. Anyone with an account can join instantly.' },
          ].map(f => (
            <div key={f.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-2 font-semibold text-gray-900">{f.title}</h3>
              <p className="text-sm text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
