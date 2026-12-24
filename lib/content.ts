// SAMPLE sub-services and reviews: replace with the owner's real ones (later served from the database).
export type MoodId = "petal" | "gel" | "acrylic" | "art" | "pedi" | "home";

export interface SubService { name: string; desc: string; price: number; mins: number; image: string }

export interface Service {
  id: MoodId; slug: string; name: string; tagline: string; body: string;
  image: string; alt: string; bestFor: string; subs: SubService[];
}

export const services: Service[] = [
  { id: "petal", slug: "manicure", name: "Manicure", tagline: "The quiet classic", body: "Shaping, cuticle care and a clean, glossy finish. For hands that look looked-after without announcing it.", image: "/images/svc-manicure.webp", alt: "Hand with short natural nails resting on marble beside rose petals", bestFor: "Weekdays, interviews, everyday elegance", subs: [
      { name: "Classic manicure", desc: "Shaping, cuticle care and a clean polish.", price: 8000, mins: 45, image: "/images/svc-manicure.webp" },
      { name: "Spa manicure", desc: "Classic plus a warm soak and hand massage.", price: 12000, mins: 60, image: "/images/client-hands.webp" },
      { name: "French tips", desc: "Crisp white tips on a sheer base.", price: 10000, mins: 50, image: "/portfolio/p15.webp" },
      { name: "Nail repair", desc: "Fix for a broken or lifted nail.", price: 2000, mins: 20, image: "/images/tools-flatlay.webp" },
    ] },
  { id: "gel", slug: "gel", name: "Gel", tagline: "Colour that keeps its shine", body: "A glass-like finish that stays flawless through weeks of typing, cooking and carrying shopping.", image: "/images/svc-gel.webp", alt: "Hand with glossy rose-beige almond gel nails and a gold ring", bestFor: "Anyone who wants it to simply last", subs: [
      { name: "Gel polish", desc: "Chip-resistant colour with a mirror shine.", price: 12000, mins: 60, image: "/images/svc-gel.webp" },
      { name: "Builder gel", desc: "Strengthening gel for natural nails.", price: 15000, mins: 75, image: "/images/polish-pour.webp" },
      { name: "Gel overlay", desc: "A protective gel layer over your own nails.", price: 14000, mins: 60, image: "/portfolio/p34.webp" },
      { name: "Removal and refresh", desc: "Safe soak-off, then a fresh finish.", price: 5000, mins: 30, image: "/portfolio/p11.webp" },
    ] },
  { id: "acrylic", slug: "acrylic", name: "Acrylic", tagline: "Length, shape, structure", body: "Sculpted to the shape you've been screenshotting: coffin, almond, stiletto. Strong enough to live in.", image: "/images/svc-acrylic.webp", alt: "Hand with long coffin acrylic nails in an ombré champagne nude on satin", bestFor: "Occasions, statements, big plans", subs: [
      { name: "Full set", desc: "A sculpted set in your choice of shape and length.", price: 25000, mins: 120, image: "/images/svc-acrylic.webp" },
      { name: "Infill", desc: "Refresh the growth on an existing set.", price: 15000, mins: 75, image: "/portfolio/p03.webp" },
      { name: "Ombré and chrome", desc: "Gradient or mirror finish added to a set.", price: 8000, mins: 30, image: "/portfolio/p21.webp" },
      { name: "Soak-off and rebuild", desc: "Remove the old set and start fresh.", price: 30000, mins: 150, image: "/portfolio/p30.webp" },
    ] },
  { id: "art", slug: "nail-art", name: "Nail art", tagline: "Small paintings, worn daily", body: "Fine gold lines, pressed flowers, pearls. Bring a picture or a mood and we'll draw the rest.", image: "/images/svc-nailart.webp", alt: "Long nails with gold line work, pearls and a pressed flower", bestFor: "Weddings, birthdays, just because", subs: [
      { name: "Gold line work", desc: "Fine metallic lines, hand-drawn.", price: 4000, mins: 30, image: "/portfolio/p04.webp" },
      { name: "Pressed flowers", desc: "Real dried flowers sealed under gel.", price: 6000, mins: 45, image: "/images/svc-nailart.webp" },
      { name: "Pearls and crystals", desc: "Placed by hand, finished to last.", price: 5000, mins: 30, image: "/portfolio/p17.webp" },
      { name: "Hand-painted designs", desc: "Bring a picture and we'll paint it.", price: 8000, mins: 60, image: "/portfolio/p09.webp" },
    ] },
  { id: "pedi", slug: "pedicure", name: "Pedicure", tagline: "Slow down, starting at the feet", body: "A warm soak, a flawless polish, and a massage that lasts a little longer than you expected.", image: "/images/svc-pedicure.webp", alt: "Feet with terracotta polish on a stone ledge beside a rolled towel", bestFor: "Rest days and holiday prep", subs: [
      { name: "Classic pedicure", desc: "Soak, shape, polish.", price: 10000, mins: 60, image: "/images/svc-pedicure.webp" },
      { name: "Spa pedicure", desc: "Scrub, mask and a long foot massage.", price: 15000, mins: 80, image: "/portfolio/p26.webp" },
      { name: "Gel pedicure", desc: "Long-wear shine for sandal season.", price: 14000, mins: 70, image: "/portfolio/p01.webp" },
      { name: "Callus care", desc: "Smoothing for hard, dry heels.", price: 5000, mins: 30, image: "/images/polish-row.webp" },
    ] },
  { id: "home", slug: "home", name: "At your place", tagline: "The studio, at your sofa", body: "We bring the kit, the lamp and the calm. You bring the playlist. The travel fee is shown before you commit.", image: "/images/svc-home.webp", alt: "A manicurist painting a client's nails on a sunlit sofa", bestFor: "Busy weeks, new mums, hosting day", subs: [
      { name: "Manicure at home", desc: "Classic manicure in your space.", price: 12000, mins: 60, image: "/images/svc-home.webp" },
      { name: "Gel at home", desc: "Gel polish at your door.", price: 16000, mins: 75, image: "/portfolio/p10.webp" },
      { name: "Acrylic at home", desc: "Full set or infill at your place.", price: 30000, mins: 130, image: "/portfolio/p33.webp" },
      { name: "Small groups", desc: "Two or more guests, one visit.", price: 20000, mins: 120, image: "/portfolio/p27.webp" },
    ] },
];

