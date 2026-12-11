"""Synthesize the wheel's sound effects into assets/sounds/.

Run from the project root:  python3 scripts/make-sounds.py
- tick.wav: a short wooden click, played as each slice boundary passes the pointer
- land.wav: a soft two-note bell, played when the wheel stops
Pure standard library, so the sounds are reproducible and carry no licensing questions.
"""

import math
import random
import struct
import wave
from pathlib import Path

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "sounds"


def write(name: str, samples: list[float]) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    peak = max(abs(s) for s in samples) or 1.0
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s / peak * 0.85 * 32767)) for s in samples))


def tick() -> list[float]:
    rnd = random.Random(7)
    n = int(RATE * 0.03)
    out = []
    for i in range(n):
        t = i / RATE
        env = math.exp(-t / 0.004)
        body = math.sin(2 * math.pi * 1900 * t) * 0.6 + math.sin(2 * math.pi * 3100 * t) * 0.25
        click = (rnd.random() * 2 - 1) * math.exp(-t / 0.0008)
        out.append((body + click * 0.5) * env)
    return out


def bell(freq: float, start: float, length: float, total: int) -> list[float]:
    out = [0.0] * total
    partials = [(1.0, 1.0), (2.0, 0.45), (2.76, 0.25), (5.4, 0.08)]
    s0 = int(start * RATE)
    for i in range(int(length * RATE)):
        if s0 + i >= total:
            break
        t = i / RATE
        attack = min(1.0, t / 0.004)
        v = 0.0
        for mult, amp in partials:
            v += amp * math.sin(2 * math.pi * freq * mult * t) * math.exp(-t * (1.6 + mult * 0.9))
        out[s0 + i] = v * attack
    return out


def land() -> list[float]:
    total = int(RATE * 1.3)
    a = bell(784.0, 0.0, 1.3, total)  # G5
    b = bell(1046.5, 0.11, 1.2, total)  # C6
    return [x + y * 0.9 for x, y in zip(a, b)]


if __name__ == "__main__":
    write("tick.wav", tick())
    write("land.wav", land())
    print("Wrote", OUT / "tick.wav", "and", OUT / "land.wav")
