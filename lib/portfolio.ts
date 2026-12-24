// Tags are a first pass: edit freely. Alt text is generic: replace with real descriptions when you have them.
export type Tag = string;
export interface Work { src: string; w: number; h: number; tags: Tag[]; alt: string; featured?: boolean }


export const works: Work[] = [
  { src: "/portfolio/p01.webp", w: 1050, h: 1400, tags: ["Pedicure"], alt: "Pretty Fingers pedicure set, photo 1" },
  { src: "/portfolio/p02.webp", w: 1050, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 2", featured: true },
  { src: "/portfolio/p03.webp", w: 1071, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 3" },
  { src: "/portfolio/p04.webp", w: 1152, h: 1366, tags: ["French"], alt: "Pretty Fingers french set, photo 4", featured: true },
  { src: "/portfolio/p05.webp", w: 789, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 5" },
  { src: "/portfolio/p06.webp", w: 1050, h: 1400, tags: ["Nail art", "French"], alt: "Pretty Fingers nail art set, photo 6" },
  { src: "/portfolio/p07.webp", w: 790, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 7" },
  { src: "/portfolio/p08.webp", w: 1050, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 8" },
  { src: "/portfolio/p09.webp", w: 790, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 9", featured: true },
  { src: "/portfolio/p10.webp", w: 790, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 10" },
  { src: "/portfolio/p11.webp", w: 790, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 11" },
  { src: "/portfolio/p12.webp", w: 790, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 12" },
  { src: "/portfolio/p13.webp", w: 789, h: 1400, tags: ["Nail art", "French"], alt: "Pretty Fingers nail art set, photo 13" },
  { src: "/portfolio/p14.webp", w: 789, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 14" },
  { src: "/portfolio/p15.webp", w: 790, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 15", featured: true },
  { src: "/portfolio/p16.webp", w: 790, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 16", featured: true },
  { src: "/portfolio/p17.webp", w: 790, h: 1400, tags: ["Nail art", "French"], alt: "Pretty Fingers nail art set, photo 17" },
  { src: "/portfolio/p18.webp", w: 1050, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 18" },
  { src: "/portfolio/p19.webp", w: 790, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 19" },
  { src: "/portfolio/p20.webp", w: 790, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 20" },
  { src: "/portfolio/p21.webp", w: 789, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 21", featured: true },
  { src: "/portfolio/p22.webp", w: 789, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 22" },
  { src: "/portfolio/p23.webp", w: 789, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 23" },
  { src: "/portfolio/p24.webp", w: 1050, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 24" },
  { src: "/portfolio/p25.webp", w: 790, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 25" },
  { src: "/portfolio/p26.webp", w: 789, h: 1400, tags: ["Pedicure"], alt: "Pretty Fingers pedicure set, photo 26" },
  { src: "/portfolio/p27.webp", w: 790, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 27" },
  { src: "/portfolio/p28.webp", w: 789, h: 1400, tags: ["French"], alt: "Pretty Fingers french set, photo 28" },
  { src: "/portfolio/p29.webp", w: 789, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 29" },
  { src: "/portfolio/p30.webp", w: 1050, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 30", featured: true },
  { src: "/portfolio/p31.webp", w: 790, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 31" },
  { src: "/portfolio/p32.webp", w: 790, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 32" },
  { src: "/portfolio/p33.webp", w: 1050, h: 1400, tags: ["Nail art"], alt: "Pretty Fingers nail art set, photo 33", featured: true },
  { src: "/portfolio/p34.webp", w: 789, h: 1400, tags: ["Chrome"], alt: "Pretty Fingers chrome set, photo 34" },
];

export const featured = works.filter((w) => w.featured);
