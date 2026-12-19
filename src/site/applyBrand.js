// Applies content.brand and content.seo to the page: colour variables, fonts
// and the title / description / share tags.
import { plainText } from '../content/utils.js'

// Bundled with the site; anything else in FONT_OPTIONS loads from Google Fonts
const BUNDLED = ['Montserrat', 'Instrument Serif', 'Caveat']
export const FONT_OPTIONS = {
  heading: ['Montserrat', 'Jost', 'Poppins', 'Inter', 'Playfair Display', 'Cormorant Garamond', 'DM Serif Display'],
  accent: ['Instrument Serif', 'Playfair Display', 'Cormorant Garamond', 'DM Serif Display', 'Lora'],
  body: ['Montserrat', 'Jost', 'Poppins', 'Inter', 'Lora'],
}
const SERIFS = ['Instrument Serif', 'Playfair Display', 'Cormorant Garamond', 'DM Serif Display', 'Lora']
const stack = (name) => `'${name}', ${SERIFS.includes(name) ? 'Georgia, serif' : 'system-ui, sans-serif'}`

function loadGoogleFont(name) {
  if (BUNDLED.includes(name)) return
  const id = `gf-${name.replace(/\s+/g, '-')}`
  if (document.getElementById(id)) return
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap`
  document.head.appendChild(link)
}

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value ?? '')
}

export function applyBrand(content, root = document.documentElement) {
  const { colors, fonts } = content.brand
  for (const [name, value] of Object.entries(colors)) {
    if (/^#[0-9a-f]{3,8}$/i.test(value)) root.style.setProperty(`--${name}`, value)
  }
  for (const [role, name] of Object.entries(fonts)) {
    if (!name) continue
    loadGoogleFont(name)
    root.style.setProperty(`--font-${role}`, stack(name))
  }
}

export function applySeo(content) {
  const { seo, brand } = content
  document.title = plainText(seo.title || brand.name)
  setMeta('name', 'description', seo.description)
  setMeta('property', 'og:title', plainText(seo.title))
  setMeta('property', 'og:description', seo.description)
  setMeta('property', 'og:type', 'website')
  if (seo.image) setMeta('property', 'og:image', new URL(seo.image, window.location.href).href)
  setMeta('name', 'theme-color', content.brand.colors.ink)
}
