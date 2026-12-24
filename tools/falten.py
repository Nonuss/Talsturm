# Faltenkarte für die Trikots im Laden (v43): trennt im Kleidungsbild des Fahrers Falten und Farbe.
# Ergebnis public/models/menschen/falten.webp (2048 x 1024): links Falten (128 = unverändert), rechts Maske (weiß Trikot,
# grau Hose, schwarz Rest). Aufruf mit Blenders Python (numpy): python3 -I tools/falten.py <temporärer Ordner>
import subprocess, sys
import numpy as np

SRC, OUT, TMP, N = 'public/models/menschen/fahrer.webp', 'public/models/menschen/falten.webp', sys.argv[1], 1024
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-vf', f'crop=1536:1536:0:0,scale={N}:{N}:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', f'{TMP}/f.raw'], check=True, stdin=subprocess.DEVNULL)
A = np.fromfile(f'{TMP}/f.raw', np.uint8).reshape(N, N, 3).astype(float)
r, g, b = A[..., 0], A[..., 1], A[..., 2]
lum = A @ [0.3, 0.59, 0.11]


def blur(x, s):
    n = int(s * 3) | 1
    k = np.exp(-0.5 * ((np.arange(-n, n + 1)) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        x = np.apply_along_axis(lambda v: np.convolve(np.pad(v, n, 'edge'), k, 'valid'), ax, x)
    return x


hell = lum > 14
fern = hell & (r > 0.7 * g) & (b < 0.62 * g) & (g > 90)
gruen = hell & ~fern & (g > r * 1.25) & (g > b * 1.08)
trikot = blur((fern | gruen).astype(float), 2.5) > 0.5
Y, X = np.mgrid[0:N, 0:N] / N * 1000 / 0.75 * 0.75   # Lage wie im Bild mit 750 Punkten Breite
Y, X = Y * 0.75, X * 0.75
hose = ~trikot & (lum > 10) & (Y < 335) & ((X < 226) | (X > 524))
main = trikot & ~fern & (blur(lum, 2) > 62)
dunkel = trikot & ~fern & ~main
S = np.ones((N, N))
for m in (fern & trikot, main, dunkel, hose):
    w = blur(m.astype(float), 26) + 1e-4
    S[m] = (lum / (blur(lum * m, 26) / w + 1))[m]
# Kanten der alten Farbflächen aus der Umgebung füllen, sonst bleiben sie als Linie stehen
kante = np.zeros((N, N))
for m in (fern & trikot, main, dunkel):
    q = blur(m.astype(float), 2.2); kante = np.maximum(kante, (q > 0.04) & (q < 0.96))
ok = 1 - kante
S = np.where(kante > 0, blur(S * ok, 5) / (blur(ok, 5) + 1e-3), S)
S = np.clip(S, 0.35, 1.7)
M = np.where(blur(trikot.astype(float), 1.5) > 0.35, 255, np.where(hose, 128, 0))
np.concatenate([np.clip(S * 128, 0, 255), M], 1).astype(np.uint8).tofile(f'{TMP}/o.raw')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', f'{2 * N}x{N}', '-i', f'{TMP}/o.raw', f'{TMP}/o.png'], check=True, stdin=subprocess.DEVNULL)
subprocess.run(['cwebp', '-quiet', '-q', '86', f'{TMP}/o.png', '-o', OUT], check=True)
