"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { heroes } from "@/lib/content";
import Scrub from "./Scrub";

export default function Hero() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % heroes.length), 7000);
    return () => clearInterval(t);
  }, []);
  return (
    <Scrub mode="exit" className="hero">
      <div className="hero-in" data-m={heroes[i].id}>
        <div className="hero-media">
          {heroes.map((x, n) => (
            <Image key={x.id} src={x.image} alt={x.alt} fill priority={n === 0} sizes="100vw" className={n === i ? "on" : ""} />
          ))}
        </div>
        <div className="hero-fade" />
        <div className="wrap hero-copy">
          <p className="kicker">Pretty Fingers nailed it</p>
          <h1>Hands that look like <em>you meant it.</em></h1>
          <p className="lede">Unhurried, detailed nail work in a calm studio, or brought to your living room. For the woman who notices her hands every time she reaches for something.</p>
          <div className="row">
            <Link href="/book" className="btn btn-dark">Reserve your time</Link>
            <Link href="/portfolio" className="btn btn-ghost">See the work</Link>
          </div>
        </div>
      </div>
    </Scrub>
  );
}
