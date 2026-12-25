package com.ultranautic.hub.tools;

import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

// Animated GIF writer with its own colour picking (median cut) and optional dithering. Plain Java.
public final class Gif {
    final OutputStream out;
    final int w, h;
    int[] pal;          // 256 entries, 0xRRGGBB
    byte[] lut;         // 15-bit colour -> palette index
    boolean started = false;
    final int loops;

    // loops: 0 = forever, n = play n extra times, -1 = play once
    public Gif(OutputStream out, int w, int h, int loops) { this.out = out; this.w = w; this.h = h; this.loops = loops; }

    // Picks up to `colors` colours that best fit the sample pictures (ARGB pixels).
    public static int[] palette(List<int[]> samples, int colors) {
        int[] hist = new int[32768];
        for (int[] px : samples) for (int p : px) hist[((p >> 9) & 0x7c00) | ((p >> 6) & 0x3e0) | ((p >> 3) & 0x1f)]++;
        ArrayList<int[]> boxes = new ArrayList<>(); // {r0,r1,g0,g1,b0,b1} in 5-bit units, inclusive
        boxes.add(shrink(hist, new int[]{0, 31, 0, 31, 0, 31}));
        while (boxes.size() < colors) {
            int bi = -1; long best = 0;
            for (int i = 0; i < boxes.size(); i++) {
                int[] b = boxes.get(i);
                int span = Math.max(b[1] - b[0], Math.max(b[3] - b[2], b[5] - b[4]));
                if (span == 0) continue;
                long score = count(hist, b) * (long) span;
                if (score > best) { best = score; bi = i; }
            }
            if (bi < 0) break;
            int[] b = boxes.remove(bi);
            int ax = 0, sp = b[1] - b[0];
            if (b[3] - b[2] > sp) { ax = 1; sp = b[3] - b[2]; }
            if (b[5] - b[4] > sp) ax = 2;
            long total = count(hist, b), acc = 0;
            int lo = b[ax * 2], hi = b[ax * 2 + 1], cut = lo;
            for (int v = lo; v < hi; v++) {
                int[] s = b.clone(); s[ax * 2] = v; s[ax * 2 + 1] = v;
                acc += count(hist, s);
                cut = v;
                if (acc * 2 >= total) break;
            }
            int[] a1 = b.clone(), a2 = b.clone();
            a1[ax * 2 + 1] = cut; a2[ax * 2] = cut + 1;
            if (count(hist, a1) > 0) boxes.add(shrink(hist, a1));
            if (count(hist, a2) > 0) boxes.add(shrink(hist, a2));
        }
        int[] p = new int[boxes.size()];
        for (int i = 0; i < p.length; i++) {
            int[] b = boxes.get(i);
            long n = 0, rs = 0, gs = 0, bs = 0;
            for (int r = b[0]; r <= b[1]; r++) for (int g = b[2]; g <= b[3]; g++) for (int c = b[4]; c <= b[5]; c++) {
                int k = hist[r << 10 | g << 5 | c];
                n += k; rs += (long) k * (r * 8 + 4); gs += (long) k * (g * 8 + 4); bs += (long) k * (c * 8 + 4);
            }
            if (n == 0) n = 1;
            p[i] = (int) (rs / n) << 16 | (int) (gs / n) << 8 | (int) (bs / n);
        }
        return p;
    }
    static long count(int[] hist, int[] b) {
        long n = 0;
        for (int r = b[0]; r <= b[1]; r++) for (int g = b[2]; g <= b[3]; g++) for (int c = b[4]; c <= b[5]; c++) n += hist[r << 10 | g << 5 | c];
        return n;
    }
    static int[] shrink(int[] hist, int[] b) {
        int[] o = {31, 0, 31, 0, 31, 0};
        for (int r = b[0]; r <= b[1]; r++) for (int g = b[2]; g <= b[3]; g++) for (int c = b[4]; c <= b[5]; c++) {
            if (hist[r << 10 | g << 5 | c] == 0) continue;
            o[0] = Math.min(o[0], r); o[1] = Math.max(o[1], r);
            o[2] = Math.min(o[2], g); o[3] = Math.max(o[3], g);
            o[4] = Math.min(o[4], c); o[5] = Math.max(o[5], c);
        }
        if (o[0] > o[1]) return b;
        return o;
    }

    public void setPalette(int[] colors) {
        pal = new int[256];
        System.arraycopy(colors, 0, pal, 0, Math.min(256, colors.length));
        int n = Math.min(256, colors.length);
        lut = new byte[32768];
        for (int k = 0; k < 32768; k++) {
            int r = (k >> 10) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4;
            int best = 0, bd = Integer.MAX_VALUE;
            for (int i = 0; i < n; i++) {
                int dr = r - (pal[i] >> 16 & 255), dg = g - (pal[i] >> 8 & 255), db = b - (pal[i] & 255);
                int d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
                if (d < bd) { bd = d; best = i; }
            }
            lut[k] = (byte) best;
        }
    }

