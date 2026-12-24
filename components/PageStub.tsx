import Reveal from "./Reveal";
export default function PageStub({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="section stub"><div className="wrap narrow"><Reveal><h1 className="h2">{title}</h1><p className="lede">{children}</p></Reveal></div></section>
  );
}
