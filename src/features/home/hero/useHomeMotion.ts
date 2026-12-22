import { useEffect, useRef } from 'react'

export function useHomeMotion(featuredReady: boolean) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const home = root.current
    const intro = home?.querySelector<HTMLElement>('.aura-scenery')
    if (!home || !intro || !('IntersectionObserver' in window)) return

    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function update() {
      frame = 0
      if (!intro) return
      const { top, height } = intro.getBoundingClientRect()
      const center = (top + height / 2) / window.innerHeight
      // The title stays still around the middle of the screen for reading.
      const enter = Math.min(1, Math.max(0, (1 - center) / .32))
      const exit = Math.min(1, Math.max(0, (.4 - center) / .4))
      intro.style.setProperty('--open', String(1 - (1 - enter) ** 2))
      intro.style.setProperty('--drift', String(exit * exit))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === intro) {
          if (entry.isIntersecting) {
            schedule()
            window.addEventListener('scroll', schedule, { passive: true })
          } else window.removeEventListener('scroll', schedule)
        } else if (entry.isIntersecting && (entry.intersectionRatio >= .16 || entry.boundingClientRect.top <= 0)) {
          entry.target.classList.add('aura-revealed')
          observer.unobserve(entry.target)
        }
      }
    }, { rootMargin: '100px 0px 0px 0px', threshold: [0, .16] })

    function reset() {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      frame = 0
      home?.classList.remove('aura-motion')
      intro?.style.removeProperty('--open')
      intro?.style.removeProperty('--drift')
    }
    function configure() {
      reset()
      if (preference.matches) {
        home?.querySelectorAll('[data-reveal], .aura-featured-media').forEach(element => {
          element.getAnimations?.({ subtree: true }).forEach(animation => animation.cancel())
        })
        return
      }
      if (!home || !intro) return
      update()
      home.classList.add('aura-motion')
      observer.observe(intro)
      home.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node))
      window.addEventListener('resize', schedule)
    }
    configure()
    preference.addEventListener('change', configure)
    return () => {
      preference.removeEventListener('change', configure)
      reset()
    }
  }, [featuredReady])
  return root
}
