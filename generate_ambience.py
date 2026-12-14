"""Create small, original ambient loops for the game's scene beds."""

from __future__ import annotations

import math
import random
import struct
import wave
from pathlib import Path


ROOT = Path(__file__).resolve().parent
OUT = ROOT / "audio" / "ambience"
RATE = 22050
SECONDS = 9
COUNT = RATE * SECONDS


def soft_noise(seed: int, color: float = 0.035) -> list[float]:
    rng = random.Random(seed)
    values: list[float] = []
    filtered = 0.0
    for _ in range(COUNT):
        filtered = filtered * (1.0 - color) + rng.uniform(-1, 1) * color
        values.append(filtered)
    return values


def chirps() -> list[float]:
    result = [0.0] * COUNT
    for start, base, length in [(0.8, 2550, .25), (2.3, 3050, .19), (4.8, 2700, .26), (7.0, 3200, .18)]:
        offset, size = int(start * RATE), int(length * RATE)
        for j in range(size):
            t = j / RATE
            env = math.sin(math.pi * j / max(1, size - 1)) ** 2
            freq = base - 650 * t / length
            result[offset + j] += .09 * env * math.sin(2 * math.pi * freq * t)
    return result


def clicks(seed: int, count: int, amplitude: float, frequency: float, duration: float) -> list[float]:
    result = [0.0] * COUNT
    rng = random.Random(seed)
    size = int(duration * RATE)
    for _ in range(count):
        offset = rng.randrange(0, COUNT - size)
        f = frequency * rng.uniform(.72, 1.3)
        for j in range(size):
            t = j / RATE
            env = math.exp(-j / (RATE * duration / 5))
            result[offset + j] += amplitude * env * math.sin(2 * math.pi * f * t)
    return result


def chime_music() -> list[float]:
    result = [0.0] * COUNT
    # A short original pentatonic chime pattern, intentionally kept soft under dialogue.
    notes = [523, 659, 784, 659, 587, 784, 880, 784, 659, 587, 523, 659]
    step = .72
    length = int(.62 * RATE)
    for index, frequency in enumerate(notes):
        offset = int((.22 + index * step) * RATE)
        if offset + length >= COUNT:
            break
        for j in range(length):
            t = j / RATE
            env = math.exp(-t * 4.0) * min(1.0, j / 180)
            tone = math.sin(2 * math.pi * frequency * t)
            overtone = .28 * math.sin(2 * math.pi * frequency * 2.01 * t)
            result[offset + j] += .075 * env * (tone + overtone)
    return result


def render(name: str, seed: int, level: float, components: list[list[float]]) -> None:
    rng = random.Random(seed)
    bed = soft_noise(seed + 100, .026)
    samples = [bed[i] * level for i in range(COUNT)]
    for part in components:
        for i, value in enumerate(part):
            samples[i] += value
    # Fade the loop edges to avoid clicks at the wrap point.
    fade = int(.08 * RATE)
    for i in range(fade):
        gain = i / fade
        samples[i] *= gain
        samples[-i - 1] *= gain
    peak = max(0.001, max(abs(x) for x in samples))
    gain = min(1.0, .24 / peak)
    OUT.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT / name), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(x * gain * 32767)))) for x in samples))


def notification() -> None:
    size = int(.42 * RATE)
    samples = []
    for i in range(size):
        t = i / RATE
        env = math.exp(-t * 8.5)
        f1 = 1046 if t < .16 else 1318
        samples.append(.18 * env * (math.sin(2 * math.pi * f1 * t) + .22 * math.sin(2 * math.pi * f1 * 2 * t)))
    OUT.parent.joinpath("sfx").mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT.parent / "sfx" / "notification.wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(x * 32767)))) for x in samples))


def main() -> None:
    render("morning-bedroom.wav", 11, .12, [chirps()])
    render("family-home.wav", 22, .09, [clicks(23, 11, .025, 720, .025)])
    render("tet-street.wav", 33, .16, [clicks(34, 8, .018, 480, .08)])
    render("school-yard.wav", 44, .14, [soft_noise(45, .10)])
    render("internet-cafe.wav", 55, .11, [clicks(56, 46, .035, 1700, .012)])
    render("shop.wav", 66, .10, [clicks(67, 6, .035, 1900, .05)])
    render("cafe.wav", 77, .08, [soft_noise(78, .07), clicks(79, 5, .025, 1500, .04)])
    render("tet-ending-chimes.wav", 88, .015, [chime_music()])
    notification()
    print(f"Created 8 original ambient WAV loops and one notification effect under {OUT.parent}")


if __name__ == "__main__":
    main()