    // delayCs: hundredths of a second this frame stays on screen
    public void addFrame(int[] argb, int delayCs, boolean dither) throws IOException {
        if (!started) header();
        byte[] idx = new byte[w * h];
        if (dither) {
            int[] er = new int[(w + 2) * 2], eg = new int[(w + 2) * 2], eb = new int[(w + 2) * 2];
            for (int y = 0; y < h; y++) {
                int cur = (y & 1) * (w + 2), nxt = ((y + 1) & 1) * (w + 2);
                for (int x = 0; x < w + 2; x++) { er[nxt + x] = 0; eg[nxt + x] = 0; eb[nxt + x] = 0; }
                for (int x = 0; x < w; x++) {
                    int p = argb[y * w + x];
                    int r = clamp((p >> 16 & 255) + er[cur + x + 1] / 16), g = clamp((p >> 8 & 255) + eg[cur + x + 1] / 16), b = clamp((p & 255) + eb[cur + x + 1] / 16);
                    int i = lut[(r >> 3) << 10 | (g >> 3) << 5 | (b >> 3)] & 255;
                    idx[y * w + x] = (byte) i;
                    int q = pal[i], dr = r - (q >> 16 & 255), dg = g - (q >> 8 & 255), db = b - (q & 255);
                    er[cur + x + 2] += dr * 7; eg[cur + x + 2] += dg * 7; eb[cur + x + 2] += db * 7;
                    er[nxt + x] += dr * 3; eg[nxt + x] += dg * 3; eb[nxt + x] += db * 3;
                    er[nxt + x + 1] += dr * 5; eg[nxt + x + 1] += dg * 5; eb[nxt + x + 1] += db * 5;
                    er[nxt + x + 2] += dr; eg[nxt + x + 2] += dg; eb[nxt + x + 2] += db;
                }
            }
        } else {
            for (int i = 0; i < idx.length; i++) { int p = argb[i]; idx[i] = lut[((p >> 9) & 0x7c00) | ((p >> 6) & 0x3e0) | ((p >> 3) & 0x1f)]; }
        }
        // graphic control: delay, no transparency
        out.write(new byte[]{0x21, (byte) 0xF9, 4, 0, (byte) delayCs, (byte) (delayCs >> 8), 0, 0});
        out.write(0x2C); short16(0); short16(0); short16(w); short16(h); out.write(0);
        lzw(idx);
    }
    static int clamp(int v) { return v < 0 ? 0 : v > 255 ? 255 : v; }

    void header() throws IOException {
        started = true;
        out.write("GIF89a".getBytes("US-ASCII"));
        short16(w); short16(h);
        out.write(0xF7); out.write(0); out.write(0); // global table of 256
        for (int c : pal) { out.write(c >> 16 & 255); out.write(c >> 8 & 255); out.write(c & 255); }
        if (loops >= 0) {
            out.write(new byte[]{0x21, (byte) 0xFF, 11});
            out.write("NETSCAPE2.0".getBytes("US-ASCII"));
            out.write(new byte[]{3, 1, (byte) loops, (byte) (loops >> 8), 0});
        }
    }
    void short16(int v) throws IOException { out.write(v & 255); out.write(v >> 8 & 255); }

    public void finish() throws IOException { if (started) out.write(0x3B); out.flush(); }

    // LZW, 8-bit codes, variable width up to 12 bits
    byte[] block = new byte[255]; int blockLen = 0, bitBuf = 0, bitCount = 0;
    void lzw(byte[] idx) throws IOException {
        out.write(8);
        final int clear = 256, eoi = 257;
        int[] table = new int[1 << 20];          // key (prefix<<8|byte) -> code+1, open addressing on 2^20
        int[] keys = new int[1 << 20];
        int next = 258, width = 9;
        blockLen = 0; bitBuf = 0; bitCount = 0;
        code(clear, width);
        int prefix = idx[0] & 255;
        for (int i = 1; i < idx.length; i++) {
            int c = idx[i] & 255, key = prefix << 8 | c;
            int hsh = (key * 0x9E3779B1) >>> 12, found = -1;
            while (table[hsh] != 0) { if (keys[hsh] == key) { found = table[hsh] - 1; break; } hsh = (hsh + 1) & ((1 << 20) - 1); }
            if (found >= 0) { prefix = found; continue; }
            code(prefix, width);
            if (next < 4096) {
                table[hsh] = next + 1; keys[hsh] = key;
                if (next == (1 << width) && width < 12) width++;
                next++;
            } else {
                code(clear, width);
                java.util.Arrays.fill(table, 0);
                next = 258; width = 9;
            }
            prefix = c;
        }
        code(prefix, width);
        code(eoi, width);
        if (bitCount > 0) byteOut(bitBuf & 255);
        if (blockLen > 0) { out.write(blockLen); out.write(block, 0, blockLen); }
        out.write(0);
    }
    void code(int c, int width) throws IOException {
        bitBuf |= c << bitCount; bitCount += width;
        while (bitCount >= 8) { byteOut(bitBuf & 255); bitBuf >>>= 8; bitCount -= 8; }
    }
    void byteOut(int b) throws IOException {
        block[blockLen++] = (byte) b;
        if (blockLen == 255) { out.write(255); out.write(block, 0, 255); blockLen = 0; }
    }
}
