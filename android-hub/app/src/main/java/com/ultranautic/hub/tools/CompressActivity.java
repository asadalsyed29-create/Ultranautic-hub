package com.ultranautic.hub.tools;

import android.net.Uri;

import java.io.File;

// Compress video: smaller size, lower sharpness or fewer frames, so the file takes less space.
public class CompressActivity extends ToolActivity {
    static final int[] SIZES = {0, 1080, 720, 480};
    static final int[] FPS = {0, 30, 24};
    static final double[] AMOUNT = {0.12, 0.07, 0.035};

    String title() { return "Compress video"; }
    String goName() { return "Compress"; }

    void build() {
        UI.add(col, pickRow("Pick a video", "video/*", false), 8);
        android.widget.LinearLayout b = UI.box(this);
        b.addView(UI.choice(this, "Size", "cmp.size", new String[]{"Same", "1080p", "720p", "480p"}, 2, null));
        b.addView(UI.choice(this, "Sharpness", "cmp.q", new String[]{"High", "Normal", "Smallest file"}, 1, null));
        b.addView(UI.choice(this, "Frames per second", "cmp.fps", new String[]{"Same", "30", "24"}, 0, null));
        b.addView(UI.choice(this, "Sound", "cmp.snd", new String[]{"Keep", "Remove"}, 0, null));
        UI.add(col, b, 12);
    }

    void start() {
        if (!need()) return;
        final android.content.SharedPreferences p = UI.prefs(this);
        final int size = SIZES[p.getInt("cmp.size", 2)], fps = FPS[p.getInt("cmp.fps", 0)];
        final double q = AMOUNT[p.getInt("cmp.q", 1)];
        final boolean sound = p.getInt("cmp.snd", 0) == 0;
        final Uri src = picked.get(0);
        final String base = baseName(src);
        work("Compressing...", () -> {
            long before = -1;
            try (android.database.Cursor c = getContentResolver().query(src, new String[]{android.provider.OpenableColumns.SIZE}, null, null, null)) {
                if (c != null && c.moveToFirst() && !c.isNull(0)) before = c.getLong(0);
            } catch (Exception e) { }
            File f = new File(getCacheDir(), "out.mp4");
            f.delete();
            Transcode.run(this, src, f, size, fps, q, sound, x -> { check(); progress(x); });
            long after = f.length();
            Uri u = UI.saveFile(this, f, "Movies/UltraNautic", base + "_small.mp4", "video/mp4");
            done("Saved to Movies/UltraNautic. " + (before > 0 ? "Was " + Gallery.size(before) + ", now " + Gallery.size(after) + "." : "Now " + Gallery.size(after) + "."), u, "video/mp4");
        });
    }
}
