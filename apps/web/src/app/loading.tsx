export default function Loading() {
  return (
    <main className="foundation-shell foundation-loading" aria-busy="true" aria-live="polite">
      <header className="site-header">
        <span className="wordmark">
          <span aria-hidden="true" className="wordmark__key">
            T
          </span>
          <span>Tenvero</span>
        </span>
        <p>Foundation docket · platform status</p>
      </header>
      <section className="loading-record">
        <p className="eyebrow">Live dependency route</p>
        <h1>Checking the shared record</h1>
        <div aria-hidden="true" className="loading-spine">
          {Array.from({ length: 7 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      </section>
    </main>
  )
}
