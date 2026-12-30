"""the value noise of pixelize.py without its compiled parts"""
import numpy as np


def hsh(a, b, s):
    x = (a.astype(np.int64) * 73856093) ^ (b.astype(np.int64) * 19349663) ^ (int(s) * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 0xffffff) / float(0x1000000)


def vnoise(x, y, seed):
    x, y = np.asarray(x, float), np.asarray(y, float)
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    h = lambda a, b: hsh(a, b, seed)
    return (h(yi, xi) * (1 - fx) + h(yi, xi + 1) * fx) * (1 - fy) + (h(yi + 1, xi) * (1 - fx) + h(yi + 1, xi + 1) * fx) * fy
