package com.ultranautic.hub.tools;

import android.net.Uri;

import java.io.File;

// Video to sound: the whole sound or part of it, as M4A (small) or WAV (no quality loss).
public class SoundActivity extends ToolActivity {
    Range range;

    String title() { return "Video to sound"; }
    String goName() { return "Save sound"; }

    void build() {
        UI.add(col, pickRow("Pick a video", "video/*", false), 8);
        android.widget.LinearLayout b = UI.box(this);
        range = new Range(this);
        b.addView(range);
        b.addView(UI.choice(this, "Type", "snd.fmt", new String[]{"M4A", "WAV"}, 0, null));
        b.addView(UI.text(this, "M4A keeps the sound exactly as it is in the video when it can. WAV is a bigger file that any app can open. (Android has no MP3 maker built in.)", 13, UI.DIM, false));
        UI.add(col, b, 12);
    }

    void onPicked() { range.setDuration(VideoInfo.duration(this, picked.get(0))); }

    void start() {
        if (!need()) return;
        final int fmt = UI.prefs(this).getInt("snd.fmt", 0);
        final long a = range.fromMs() * 1000, b = range.toMs() * 1000;
        final Uri src = picked.get(0);
        final String base = baseName(src);
        work("Taking out the sound...", () -> {
            File f = new File(getCacheDir(), fmt == 0 ? "out.m4a" : "out.wav");
            f.delete();
            AudioX.Prog p = x -> { check(); progress(x); };
            if (fmt == 0) {
                if (!AudioX.copyAac(this, src, a, b, f, p)) {
                    AudioX.Aac enc = new AudioX.Aac(f, 192);
                    AudioX.decode(this, src, a, b, enc, p);
                    enc.close();
                }
                Uri u = UI.saveFile(this, f, "Music/UltraNautic", base + "_sound.m4a", "audio/mp4");
                done("Saved to Music/UltraNautic", u, "audio/mp4");
            } else {
                AudioX.Wav w = new AudioX.Wav(f);
                try { AudioX.decode(this, src, a, b, w, p); } finally { w.close(); }
                Uri u = UI.saveFile(this, f, "Music/UltraNautic", base + "_sound.wav", "audio/wav");
                done("Saved to Music/UltraNautic", u, "audio/wav");
            }
        });
    }
}
