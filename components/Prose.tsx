export default function Prose({ title, updated, children, draft = false }: { title: string; updated: string; children: React.ReactNode; draft?: boolean }) {
  return (
    <section className="auth"><div className="wrap narrow prose">
      <p className="kicker">Last updated {updated}</p><h1 className="pf-title">{title}</h1>
      {draft && <p className="note">Draft for the business to review and approve before launch. Items in [square brackets] need the owner's details.</p>}
      {children}
    </div></section>
  );
}
