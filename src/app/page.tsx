// Platform root — shown when visiting the King POD domain directly (not a tenant store)
export default function PlatformPage() {
  return (
    <main className="min-h-screen bg-pine-deep flex items-center justify-center">
      <div className="text-center">
        <h1
          className="text-cream text-5xl font-display uppercase tracking-widest mb-4"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          King POD
        </h1>
        <p
          className="text-muted text-lg"
          style={{ fontFamily: 'var(--font-body)' }}
        >
          The platform is loading.
        </p>
      </div>
    </main>
  )
}
