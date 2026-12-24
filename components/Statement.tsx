import Image from "next/image";
import Scrub from "./Scrub";

const text = "Your hands are in every photo, every handshake, every *quiet moment* at your desk. We think they deserve better than a *rushed appointment.*";

export default function Statement() {
  const words = text.split("*").flatMap((chunk, k) => chunk.split(" ").filter(Boolean).map((w) => ({ w, em: k % 2 === 1 })));
  return (
    <Scrub className="statement-sec">
      <div className="fl fl1" style={{ "--amt": "-170px" } as React.CSSProperties}><Image src="/portfolio/p04.webp" alt="" fill sizes="20vw" /></div>
      <div className="fl fl2" style={{ "--amt": "140px" } as React.CSSProperties}><Image src="/portfolio/p21.webp" alt="" fill sizes="20vw" /></div>
      <p className="statement" style={{ "--n": words.length } as React.CSSProperties}>
        {words.map((x, i) => (
          <span key={i} className={`w ${x.em ? "em" : ""}`} style={{ "--i": i } as React.CSSProperties}>{x.w} </span>
        ))}
      </p>
    </Scrub>
  );
}
