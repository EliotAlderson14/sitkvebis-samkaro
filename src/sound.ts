const tones = {
  click: [530],
  start: [392, 523, 659, 784],
  good: [659, 988],
  bad: [330, 247],
  end: [523, 659, 784, 1047, 1319],
}
let audio: AudioContext | undefined
export function play(name: keyof typeof tones) {
  try {
    const ctx = (audio ??= new AudioContext())
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    tones[name].forEach((freq, i) => {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain()
      const t = ctx.currentTime + i * 0.105,
        d = name === 'click' ? 0.09 : 0.46
      osc.type = name === 'bad' ? 'triangle' : 'sine'
      osc.frequency.value = freq
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(0.075, t + 0.012)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + d)
      osc.connect(amp).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + d + 0.01)
    })
  } catch {
    /* Audio is optional on browsers that block it. */
  }
}
