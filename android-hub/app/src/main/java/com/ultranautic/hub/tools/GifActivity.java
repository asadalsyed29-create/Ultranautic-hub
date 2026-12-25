package com.ultranautic.hub.tools;

import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;

import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;

// Video to GIF: part of a video -> an animated GIF, with size, speed, smoothness, colours and looping to pick.
public class GifActivity extends ToolActivity {
    Range range;
    static final int[] WIDTHS = {240, 320, 480, 640};
    static final int[] FPS = {5, 10, 15, 20, 25};
    static final double[] SPEED = {0.5, 1, 1.5, 2};
    static final int[] COLORS = {32, 64, 128, 256};

    String title() { return "Video to GIF"; }
    String goName() { return "Make GIF"; }

    void build() {
        UI.add(col, pickRow("Pick a video", "video/*", false), 8);
        android.widget.LinearLayout b = UI.box(this);
        range = new Range(this);
        b.addView(range);
        b.addView(UI.choice(this, "Width", "gif.w", new String[]{"240 px", "320 px", "480 px", "640 px"}, 2, null));
        b.addView(UI.choice(this, "Smoothness (frames per second)", "gif.fps", new String[]{"5", "10", "15", "20", "25"}, 2, null));
        b.addView(UI.choice(this, "Speed", "gif.speed", new String[]{"0.5x", "1x", "1.5x", "2x"}, 1, null));
        b.addView(UI.choice(this, "Colours", "gif.col", new String[]{"32", "64", "128", "256"}, 3, null));
        b.addView(UI.choice(this, "Dithering (smoother shading, bigger file)", "gif.dither", new String[]{"Off", "On"}, 1, null));
        b.addView(UI.choice(this, "Play", "gif.loop", new String[]{"Forever", "Once", "3 times"}, 0, null));
        UI.add(col, b, 12);
    }

    void onPicked() { range.setDuration(VideoInfo.duration(this, picked.get(0)), 5000); }

    void start() {
        if (!need()) return;
        final android.content.SharedPreferences p = UI.prefs(this);
        final int width = WIDTHS[p.getInt("gif.w", 2)], fps = FPS[p.getInt("gif.fps", 2)], colors = COLORS[p.getInt("gif.col", 3)];
        final double speed = SPEED[p.getInt("gif.speed", 1)];
        final boolean dither = p.getInt("gif.dither", 1) == 1;
        final int loopSel = p.getInt("gif.loop", 0), loops = loopSel == 0 ? 0 : loopSel == 1 ? -1 : 2;
        final long a = range.fromMs(), b = Math.max(range.toMs(), range.fromMs() + 100);
        final Uri src = picked.get(0);
        work("Reading the video...", () -> {
            MediaMetadataRetriever r = new MediaMetadataRetriever();
            r.setDataSource(this, src);
            File f = new File(getCacheDir(), "out.gif");
            try {
                double step = 1000.0 / fps * speed;
                int frames = (int) Math.max(1, Math.floor((b - a) / step));
                int delayCs = Math.max(2, (int) Math.round(100.0 / fps));
                Bitmap first = VideoInfo.frame(r, a, width);
                if (first == null) throw new Exception("this video can't be read");
                int w = first.getWidth() & ~1, h = first.getHeight() & ~1;
                // colours: from up to 8 frames spread over the part
                ArrayList<int[]> samples = new ArrayList<>();
                int ns = Math.min(8, frames);
                for (int i = 0; i < ns; i++) {
                    check();
                    Bitmap s = i == 0 ? first : VideoInfo.frame(r, a + (long) ((b - a) * i / (double) ns), width);
                    if (s != null) samples.add(pixels(s, w, h));
                }
                say("Making the GIF...");
                Gif g;
                try (BufferedOutputStream o = new BufferedOutputStream(new FileOutputStream(f), 1 << 16)) {
                    g = new Gif(o, w, h, loops);
                    g.setPalette(Gif.palette(samples, colors));
                    samples.clear();
                    for (int i = 0; i < frames; i++) {
                        check();
                        Bitmap fr = i == 0 ? first : VideoInfo.frame(r, a + (long) (i * step), width);
                        if (fr == null) continue;
                        g.addFrame(pixels(fr, w, h), delayCs, dither);
                        progress((i + 1f) / frames);
                    }
                    g.finish();
                }
                long kb = f.length() / 1024;
                Uri u = UI.saveFile(this, f, "Pictures/UltraNautic", "GIF_" + UI.stamp() + ".gif", "image/gif");
                done("Saved to Pictures/UltraNautic (" + w + "x" + h + ", " + frames + " frames, " + Gallery.size(kb * 1024) + ")", u, "image/gif");
            } finally { r.release(); }
        });
    }

    static int[] pixels(Bitmap b, int w, int h) {
        if (b.getWidth() != w || b.getHeight() != h) b = Bitmap.createScaledBitmap(b, w, h, true);
        int[] px = new int[w * h];
        b.getPixels(px, 0, w, 0, 0, w, h);
        return px;
    }
}
