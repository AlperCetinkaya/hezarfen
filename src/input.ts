import { keyboardSensitivity } from './config/flight'
import type { Command } from './sim/flight'

export class Keyboard {
  private keys = new Set<string>()

  clear = () => this.keys.clear()

  private axis(positive: string, negative: string) {
    return Number(this.keys.has(positive)) - Number(this.keys.has(negative))
  }

  read = (): Command => ({
    pitch: keyboardSensitivity.pitch * this.axis('KeyS', 'KeyW'),
    bank: keyboardSensitivity.bank * this.axis('KeyD', 'KeyA'),
  })

  listen(togglePause: () => void, reset: () => void, launch: () => void) {
    window.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.repeat) return
      if (event.code === 'Escape') togglePause()
      if (event.code === 'KeyR') reset()
      if (event.code === 'Enter' && !(event.target instanceof HTMLButtonElement)) launch()
      if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].includes(event.code)) this.keys.add(event.code)
    })
    window.addEventListener('keyup', (event) => this.keys.delete(event.code))
    window.addEventListener('blur', this.clear)
    window.addEventListener('touchcancel', this.clear)
  }
}
