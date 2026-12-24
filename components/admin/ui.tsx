import type { ReactNode } from "react";
export const STATUS: Record<string, string> = { pending: "Awaiting payment", awaiting_approval: "Needs approval", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", no_show: "No-show", expired: "Expired" };
export const Badge = ({ s }: { s: string }) => <span className={`badge s-${s}`}>{STATUS[s] ?? s}</span>;
export const Stat = ({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) => <div className="astat"><span>{label}</span><b>{value}</b>{hint && <small>{hint}</small>}</div>;
export const Card = ({ title, children, action }: { title?: string; children: ReactNode; action?: ReactNode }) => <section className="acard">{(title || action) && <header><h2>{title}</h2>{action}</header>}{children}</section>;
export const Page = ({ title, lede, children }: { title: string; lede?: string; children: ReactNode }) => <div className="apage"><h1>{title}</h1>{lede && <p className="muted">{lede}</p>}{children}</div>;
export const OpBtn = ({ op, id, label, cls = "btn-ghost", action }: { op: string; id: string; label: string; cls?: string; action: (f: FormData) => Promise<void> }) =>
  <form action={action} style={{ display: "inline" }}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} /><button className={`btn ${cls} btn-sm`}>{label}</button></form>;
