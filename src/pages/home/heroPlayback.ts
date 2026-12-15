export const secondsPerSlide = 5

export function sceneAt(time: number, count: number) {
  return Math.floor(time / secondsPerSlide) % count
}

type Connection = { saveData?: boolean, effectiveType?: string, downlink?: number }

export function selectQuality(width: number, density: number, network?: Connection) {
  if (width <= 680) return 'mobile'
  const limited = network?.saveData || ['slow-2g', '2g', '3g'].includes(network?.effectiveType)
    || (network?.downlink ?? Infinity) < 9
  return width >= 1100 && width * density >= 2304 && !limited ? 'uhd' : 'hd'
}
