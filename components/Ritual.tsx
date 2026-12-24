"use client";
import Image from "next/image";
import { useState } from "react";
import { steps } from "@/lib/content";
import Scrub from "./Scrub";

export default function Ritual() {
  const [i, setI] = useState(0);
  const s = steps[i];
  return (
    <Scrub mode="pin" className="ritual" onProgress={(p) => setI(Math.min(steps.length - 1, Math.floor(p * steps.length)))}>
      <div className="ritual-pin">
        <div className="ritual-media">
          {steps.map((x, n) => <Image key={x.title} src={x.image} alt={x.alt} fill sizes="(min-width: 900px) 58vw, 94vw" className={n === i ? "on" : ""} />)}
        </div>
        <div className="ritual-text">
          <p className="kicker">The process</p>
          <div key={s.title} className="ritual-step"><h2 className="h2">{s.title}</h2><p className="lede">{s.text}</p></div>
          <div className="bar" aria-hidden="true"><i /></div>
        </div>
      </div>
    </Scrub>
  );
}
