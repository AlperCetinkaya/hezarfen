import type { Command } from './sim/flight'

export class Keyboard {
  private keys = new Set<string>()

  clear = () => this.keys.clear()

  read = (): Command => ({
    pitch: Number(this.keys.has('KeyS')) - Number(this.keys.has('KeyW')),
    // A sustained full 55° bank is very tight at paper-plane speeds.
    bank: 0.53 * (Number(this.keys.has('KeyD')) - Number(this.keys.has('KeyA'))),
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
