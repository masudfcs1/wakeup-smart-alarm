#!/usr/bin/env python3
"""Generate lightweight, warm, loopable WAV audio assets for WakeUp."""
import math
import os
import random
import struct
import wave

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "sounds")
SAMPLE_RATE = 22050  # Clean quality, compact bundle size


def write_wav(filename: str, samples: list[float]) -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    path = os.path.join(OUT_DIR, filename)
    # Soft normalize to avoid clipping
    peak = max((abs(s) for s in samples), default=1.0) or 1.0
    scale = 0.85 / peak if peak > 0.85 else 1.0
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            v = max(-1.0, min(1.0, s * scale))
            frames.extend(struct.pack("<h", int(v * 32767)))
        wf.writeframes(bytes(frames))
    print(f"wrote {filename}: {len(samples) / SAMPLE_RATE:.2f}s ({os.path.getsize(path) // 1024} KB)")


def apply_fade(samples: list[float], fade_sec: float = 0.08) -> list[float]:
    n = int(fade_sec * SAMPLE_RATE)
    total = len(samples)
    for i in range(min(n, total // 2)):
        w = i / n
        samples[i] *= w
        samples[total - 1 - i] *= w
    return samples


def gen_gentle_sunrise(dur: float = 4.0) -> list[float]:
    # Warm Fmaj9 arpeggio pad
    notes = [174.61, 220.0, 261.63, 329.63, 392.0, 523.25]
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        val = 0.0
        for idx, f in enumerate(notes):
            start = idx * 0.45
            if t >= start:
                dt = t - start
                env = min(1.0, dt / 0.12) * math.exp(-dt * 0.9)
                val += env * (0.65 * math.sin(2 * math.pi * f * t) + 0.2 * math.sin(2 * math.pi * f * 2 * t))
        out[i] = val * 0.28
    return apply_fade(out, 0.15)


def gen_morning_piano(dur: float = 4.0) -> list[float]:
    chords = [
        (0.0, [261.63, 329.63, 392.0, 493.88]),
        (1.0, [220.0, 261.63, 329.63, 392.0]),
        (2.0, [174.61, 220.0, 261.63, 329.63]),
        (3.0, [196.0, 246.94, 293.66, 392.0]),
    ]
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        val = 0.0
        for start, freqs in chords:
            dt = t - start
            if 0 <= dt < 1.3:
                env = min(1.0, dt / 0.02) * math.exp(-dt * 2.2)
                for f in freqs:
                    val += env * (
                        0.7 * math.sin(2 * math.pi * f * dt)
                        + 0.22 * math.sin(2 * math.pi * f * 2 * dt) * math.exp(-dt * 3.0)
                        + 0.08 * math.sin(2 * math.pi * f * 3 * dt) * math.exp(-dt * 4.0)
                    )
        out[i] = val * 0.16
    return apply_fade(out, 0.08)


def gen_classic_bell(dur: float = 3.0) -> list[float]:
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    hits = [0.0, 0.85, 1.7]
    for i in range(n):
        t = i / SAMPLE_RATE
        val = 0.0
        for h in hits:
            dt = t - h
            if dt >= 0:
                env = min(1.0, dt / 0.006) * math.exp(-dt * 3.2)
                val += env * (
                    0.6 * math.sin(2 * math.pi * 880 * dt)
                    + 0.3 * math.sin(2 * math.pi * 1760 * dt)
                    + 0.15 * math.sin(2 * math.pi * 2637 * dt)
                )
        out[i] = val * 0.35
    return apply_fade(out, 0.08)


def gen_energetic_pulse(dur: float = 3.2) -> list[float]:
    melody = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 1046.5, 783.99]
    step = 0.4
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        idx = int(t / step) % len(melody)
        dt = t % step
        f = melody[idx]
        env = min(1.0, dt / 0.015) * math.exp(-dt * 6.5)
        bass = 0.3 * math.sin(2 * math.pi * (f / 4) * t) * math.exp(-dt * 4.0)
        out[i] = (env * (0.7 * math.sin(2 * math.pi * f * dt) + 0.25 * math.sin(2 * math.pi * f * 2 * dt)) + bass) * 0.45
    return apply_fade(out, 0.05)


def gen_motivational_chime(dur: float = 3.5) -> list[float]:
    notes = [392.0, 493.88, 587.33, 783.99, 987.77, 1174.66]
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        val = 0.0
        for idx, f in enumerate(notes):
            dt = t - idx * 0.22
            if dt >= 0:
                env = min(1.0, dt / 0.01) * math.exp(-dt * 2.1)
                val += env * (0.75 * math.sin(2 * math.pi * f * dt) + 0.25 * math.sin(2 * math.pi * f * 2 * dt))
        out[i] = val * 0.24
    return apply_fade(out, 0.1)


def gen_forest_birds(dur: float = 4.0) -> list[float]:
    random.seed(42)
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    # Soft breeze base
    lp = 0.0
    for i in range(n):
        white = random.uniform(-1.0, 1.0)
        lp = lp * 0.96 + white * 0.04
        out[i] = lp * 0.18
    # Bird chirps
    chirps = [(0.3, 2100, 2900, 0.14), (0.52, 2300, 3100, 0.12), (1.4, 1850, 2650, 0.18), (2.2, 2400, 3300, 0.12), (2.42, 2500, 3400, 0.11), (3.1, 1950, 2800, 0.16)]
    for start, f0, f1, cdur in chirps:
        s0 = int(start * SAMPLE_RATE)
        sc = int(cdur * SAMPLE_RATE)
        phase = 0.0
        for j in range(sc):
            if s0 + j >= n:
                break
            p = j / sc
            f = f0 + (f1 - f0) * math.sin(p * math.pi)
            phase += 2 * math.pi * f / SAMPLE_RATE
            env = math.sin(p * math.pi) ** 1.6
            out[s0 + j] += env * math.sin(phase) * 0.28
    return apply_fade(out, 0.15)


def gen_white_noise(dur: float = 4.0) -> list[float]:
    random.seed(7)
    n = int(dur * SAMPLE_RATE)
    lp = 0.0
    out = []
    for _ in range(n):
        w = random.uniform(-1.0, 1.0)
        lp = lp * 0.35 + w * 0.65
        out.append(lp * 0.28)
    return apply_fade(out, 0.12)


def gen_pink_noise(dur: float = 4.0) -> list[float]:
    random.seed(11)
    n = int(dur * SAMPLE_RATE)
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    out = []
    for _ in range(n):
        white = random.uniform(-1.0, 1.0)
        b0 = 0.99886 * b0 + white * 0.0555179
        b1 = 0.99332 * b1 + white * 0.0750759
        b2 = 0.96900 * b2 + white * 0.1538520
        b3 = 0.86650 * b3 + white * 0.3104856
        b4 = 0.55000 * b4 + white * 0.5329522
        b5 = -0.7616 * b5 - white * 0.0168980
        pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
        b6 = white * 0.115926
        out.append(pink * 0.06)
    return apply_fade(out, 0.15)


def gen_brown_noise(dur: float = 4.0) -> list[float]:
    random.seed(23)
    n = int(dur * SAMPLE_RATE)
    last = 0.0
    out = []
    for _ in range(n):
        white = random.uniform(-1.0, 1.0)
        last = (last + 0.03 * white) / 1.03
        out.append(last * 1.4)
    return apply_fade(out, 0.15)


def gen_ocean_waves(dur: float = 5.0) -> list[float]:
    pink = gen_pink_noise(dur)
    n = len(pink)
    for i in range(n):
        t = i / SAMPLE_RATE
        swell = 0.35 + 0.65 * (0.5 - 0.5 * math.cos(2 * math.pi * t / dur)) ** 1.4
        pink[i] *= swell * 1.8
    return pink


def gen_soft_rain(dur: float = 4.0) -> list[float]:
    random.seed(99)
    n = int(dur * SAMPLE_RATE)
    lp = 0.0
    out = [0.0] * n
    for i in range(n):
        w = random.uniform(-1.0, 1.0)
        lp = lp * 0.72 + w * 0.28
        out[i] = lp * 0.32
    # Light soft droplet ticks
    for _ in range(38):
        pos = random.randint(0, n - 400)
        freq = random.uniform(1200, 3200)
        for j in range(300):
            dt = j / SAMPLE_RATE
            out[pos + j] += math.sin(2 * math.pi * freq * dt) * math.exp(-dt * 45) * 0.05
    return apply_fade(out, 0.15)


def gen_meditation_drone(dur: float = 5.0) -> list[float]:
    n = int(dur * SAMPLE_RATE)
    out = [0.0] * n
    for i in range(n):
        t = i / SAMPLE_RATE
        lfo = 0.7 + 0.3 * math.sin(2 * math.pi * t / dur)
        val = (
            0.5 * math.sin(2 * math.pi * 136.1 * t)
            + 0.35 * math.sin(2 * math.pi * 204.15 * t)
            + 0.2 * math.sin(2 * math.pi * 272.2 * t)
            + 0.12 * math.sin(2 * math.pi * 408.3 * t)
        )
        out[i] = val * lfo * 0.28
    return apply_fade(out, 0.35)


if __name__ == "__main__":
    write_wav("gentle_sunrise.wav", gen_gentle_sunrise())
    write_wav("morning_piano.wav", gen_morning_piano())
    write_wav("classic_bell.wav", gen_classic_bell())
    write_wav("energetic_pulse.wav", gen_energetic_pulse())
    write_wav("motivational_chime.wav", gen_motivational_chime())
    write_wav("forest_birds.wav", gen_forest_birds())
    write_wav("ocean_waves.wav", gen_ocean_waves())
    write_wav("soft_rain.wav", gen_soft_rain())
    write_wav("white_noise.wav", gen_white_noise())
    write_wav("pink_noise.wav", gen_pink_noise())
    write_wav("brown_noise.wav", gen_brown_noise())
    write_wav("meditation_drone.wav", gen_meditation_drone())
