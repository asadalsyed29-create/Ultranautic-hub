package com.ultranautic.hub.tools;

import android.content.Context;
import android.widget.LinearLayout;
import android.widget.SeekBar;
import android.widget.TextView;

// "From" and "To" sliders for part of a video
public class Range extends LinearLayout {
    long dur = 0;
    final SeekBar a, b;
    final TextView ta, tb;

    public Range(Context c) {
        super(c);
        setOrientation(VERTICAL);
        setPadding(0, UI.dp(c, 10), 0, 0);
        ta = UI.text(c, "From 0:00", 14, UI.DIM, false);
        a = new SeekBar(c); a.setMax(1000);
        tb = UI.text(c, "To 0:00", 14, UI.DIM, false);
        b = new SeekBar(c); b.setMax(1000); b.setProgress(1000);
        addView(ta); addView(a); addView(tb); addView(b);
        SeekBar.OnSeekBarChangeListener l = new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar s, int p, boolean user) {
                if (s == a && p > b.getProgress()) b.setProgress(p);
                if (s == b && p < a.getProgress()) a.setProgress(p);
                label();
            }
            public void onStartTrackingTouch(SeekBar s) { }
            public void onStopTrackingTouch(SeekBar s) { }
        };
        a.setOnSeekBarChangeListener(l); b.setOnSeekBarChangeListener(l);
    }

    void setDuration(long ms) { dur = ms; a.setProgress(0); b.setProgress(1000); label(); }
    // for GIFs: start with a short part
    void setDuration(long ms, long maxPartMs) { setDuration(ms); if (ms > maxPartMs) b.setProgress((int) (maxPartMs * 1000 / ms)); label(); }
    long fromMs() { return dur * a.getProgress() / 1000; }
    long toMs() { return dur * b.getProgress() / 1000; }
    void label() { ta.setText("From " + t(fromMs())); tb.setText("To " + t(toMs()) + "   (" + t(toMs() - fromMs()) + " long)"); }
    static String t(long ms) { long s = ms / 1000, d = ms / 100 % 10; return s / 60 + ":" + String.format(java.util.Locale.US, "%02d.%d", s % 60, d); }
}
