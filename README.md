# Found47 website

React + Vite. Needs Node 20.19 or newer.

    npm install
    npm run dev            # local development
    npm run build          # production site in dist/
    npm run build:single   # one self-contained HTML file in dist-single/

Edit content, rates and contact details in `src/data.js`.
Price rules are in `src/pricing.js` (Saturday and Sunday count as weekend).

## Testimonials

The testimonials slider stays hidden until you add real guest quotes to
`TESTIMONIALS` in `src/data.js`, as `[quote, name, event]`.

## Motion and structure

- `src/lib/motion.js`: shared easing and entrance animations (Framer Motion).
- `src/lib/scroll.js`: smooth scrolling (Lenis), in-page links, scroll locking.
- `src/components/ui/`: reusable pieces (Button, Counter, Reveal/Title, Cursor, Icon).
- The pinned sideways photo gallery uses GSAP ScrollTrigger. It loads only on
  screens wider than 860px, so phones never download it.
- Everything respects the visitor's reduced-motion setting: no intro, no
  pinning, and content appears without animation.
