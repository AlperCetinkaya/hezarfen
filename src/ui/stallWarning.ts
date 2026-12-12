import { stallExcess } from '../sim/flight'

export function stallWarning(alpha: number) {
  if (stallExcess(alpha) === 0) return ''
  return alpha > 0 ? 'Tutunma kaybı · W ile burnu indir' : 'Tutunma kaybı · S ile burnu kaldır'
}
