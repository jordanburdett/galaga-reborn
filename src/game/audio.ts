/**
 * AudioEngine — Web Audio API sound effects (no audio files).
 * AudioContext is created lazily on the first play call to comply with
 * browser autoplay policy.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null
  private muted = false
  private tractorBeamOscillator: OscillatorNode | null = null
  private tractorBeamGain: GainNode | null = null

  private getContext(): AudioContext | null {
    if (this.muted) return null
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext()
      } catch {
        return null
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  isMuted(): boolean {
    return this.muted
  }

  mute(): void {
    this.muted = true
    this.stopTractorBeam()
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend()
    }
  }

  unmute(): void {
    this.muted = false
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
  }

  toggle(): boolean {
    if (this.muted) {
      this.unmute()
    } else {
      this.mute()
    }
    return this.muted
  }

  /** Shoot: 80ms sawtooth 880Hz→220Hz descending */
  playShoot(): void {
    const ctx = this.getContext()
    if (!ctx) return

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.08)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.08)
  }

  /** Explosion (enemy hit): 200ms noise burst with fade */
  playExplosion(): void {
    const ctx = this.getContext()
    if (!ctx) return

    const bufferSize = Math.floor(ctx.sampleRate * 0.2)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)

    source.connect(gain)
    gain.connect(ctx.destination)
    source.start(ctx.currentTime)
  }

  /** Player death: 500ms descending tones */
  playPlayerDeath(): void {
    const ctx = this.getContext()
    if (!ctx) return

    const freqs = [600, 450, 300, 150]
    const stepDuration = 0.12

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      const startTime = ctx.currentTime + i * stepDuration
      gain.gain.setValueAtTime(0.0, startTime)
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + stepDuration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(startTime)
      osc.stop(startTime + stepDuration)
    })
  }

  /** Tractor beam: looping tone while active */
  playTractorBeamStart(): void {
    const ctx = this.getContext()
    if (!ctx) return

    this.stopTractorBeam()

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(220, ctx.currentTime)
    // Slight wobble
    osc.frequency.linearRampToValueAtTime(240, ctx.currentTime + 0.5)
    osc.frequency.linearRampToValueAtTime(220, ctx.currentTime + 1.0)

    gain.gain.setValueAtTime(0.0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(ctx.currentTime)

    this.tractorBeamOscillator = osc
    this.tractorBeamGain = gain
  }

  stopTractorBeam(): void {
    if (this.tractorBeamGain && this.tractorBeamOscillator && this.ctx) {
      const ctx = this.ctx
      this.tractorBeamGain.gain.setValueAtTime(
        this.tractorBeamGain.gain.value,
        ctx.currentTime,
      )
      this.tractorBeamGain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + 0.1,
      )
      try {
        this.tractorBeamOscillator.stop(ctx.currentTime + 0.1)
      } catch {
        // already stopped
      }
    }
    this.tractorBeamOscillator = null
    this.tractorBeamGain = null
  }

  /** Wave clear: ascending chime */
  playWaveClear(): void {
    const ctx = this.getContext()
    if (!ctx) return

    const freqs = [261, 329, 392, 523, 659]
    const stepDuration = 0.09

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      const startTime = ctx.currentTime + i * stepDuration
      gain.gain.setValueAtTime(0.0, startTime)
      gain.gain.linearRampToValueAtTime(0.18, startTime + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + stepDuration + 0.05)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(startTime)
      osc.stop(startTime + stepDuration + 0.06)
    })
  }

  destroy(): void {
    this.stopTractorBeam()
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}
