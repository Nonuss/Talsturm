# Schneidet die Tonaufnahmen (CC0, Quellen in public/audio/QUELLEN.md) für das Spiel zu: Schleifen ohne hörbare Naht und
# Einzeltöne, gleiche Lautheit, mono. Braucht numpy und ffmpeg. Aufruf: python3 -I tools/ton_schneiden.py <rohordner> public/audio
import os
import subprocess
import sys
import tempfile
import numpy as np

SRC, OUT, SR = sys.argv[1], sys.argv[2], 44100
# Name: (Datei, von, Länge, Überblendung, Filter)
LOOP = {
    'reifen_erde': ('down240952', 19.5, 7.0, 1.0, 'highpass=f=90'), 'reifen_kies': ('kies1285', 1.6, 7.0, 1.0, 'highpass=f=120'),
    'wind': ('down42860', 9.0, 8.0, 1.5, 'lowpass=f=2600'), 'freilauf': ('hub0140', 1.0, 5.0, 0.4, 'highpass=f=500'),
    'rutschen': ('brems524276', 11.85, 0.85, 0.3, 'highpass=f=150'),
}
# Name: (Datei, von, bis, Filter)
SHOT = {
    'landung1': ('koerper438301', 4.35, 5.2, 'lowpass=f=5000'), 'landung2': ('koerper438301', 7.9, 8.8, 'lowpass=f=5000'), 'landung3': ('koerper438301', 10.9, 11.8, 'lowpass=f=5000'),
    'aufprall1': ('fall345434', 0.0, 1.3, 'anull'), 'aufprall2': ('koerper675923', 2.95, 3.9, 'anull'), 'aufprall3': ('koerper675923', 9.9, 10.9, 'anull'),
    'kette1': ('kette80996', 1.0, 1.5, 'highpass=f=300'), 'kette2': ('kette80996', 5.0, 5.55, 'highpass=f=300'), 'kette3': ('kette80996', 10.0, 10.6, 'highpass=f=300'),
    'ja1': ('yeah340363', 0.0, 1.5, 'highpass=f=90'), 'ja2': ('ohyeah684666', 0.05, 1.75, 'highpass=f=90'), 'ja3': ('yayuh661145', 0.0, 0.75, 'highpass=f=90'),
    'ja4': ('yayuh661146', 0.0, 0.75, 'highpass=f=90'), 'juhu1': ('woo30996', 0.5, 3.4, 'highpass=f=90'), 'juhu2': ('woo557125', 0.05, 0.7, 'highpass=f=90'),
    'schrei1': ('schrei243376', 0.3, 2.1, 'highpass=f=90'), 'schrei2': ('schrei243377', 0.18, 3.4, 'highpass=f=90'),
    'au1': ('schmerz442288', 0.0, 1.6, 'highpass=f=90'), 'au2': ('schmerz442288', 4.4, 6.0, 'highpass=f=90'),
}


def read(name, flt):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(SRC, name + '.mp3'), '-af', flt, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True, stdin=subprocess.DEVNULL)
    return np.frombuffer(p.stdout, np.float32).astype(np.float64)


def write(name, a, rate):
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        a.astype(np.float32).tofile(f.name)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f.name, '-c:a', 'libmp3lame', '-b:a', rate, os.path.join(OUT, name + '.mp3')], check=True, stdin=subprocess.DEVNULL)


for n, (f, t0, L, x, flt) in LOOP.items():
    a = read(f, flt)
    i, n1, nx = int(t0 * SR), int(L * SR), int(x * SR)
    s = a[i:i + n1 + nx].copy()
    w = np.sqrt(np.linspace(0, 1, nx))
    s[:nx] = s[:nx] * w + s[n1:n1 + nx] * w[::-1]          # Ende in den Anfang überblenden
    s = s[:n1]
    s *= 10 ** (-20 / 20) / np.sqrt((s ** 2).mean())
    pad = int(0.12 * SR)                                   # Rand für die Verzögerung des MP3: Schleife läuft innen
    write(n, np.tanh(np.concatenate([s[-pad:], s, s[:pad]])), '80k')
    print(n, L)
for n, (f, a0, a1, flt) in SHOT.items():
    s = read(f, flt)[int(a0 * SR):int(a1 * SR)].copy()
    s = s[max(0, int(np.argmax(np.abs(s) > (0.35 if n.startswith('landung') else 0.12) * np.abs(s).max())) - int(0.012 * SR)):]   # am Anschlag beginnen
    k = int(0.004 * SR)
    e = int(min(0.25 * SR, len(s) * 0.3))
    s[:k] *= np.linspace(0, 1, k)
    s[-e:] *= np.linspace(1, 0, e) ** 1.5
    s *= 0.85 / np.abs(s).max()
    write(n, s, '80k')
    on = np.argmax(np.abs(s) > 0.25) / SR
    print(n, '%.2f s, erster Ausschlag %.2f s' % (len(s) / SR, on))
