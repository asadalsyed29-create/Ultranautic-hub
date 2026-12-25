package com.ultranautic.hub.tools;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Handler;
import android.os.Looper;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import java.util.Locale;

// Voice recorder screen: big timer, sound level, Record / Pause / Stop, and the settings.
public class VoiceActivity extends ToolActivity {
    TextView timer;
    ProgressBar meter;
    Button pause;
    final Handler h = new Handler(Looper.getMainLooper());
    boolean wasRunning = false;
    final Runnable tick = new Runnable() {
        public void run() {
            boolean r = VoiceService.running;
            long s = VoiceService.recordedMs / 1000;
            timer.setText(String.format(Locale.US, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60));
            meter.setProgress((int) (Math.sqrt(VoiceService.level) * 1000));
            go.setText(r ? "Stop" : "Record");
            pause.setEnabled(r);
            pause.setText(VoiceService.paused ? "Resume" : "Pause");
            if (wasRunning && !r) {
                if (VoiceService.lastSaved != null) done("Saved to Music/UltraNautic. It is in the Gallery too.", VoiceService.lastSaved, "audio/mp4");
                else status.setText("Nothing was recorded" + (VoiceService.lastError != null ? ": " + VoiceService.lastError : "."));
            }
            if (r) status.setText(VoiceService.paused ? "Paused." : "Recording. It keeps going with the screen off.");
            wasRunning = r;
            h.postDelayed(this, 100);
        }
    };

    String title() { return "Voice recorder"; }
    String goName() { return "Record"; }

    void build() {
        LinearLayout b = UI.box(this);
        timer = UI.text(this, "0:00:00", 44, UI.TX, true);
        timer.setGravity(android.view.Gravity.CENTER);
        b.addView(timer);
        meter = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        meter.setMax(1000);
        UI.add(b, meter, 8);
        pause = UI.button(this, "Pause", false);
        pause.setOnClickListener(v -> startService(new Intent(this, VoiceService.class).setAction("pause")));
        UI.add(b, pause, 10);
        UI.add(col, b, 8);
        LinearLayout s = UI.box(this);
        s.addView(UI.choice(this, "Noise removal", "voice.clean", new String[]{"Off", "Normal", "Strong"}, 1, null));
        s.addView(UI.text(this, "Strong also turns down the room's background hum between your words.", 13, UI.DIM, false));
        s.addView(UI.choice(this, "Boost (louder)", "voice.boost", new String[]{"Off", "+6 dB", "+12 dB"}, 0, null));
        s.addView(UI.choice(this, "Sound quality", "voice.q", new String[]{"High", "Normal", "Small file"}, 0, null));
        UI.add(col, s, 12);
    }

    @Override protected void onResume() { super.onResume(); wasRunning = VoiceService.running; h.post(tick); }
    @Override protected void onPause() { h.removeCallbacks(tick); super.onPause(); }

    void start() {
        if (VoiceService.running) { startService(new Intent(this, VoiceService.class).setAction("stop")); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 5); return; }
        android.content.SharedPreferences p = UI.prefs(this);
        Intent i = new Intent(this, VoiceService.class);
        i.putExtra("clean", p.getInt("voice.clean", 1));
        i.putExtra("boost", new int[]{0, 6, 12}[p.getInt("voice.boost", 0)]);
        i.putExtra("quality", p.getInt("voice.q", 0));
        openBtn.setVisibility(android.view.View.GONE);
        startForegroundService(i);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) start();
        else status.setText("The voice recorder needs the microphone permission.");
    }
}
