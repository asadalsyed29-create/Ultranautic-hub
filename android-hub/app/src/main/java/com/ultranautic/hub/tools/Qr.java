package com.ultranautic.hub.tools;

import java.nio.charset.StandardCharsets;

// QR code maker (byte mode, versions 1-40, error levels L/M/Q/H, best of the 8 masks). Plain Java, no libraries.
public final class Qr {
    public final int size;
    public final boolean[][] dark;
    final boolean[][] fixed;
    final int version, ecl; // ecl: 0=L 1=M 2=Q 3=H

    static final int[][] ECC = {
        {-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30},
        {-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28},
        {-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30},
        {-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30}};
    static final int[][] BLOCKS = {
        {-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25},
        {-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49},
        {-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68},
        {-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81}};
    static final int[] FORMAT_ECL = {1, 0, 3, 2};

    static int rawModules(int v) {
        int r = (16 * v + 128) * v + 64;
        if (v >= 2) { int n = v / 7 + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
        return r;
    }
    static int dataCodewords(int v, int e) { return rawModules(v) / 8 - ECC[e][v] * BLOCKS[e][v]; }

    // text -> QR, or null if it is too long even for version 40 at this level
    public static Qr make(String text, int ecl) {
        byte[] data = text.getBytes(StandardCharsets.UTF_8);
        for (int v = 1; v <= 40; v++) {
            int countBits = v <= 9 ? 8 : 16;
            int bits = 4 + countBits + data.length * 8;
            if (data.length < (1 << countBits) && bits <= dataCodewords(v, ecl) * 8) return new Qr(v, ecl, data, countBits);
        }
        return null;
    }

    Qr(int v, int e, byte[] data, int countBits) {
        version = v; ecl = e; size = v * 4 + 17;
        dark = new boolean[size][size]; fixed = new boolean[size][size];
        // bits: mode 0100, count, bytes, terminator, pad
        int cap = dataCodewords(v, e);
        byte[] cw = new byte[cap];
        int[] pos = {0};
        put(cw, pos, 4, 4);
        put(cw, pos, data.length, countBits);
        for (byte b : data) put(cw, pos, b & 0xff, 8);
        put(cw, pos, 0, Math.min(4, cap * 8 - pos[0]));
        put(cw, pos, 0, (8 - pos[0] % 8) % 8);
        for (int p = 0xEC; pos[0] < cap * 8; p ^= 0xEC ^ 0x11) put(cw, pos, p, 8);
        drawFunctions();
        drawCodewords(interleave(cw));
        int best = 0; long bestPen = Long.MAX_VALUE;
        for (int m = 0; m < 8; m++) {
            applyMask(m); drawFormat(m);
            long p = penalty();
            if (p < bestPen) { bestPen = p; best = m; }
            applyMask(m);
        }
        applyMask(best); drawFormat(best);
    }

    static void put(byte[] a, int[] pos, int val, int n) {
        for (int i = n - 1; i >= 0; i--, pos[0]++) if (((val >>> i) & 1) != 0) a[pos[0] >>> 3] |= (byte) (0x80 >>> (pos[0] & 7));
    }

    void set(int x, int y, boolean d) { dark[y][x] = d; fixed[y][x] = true; }

    void drawFunctions() {
        for (int i = 0; i < size; i++) { set(6, i, i % 2 == 0); set(i, 6, i % 2 == 0); }
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
        int[] al = alignPos();
        int n = al.length;
        for (int i = 0; i < n; i++) for (int j = 0; j < n; j++) {
            if ((i == 0 && j == 0) || (i == 0 && j == n - 1) || (i == n - 1 && j == 0)) continue;
            for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) != 1);
        }
        drawFormat(0);
        if (version >= 7) {
            int r = version;
            for (int i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
            int bits = version << 12 | r;
            for (int i = 0; i < 18; i++) {
                boolean b = ((bits >>> i) & 1) != 0;
                int a = size - 11 + i % 3, c = i / 3;
                set(a, c, b); set(c, a, b);
            }
        }
    }

    void finder(int cx, int cy) {
        for (int dy = -4; dy <= 4; dy++) for (int dx = -4; dx <= 4; dx++) {
            int x = cx + dx, y = cy + dy;
            if (x < 0 || y < 0 || x >= size || y >= size) continue;
            int d = Math.max(Math.abs(dx), Math.abs(dy));
            set(x, y, d != 2 && d != 4);
        }
    }

    int[] alignPos() {
        if (version == 1) return new int[0];
        int n = version / 7 + 2;
        int step = (version == 32) ? 26 : (version * 4 + n * 2 + 1) / (n * 2 - 2) * 2;
        int[] r = new int[n];
        r[0] = 6;
        for (int i = n - 1, p = size - 7; i >= 1; i--, p -= step) r[i] = p;
        return r;
    }

