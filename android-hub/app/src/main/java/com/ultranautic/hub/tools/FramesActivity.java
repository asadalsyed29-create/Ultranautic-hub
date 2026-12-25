package com.ultranautic.hub.tools;

import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;

// Video to pictures: saves a frame every so often (or just one) into Pictures/UltraNautic/Frames_...
public class FramesActivity extends ToolActivity {
    Range range;
    static final long[] EVERY = {0, 500, 1000, 2000, 5000, 10000};

    String title() { return "Video to pictures"; }
    String goName() { return "Save pictures"; }

    void build() {
        UI.add(col, pickRow("Pick a video", "video/*", false), 8);
        android.widget.LinearLayout b = UI.box(this);
        range = new Range(this);
        b.addView(range);
        b.addView(UI.choice(this, "Save a picture", "fr.every", new String[]{"Only at From", "Every 0.5 s", "Every 1 s", "Every 2 s", "Every 5 s", "Every 10 s"}, 2, null));
        b.addView(UI.choice(this, "Size", "fr.size", new String[]{"Full", "Half", "Quarter"}, 0, null));
        b.addView(UI.choice(this, "Type", "fr.fmt", new String[]{"JPG", "PNG", "WEBP"}, 0, null));
        UI.add(col, b, 12);
    }

    void onPicked() { range.setDuration(VideoInfo.duration(this, picked.get(0))); }

    void start() {
        if (!need()) return;
        final android.content.SharedPreferences p = UI.prefs(this);
        final long every = EVERY[p.getInt("fr.every", 2)];
        final int size = p.getInt("fr.size", 0), fmt = p.getInt("fr.fmt", 0);
        final long a = range.fromMs(), b = range.toMs();
        final Uri src = picked.get(0);
        work("Saving pictures...", () -> {
            MediaMetadataRetriever r = new MediaMetadataRetriever();
            r.setDataSource(this, src);
            String folder = "Pictures/UltraNautic/Frames_" + UI.stamp();
            Bitmap.CompressFormat cf = fmt == 0 ? Bitmap.CompressFormat.JPEG : fmt == 1 ? Bitmap.CompressFormat.PNG : UI.webp();
            String ext = fmt == 0 ? ".jpg" : fmt == 1 ? ".png" : ".webp", mime = fmt == 0 ? "image/jpeg" : fmt == 1 ? "image/png" : "image/webp";
            int n = 0; Uri last = null;
            try {
                for (long t = a; t <= b; t += Math.max(every, 1)) {
                    check();
                    Bitmap bm = VideoInfo.frame(r, t, 0);
                    if (bm != null) {
                        if (size > 0) { int k = size == 1 ? 2 : 4; bm = Bitmap.createScaledBitmap(bm, Math.max(1, bm.getWidth() / k), Math.max(1, bm.getHeight() / k), true); }
                        n++;
                        last = UI.saveBitmap(this, bm, folder, String.format(java.util.Locale.US, "frame_%04d_%s", n, Range.t(t).replace(':', '-').replace('.', '-')) + ext, cf, 92);
                    }
                    if (every == 0) break;
                    progress((t - a + 1f) / Math.max(1, b - a));
                }
            } finally { r.release(); }
            done(n == 0 ? "No pictures could be read from this video." : "Saved " + n + (n == 1 ? " picture" : " pictures") + " to " + folder, last, mime);
        });
    }
}
