export const secondsPerSlide = 5

export function sceneAt(time: number, count: number) {
  return Math.floor(time / secondsPerSlide) % count
}

export function selectQuality(width: number) {
  return width <= 680 ? 'mobile' : 'wide'
}