export const heroes = [
  { id: "blush", image: "/images/hero-blush.webp", alt: "Hand resting at the collarbone with sheer blush almond nails and a gold ring" },
  { id: "mocha", image: "/images/hero-mocha.webp", alt: "Hand with long mocha coffin nails with a fine gold line on cream linen" },
] as const;

export const steps = [
  { title: "Arrive", image: "/images/studio.webp", alt: "Bright nail studio with a white desk and gold lamp", text: "Step into a room that's softly lit and kept calm. For the next little while, your hands get to just be hands." },
  { title: "Choose", image: "/images/polish-row.webp", alt: "Five polish bottles in blush, mocha, burgundy, champagne and cream", text: "Colour, shape, length. We talk it through, you point at a picture, and we make it yours." },
  { title: "Settle in", image: "/images/tools-flatlay.webp", alt: "Gold nail tools and fine brushes on cream fabric", text: "Steady hands, fine tools and a pace that isn't watching the clock. This is the part you can't rush." },
  { title: "Glow", image: "/images/polish-pour.webp", alt: "A drop of nude polish falling from the brush beside a gold-capped bottle", text: "The final gloss goes on and the set comes alive. Nails that still look this good long after you've left." },
];

export const reviews = [
  { name: "Client name", note: "Gel set", text: "Sample review. Approved client reviews from the dashboard will appear here." },
  { name: "Client name", note: "Acrylic set", text: "Sample review. Approved client reviews from the dashboard will appear here." },
  { name: "Client name", note: "Home visit", text: "Sample review. Approved client reviews from the dashboard will appear here." },
];

export const naira = (n: number) => "₦" + n.toLocaleString("en-NG");
export const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
