import * as React from "react"

// Narrow desktop windows should retain the desktop studio. Touch tablets still
// receive the tablet/mobile layout up to the wider tablet breakpoint.
const PHONE_BREAKPOINT = 768
const TABLET_BREAKPOINT = 1024

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState(() => {
    if (typeof window === 'undefined') return false
    const touch = window.matchMedia('(pointer: coarse) and (hover: none)').matches
    return window.innerWidth <= PHONE_BREAKPOINT || (touch && window.innerWidth <= TABLET_BREAKPOINT)
  })

  React.useEffect(() => {
    const update = () => {
      const touch = window.matchMedia('(pointer: coarse) and (hover: none)').matches
      setIsMobile(window.innerWidth <= PHONE_BREAKPOINT || (touch && window.innerWidth <= TABLET_BREAKPOINT))
    }
    window.addEventListener('resize', update)
    update()
    return () => window.removeEventListener('resize', update)
  }, [])

  return !!isMobile
}
