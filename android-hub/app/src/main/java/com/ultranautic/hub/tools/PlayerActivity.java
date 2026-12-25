package com.ultranautic.hub.tools;

import android.app.Activity;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import android.widget.VideoView;

import java.io.File;
import java.util.Locale;

// Plays one recording and trims it: drag the two handles to pick a part, then keep it or cut it out.
public class PlayerActivity extends Activity {
    VideoView video;
    TrimBar bar;
    TextView times;
    Button play, keepBtn, cutBtn;
    Uri uri;
    String name;
    boolean audio, busy = false;
    long durMs = 0;
    final Handler main = new Handler(Looper.getMainLooper());
    final Runnable tick = new Runnable() {
        public void run() {
            if (video != null && durMs > 0) {
                int p = video.getCurrentPosition();
                bar.pos = p / (float) durMs;
                if (video.isPlaying() && bar.pos >= bar.b) { video.pause(); play.setText("Play"); }
                bar.invalidate();
            }
            main.postDelayed(this, 50);
        }
    };

    int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        uri = getIntent().getData();
        name = getIntent().getStringExtra("name");
        audio = getIntent().getBooleanExtra("audio", false);
        getWindow().setStatusBarColor(MainActivity.BG);
        getWindow().setNavigationBarColor(MainActivity.BG);

        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(MainActivity.BG);

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(8), dp(6), dp(16), dp(6));
        Button back = plain("Back");
        back.setOnClickListener(v -> finish());
        top.addView(back);
        TextView t = new TextView(this);
        t.setText(name); t.setTextColor(MainActivity.TX); t.setTextSize(16); t.setTypeface(Typeface.DEFAULT_BOLD); t.setSingleLine(true);
        top.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        page.addView(top);

        FrameLayout stage = new FrameLayout(this);
        stage.setBackgroundColor(0xff000000);
        video = new VideoView(this);
        stage.addView(video, new FrameLayout.LayoutParams(-2, -2, Gravity.CENTER));
        if (audio) {
            TextView a = new TextView(this);
            a.setText("Audio"); a.setTextColor(MainActivity.DIM); a.setTextSize(18); a.setGravity(Gravity.CENTER);
            stage.addView(a, new FrameLayout.LayoutParams(-1, -1));
        }
        stage.setOnClickListener(v -> toggle());
        page.addView(stage, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout controls = new LinearLayout(this);
        controls.setOrientation(LinearLayout.VERTICAL);
        controls.setPadding(dp(16), dp(8), dp(16), dp(10));
        bar = new TrimBar(this);
        controls.addView(bar, new LinearLayout.LayoutParams(-1, dp(56)));
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        play = plain("Play");
        play.setOnClickListener(v -> toggle());
        row.addView(play);
        times = new TextView(this);
        times.setTextColor(MainActivity.DIM); times.setTextSize(14);
        times.setPadding(dp(8), 0, dp(8), 0);
        row.addView(times, new LinearLayout.LayoutParams(0, -2, 1));
        keepBtn = plain("Keep this part");
        cutBtn = plain("Cut this part out");
        keepBtn.setOnClickListener(v -> trim(true));
        cutBtn.setOnClickListener(v -> trim(false));
        row.addView(keepBtn);
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-2, -2); cp.leftMargin = dp(8);
        row.addView(cutBtn, cp);
        controls.addView(row);
        page.addView(controls);
        setContentView(page);

        try {
            MediaMetadataRetriever r = new MediaMetadataRetriever();
            r.setDataSource(this, uri);
            String d = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
            durMs = d == null ? 0 : Long.parseLong(d);
            r.release();
        } catch (Exception e) { }
        video.setVideoURI(uri);
        video.setOnPreparedListener(mp -> { if (durMs <= 0) durMs = mp.getDuration(); video.seekTo(1); paintTimes(); });
        video.setOnCompletionListener(mp -> play.setText("Play"));
        paintTimes();
        main.post(tick);
    }

    Button plain(String s) {
        Button b = new Button(this);
        b.setText(s); b.setAllCaps(false); b.setTextSize(15); b.setTextColor(MainActivity.TX); b.setStateListAnimator(null);
        b.setBackground(MainActivity.border(0, MainActivity.LINE));
        b.setPadding(dp(14), 0, dp(14), 0);
        b.setMinHeight(dp(44)); b.setMinimumHeight(dp(44));
        return b;
    }

    void toggle() {
        if (video.isPlaying()) { video.pause(); play.setText("Play"); return; }
        int p = video.getCurrentPosition();
        if (p < bar.a * durMs || p >= bar.b * durMs - 100) video.seekTo((int) (bar.a * durMs));
        video.start(); play.setText("Pause");
    }

    static String t(long ms) { return String.format(Locale.US, "%d:%02d.%d", ms / 60000, ms / 1000 % 60, ms / 100 % 10); }

    void paintTimes() {
        long a = (long) (bar.a * durMs), b = (long) (bar.b * durMs);
        times.setText(t(a) + " to " + t(b) + "  (" + t(b - a) + ")");
    }

    void trim(boolean keep) {
        if (busy || durMs <= 0) return;
        long a = (long) (bar.a * durMs) * 1000, b = (long) (bar.b * durMs) * 1000;
        if (keep && b - a < 300_000) { Toast.makeText(this, "Pick a longer part", Toast.LENGTH_SHORT).show(); return; }
        if (!keep && bar.a <= 0.001f && bar.b >= 0.999f) { Toast.makeText(this, "That would cut out everything", Toast.LENGTH_SHORT).show(); return; }
        busy = true;
        video.pause(); play.setText("Play");
        keepBtn.setEnabled(false); cutBtn.setEnabled(false);
        times.setText("Saving…");
        new Thread(() -> {
            String msg;
            try { File f = Trim.cut(this, uri, a, b, keep); msg = "Saved a trimmed copy to " + Trim.save(this, f, name, audio); }
            catch (Exception e) { msg = "Could not trim this recording"; }
            final String m = msg;
            main.post(() -> {
                busy = false; keepBtn.setEnabled(true); cutBtn.setEnabled(true); paintTimes();
                Toast.makeText(this, m, Toast.LENGTH_LONG).show();
                if (m.startsWith("Saved")) finish();
            });
        }).start();
    }

    @Override protected void onPause() { super.onPause(); if (video.isPlaying()) { video.pause(); play.setText("Play"); } }
    @Override protected void onDestroy() { main.removeCallbacks(tick); super.onDestroy(); }

    // the trim bar: the whole recording, a bright part between the two handles, and the play line
    class TrimBar extends View {
        float a = 0, b = 1, pos = 0;
        int drag = 0; // 1 start handle, 2 end handle, 3 play line
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        TrimBar(Context c) { super(c); }
        float pad() { return dp(14); }
        float x(float f) { return pad() + f * (getWidth() - 2 * pad()); }
        float f(float x) { return Math.max(0, Math.min(1, (x - pad()) / (getWidth() - 2 * pad()))); }
        @Override protected void onDraw(Canvas c) {
            float h = getHeight(), top = dp(10), bot = h - dp(10);
            p.setStyle(Paint.Style.FILL);
            p.setColor(0xff061428); c.drawRect(x(0), top, x(1), bot, p);
            p.setColor(0x553fd6c0); c.drawRect(x(a), top, x(b), bot, p);
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(dp(1)); p.setColor(MainActivity.LINE); c.drawRect(x(0), top, x(1), bot, p);
            p.setStyle(Paint.Style.FILL); p.setColor(MainActivity.ACC);
            c.drawRect(x(a) - dp(7), top - dp(6), x(a), bot + dp(6), p);
            c.drawRect(x(b), top - dp(6), x(b) + dp(7), bot + dp(6), p);
            p.setColor(0xffffffff); c.drawRect(x(pos) - dp(1), top - dp(4), x(pos) + dp(1), bot + dp(4), p);
        }
        @Override public boolean onTouchEvent(MotionEvent e) {
            float ex = e.getX();
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    float da = Math.abs(ex - x(a)), db = Math.abs(ex - x(b));
                    drag = Math.min(da, db) < dp(28) ? (da <= db ? 1 : 2) : 3;
                    getParent().requestDisallowInterceptTouchEvent(true);
                case MotionEvent.ACTION_MOVE:
                    float v = f(ex);
                    float gap = durMs > 0 ? Math.min(0.5f, 300f / durMs) : 0.01f;
                    if (drag == 1) { a = Math.min(v, b - gap); seek(a); }
                    else if (drag == 2) { b = Math.max(v, a + gap); seek(b); }
                    else seek(v);
                    paintTimes(); invalidate();
                    return true;
                case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: drag = 0; return true;
            }
            return false;
        }
        void seek(float v) { pos = v; if (durMs > 0) video.seekTo((int) (v * durMs)); }
    }
}
