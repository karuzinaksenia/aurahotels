if (typeof window !== 'undefined') {
  HTMLElement.prototype.scrollIntoView = () => {}
  window.matchMedia = query => ({ matches: query.includes('reduced-motion'), addEventListener() {}, removeEventListener() {} })
  HTMLMediaElement.prototype.play = () => Promise.resolve()
  HTMLMediaElement.prototype.pause = () => {}
  window.serve = () => { throw Error('Provide a local API fixture') }
  jest.mock('@brojs/cli', () => ({
    getConfigValue: key => key === 'she-wolves.api' ? 'http://localhost/api' : undefined,
    getNavigation: () => ({}), getNavigationValue: key => key === 'she-wolves.main' ? '/she-wolves' : undefined,
    getFeatures: () => Object.fromEntries(['aiagent','booking','loyaltyProgram','birthdayBonus','hotelReviews','supportChat']
      .map(key => [key, { on: true }])),
  }))
}
