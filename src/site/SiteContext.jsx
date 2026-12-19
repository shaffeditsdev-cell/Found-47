import { createContext, useContext } from 'react'

const SiteContext = createContext(null)
export const SiteProvider = SiteContext.Provider

// The current site document (published, preview or fallback)
export function useContent() {
  return useContext(SiteContext).content
}
export function useSite() {
  return useContext(SiteContext)
}