    void drawFormat(int mask) {
        int data = FORMAT_ECL[ecl] << 3 | mask;
        int r = data;
        for (int i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
        int bits = (data << 10 | r) ^ 0x5412;
        for (int i = 0; i <= 5; i++) set(8, i, bit(bits, i));
        set(8, 7, bit(bits, 6)); set(8, 8, bit(bits, 7)); set(7, 8, bit(bits, 8));
        for (int i = 9; i < 15; i++) set(14 - i, 8, bit(bits, i));
        for (int i = 0; i < 8; i++) set(size - 1 - i, 8, bit(bits, i));
        for (int i = 8; i < 15; i++) set(8, size - 15 + i, bit(bits, i));
        set(8, size - 8, true);
    }
    static boolean bit(int x, int i) { return ((x >>> i) & 1) != 0; }

    byte[] interleave(byte[] data) {
        int nb = BLOCKS[ecl][version], ecLen = ECC[ecl][version], raw = rawModules(version) / 8;
        int shortCount = nb - raw % nb, shortLen = raw / nb;
        byte[] gen = rsDivisor(ecLen);
        byte[][] blocks = new byte[nb][];
        for (int i = 0, k = 0; i < nb; i++) {
            int dlen = shortLen - ecLen + (i < shortCount ? 0 : 1);
            byte[] d = java.util.Arrays.copyOfRange(data, k, k + dlen);
            k += dlen;
            byte[] ec = rsRemainder(d, gen);
            byte[] b = new byte[shortLen + 1];
            System.arraycopy(d, 0, b, 0, dlen);
            System.arraycopy(ec, 0, b, b.length - ecLen, ecLen);
            blocks[i] = b;
        }
        byte[] out = new byte[raw];
        int o = 0;
        for (int i = 0; i < blocks[0].length; i++) for (int j = 0; j < nb; j++) {
            if (i != shortLen - ecLen || j >= shortCount) out[o++] = blocks[j][i];
        }
        return out;
    }

    static byte[] rsDivisor(int deg) {
        byte[] r = new byte[deg];
        r[deg - 1] = 1;
        int root = 1;
        for (int i = 0; i < deg; i++) {
            for (int j = 0; j < deg; j++) {
                r[j] = (byte) mul(r[j] & 0xff, root);
                if (j + 1 < deg) r[j] ^= r[j + 1];
            }
            root = mul(root, 2);
        }
        return r;
    }
    static byte[] rsRemainder(byte[] data, byte[] div) {
        byte[] r = new byte[div.length];
        for (byte b : data) {
            int f = (b ^ r[0]) & 0xff;
            System.arraycopy(r, 1, r, 0, r.length - 1);
            r[r.length - 1] = 0;
            for (int i = 0; i < r.length; i++) r[i] ^= (byte) mul(div[i] & 0xff, f);
        }
        return r;
    }
    static int mul(int x, int y) {
        int z = 0;
        for (int i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
        return z;
    }

    void drawCodewords(byte[] data) {
        int i = 0;
        for (int right = size - 1; right >= 1; right -= 2) {
            if (right == 6) right = 5;
            for (int vert = 0; vert < size; vert++) for (int j = 0; j < 2; j++) {
                int x = right - j;
                boolean up = ((right + 1) & 2) == 0;
                int y = up ? size - 1 - vert : vert;
                if (!fixed[y][x] && i < data.length * 8) { dark[y][x] = bit(data[i >>> 3], 7 - (i & 7)); i++; }
            }
        }
    }

    void applyMask(int m) {
        for (int y = 0; y < size; y++) for (int x = 0; x < size; x++) {
            if (fixed[y][x]) continue;
            boolean inv;
            switch (m) {
                case 0: inv = (x + y) % 2 == 0; break;
                case 1: inv = y % 2 == 0; break;
                case 2: inv = x % 3 == 0; break;
                case 3: inv = (x + y) % 3 == 0; break;
                case 4: inv = (x / 3 + y / 2) % 2 == 0; break;
                case 5: inv = x * y % 2 + x * y % 3 == 0; break;
                case 6: inv = (x * y % 2 + x * y % 3) % 2 == 0; break;
                default: inv = ((x + y) % 2 + x * y % 3) % 2 == 0; break;
            }
            if (inv) dark[y][x] = !dark[y][x];
        }
    }

    long penalty() {
        long p = 0;
        for (int pass = 0; pass < 2; pass++) {
            for (int a = 0; a < size; a++) {
                boolean runColor = false; int run = 0;
                int[] hist = new int[7];
                for (int b = 0; b < size; b++) {
                    boolean c = pass == 0 ? dark[a][b] : dark[b][a];
                    if (c == runColor) { run++; if (run == 5) p += 3; else if (run > 5) p++; }
                    else {
                        addHist(run, hist);
                        if (!runColor) p += finderLike(hist) * 40;
                        runColor = c; run = 1;
                    }
                }
                p += finderEnd(runColor, run, hist) * 40;
            }
        }
        for (int y = 0; y < size - 1; y++) for (int x = 0; x < size - 1; x++) {
            boolean c = dark[y][x];
            if (c == dark[y][x + 1] && c == dark[y + 1][x] && c == dark[y + 1][x + 1]) p += 3;
        }
        int darkN = 0;
        for (boolean[] row : dark) for (boolean c : row) if (c) darkN++;
        int total = size * size;
        int k = (Math.abs(darkN * 20 - total * 10) + total - 1) / total - 1;
        p += k * 10L;
        return p;
    }
    void addHist(int run, int[] h) { if (h[0] == 0) run += size; System.arraycopy(h, 0, h, 1, 6); h[0] = run; }
    int finderLike(int[] h) {
        int n = h[1];
        boolean core = n > 0 && h[2] == n && h[3] == n * 3 && h[4] == n && h[5] == n;
        return (core && h[0] >= n * 4 && h[6] >= n ? 1 : 0) + (core && h[6] >= n * 4 && h[0] >= n ? 1 : 0);
    }
    int finderEnd(boolean color, int run, int[] h) {
        if (color) { addHist(run, h); run = 0; }
        run += size;
        addHist(run, h);
        return finderLike(h);
    }
}
