import {pressBuffer} from './press.mjs'
import {motionBuffer,motionHit} from './joints.mjs'
import {loadRail,loadWhistle} from './samples.mjs'

// Тембр, регистр и ритм входного сигнала по порядку моделей в кампании.
const calls = [
  ['single', .86, [.48]],
  ['twin', 1.14, [.22, .22]],
  ['single', .64, [.18, .46]],
  ['chime', .97, [.44, .18]],
  ['twin', .91, [.19, .19, .19]],
  ['chime', .59, [.54, .34]],
  ['single', .75, [.15, .15, .42]],
  ['twin', .68, [.42, .18, .18]]
]

export class Sound {
  constructor() {
    this.enabled = true
    this.voices = new Set()
    this.history = new WeakMap()
    this.signalEnd = -Infinity
  }

  // Вызывать из обработчика жеста. Записи загружаются параллельно.
  unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Audio) return
    if (!this.ctx) {
      try { this.ctx = new Audio() } catch { return }
      this.ready = Promise.allSettled([
        loadWhistle(this.ctx).then(clip => { this.clip = clip }),
        loadRail(this.ctx).then(rail => { this.rail = rail })
      ])
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    return this.ready
  }

  // По прямой ссылке «Начать» может быть первым жестом на странице.
  // Даём записям время до нулевой секунды расписания. Если сеть медленная,
  // смена всё равно начнётся, а на первые события ответит резервный синтез.
  async beforeShift() {
    if (!this.enabled || !this.ready) return
    let timer
    const timeout = new Promise(resolve => { timer = setTimeout(resolve, 250) })
    try { await Promise.race([this.ready, timeout]) }
    finally { clearTimeout(timer) }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled)
    if (!this.enabled) this.pause()
  }

  pause() {
    // Здесь же отменяются ещё не начавшиеся ноты. При возврате нет повтора.
    for (const voice of this.voices) {
      voice.stop()
      voice.disconnect()
    }
    this.voices.clear()
    this.history = new WeakMap()
    this.signalEnd = -Infinity
  }

  roll(field) {
    if (!this.enabled || !this.ctx || field.shift.finished) return
    for (const t of field.shift.trains) {
      const hit = motionHit(this.history, field, t)
      if (!hit) continue
      const {joint, chuff, pan, strength} = hit
      if (joint) this.play('joint', t.model, pan, strength, joint)
      if (chuff) this.play('chuff', t.model, pan, strength, chuff)
    }
  }

  play(type, model = 0, pan = 0, strength = 1, {interval = .12, tone = 1, variant = 0} = {}) {
    const ctx = this.ctx
    if (!ctx || !this.enabled) return
    const now = ctx.currentTime
    const [family, rate, rhythm] = calls[model] || calls[0]
    const out = ctx.createStereoPanner?.() || ctx.destination
    if (out.pan) {
      out.pan.value = Math.max(-1, Math.min(1, pan))
      out.connect(ctx.destination)
    }

    const emit = (source, delay, duration, volume, attack, sustain = 0) => {
      const gain = ctx.createGain()
      const start = now + delay
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume, start + attack)
      gain.gain.setValueAtTime(volume, start + attack + sustain)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      source.connect(gain).connect(out)
      this.voices.add(source)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        this.voices.delete(source)
      }
      source.start(start)
      source.stop(start + duration)
    }
    const note = (delay, hz, end, duration, volume, wave = 'sine') => {
      const osc = ctx.createOscillator()
      osc.type = wave
      osc.frequency.setValueAtTime(hz, now + delay)
      osc.frequency.exponentialRampToValueAtTime(end, now + delay + duration)
      emit(osc, delay, duration, volume, 0.004)
    }
    const sample = (buffer, delay, speed, volume) => {
      const player = ctx.createBufferSource()
      player.buffer = buffer
      player.playbackRate.value = speed
      const duration = buffer.duration / speed
      emit(player, delay, duration, volume, .001, duration - .008)
    }
    const toot = (delay, duration, speed) => {
      const hold = duration * .68
      this.signalEnd = Math.max(this.signalEnd, now + delay + duration)
      const clip = family === 'single' ? this.clip : this.rail?.[family]
      if (clip) {
        const player = ctx.createBufferSource()
        player.buffer = clip
        player.playbackRate.setValueAtTime(speed, now + delay)
        // С падением давления тон немного опускается в конце каждого свистка.
        player.playbackRate.setValueAtTime(speed, now + delay + hold * .88)
        player.playbackRate.linearRampToValueAtTime(speed * .915, now + delay + duration)
        const level = {single: .71, twin: .285, chime: .325}[family]
        emit(player, delay, duration, level, .018, hold)
      } else {
        // До загрузки сохраняем интервалы созвучия и ритм каждой машины.
        const tones = {single: [814, 2442], twin: [416, 510], chime: [576, 684, 862]}[family]
        for (const hz of tones) {
          const osc = ctx.createOscillator()
          osc.frequency.setValueAtTime(.92 * hz * speed, now + delay)
          osc.frequency.linearRampToValueAtTime(hz * speed, now + delay + .05)
          emit(osc, delay, duration, hz > 2000 ? .025 : .18 / Math.sqrt(tones.length), .024, hold)
        }
      }
    }

    // Под сигналом приглушаем новые удары. После гудка возвращаем громкость за ¼ с.
    const motion = strength * (1 - .6 * Math.min(1, Math.max(0, (this.signalEnd + .25 - now) * 4)))
    switch (type) {
      case 'joint': {
        const pair = this.rail?.joints
        if (!pair) this.knock ??= motionBuffer(ctx, false)
        sample(pair?.[2 * variant] || this.knock, 0, tone, .185 * motion)
        sample(pair?.[2 * variant + 1] || this.knock, interval, tone * .976, .162 * motion)
        break
      }
      case 'chuff': {
        const clip = this.rail?.chuffs[variant] || (this.hiss ??= motionBuffer(ctx, true))
        const pitch = Math.max(.81, Math.min(1.28, .206 / interval))
        sample(clip, 0, pitch, (variant % 2 ? .098 : .13) * motion)
        break
      }
      case 'enter': {
        let delay = 0
        for (const duration of rhythm) {
          toot(delay, duration, rate)
          delay += duration + 0.075
        }
        break
      }
      case 'arrive':
        toot(0, 0.27, rate)
        note(0.23, 660, 660, 0.42, 0.085)
        note(0.34, 880, 880, 0.55, 0.075)
        break
      case 'depart':
        if (this.rail) sample(this.rail.guard, 0, .85, .185)
        else note(0, 988, 988, 0.34, 0.065)
        toot(.29, .49, rate * 1.08)
        break
      case 'click':
        note(0, 520, 130, 0.06, 0.15, 'triangle')
        note(0.042, 960, 430, 0.065, 0.09)
        break
      case 'alarm':
        for (const delay of [0, 0.2, 0.4]) toot(delay, 0.155, rate * 1.18)
        note(0.43, 1470, 490, 0.7, 0.046, 'triangle')
        break
      case 'crash':
        note(0, 178, 46, 0.67, 0.3, 'triangle')
        for (const [i, hz] of [1400, 750, 390, 970, 490].entries()) {
          note(0.035 + i * 0.078, hz, hz * 0.5, 0.33, 0.11 - i * 0.015, 'triangle')
        }
        break
      case 'press': {
        this.press ??= pressBuffer(ctx)
        const player=ctx.createBufferSource()
        player.buffer=this.press
        emit(player,0.2,this.press.duration,0.42,0.001,this.press.duration-0.02)
        break
      }
      case 'midnight':
        for(const delay of [.6,1.65,2.7]){
          for(const [ratio,volume] of [[1,.12],[2.01,.055],[2.74,.029],[4.05,.011]]){
            note(delay,294*ratio,293*ratio,1.75,volume)
          }
        }
        break
      case 'win':
        for (const [i, hz] of [392, 494, 587, 784].entries()) {
          note(i * 0.12, hz, hz, 0.66, 0.11)
        }
        break
      case 'error':
        note(0, 330, 294, 0.31, 0.11)
        note(0.14, 247, 196, 0.45, 0.1)
    }
  }
}
