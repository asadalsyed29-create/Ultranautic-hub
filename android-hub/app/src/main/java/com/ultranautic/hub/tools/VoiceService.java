package com.ultranautic.hub.tools;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.media.audiofx.AutomaticGainControl;
import android.media.audiofx.NoiseSuppressor;
import android.net.Uri;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.widget.Toast;

import java.io.File;

// Voice recorder: the microphone only, with noise removal, boost and pause. Keeps going with the screen off.
public class VoiceService extends Service {
    static volatile boolean running = false, paused = false;
    static volatile float level = 0;
    static volatile long recordedMs = 0;
    static volatile Uri lastSaved = null;
    static volatile String lastError = null;

    int rate = 48000, kbps = 160, clean = 1, boostDb = 0;
    volatile boolean stop = false;
    Thread loop;
    final Handler main = new Handler(Looper.getMainLooper());

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent in, int flags, int id) {
        String a = in == null ? null : in.getAction();
        if ("stop".equals(a)) { stop = true; return START_NOT_STICKY; }
        if ("pause".equals(a)) { paused = !paused; return START_NOT_STICKY; }
        if (running) return START_NOT_STICKY;
        int q = in.getIntExtra("quality", 0);
        rate = q == 0 ? 48000 : q == 1 ? 44100 : 22050;
        kbps = q == 0 ? 160 : q == 1 ? 128 : 64;
        clean = in.getIntExtra("clean", 1);
        boostDb = in.getIntExtra("boost", 0);
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("voice", "Voice recorder", NotificationManager.IMPORTANCE_LOW));
        PendingIntent st = PendingIntent.getService(this, 11, new Intent(this, VoiceService.class).setAction("stop"), PendingIntent.FLAG_IMMUTABLE);
        PendingIntent open = PendingIntent.getActivity(this, 12, new Intent(this, VoiceActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, "voice").setSmallIcon(android.R.drawable.ic_btn_speak_now).setContentTitle("Recording your voice")
                .setContentIntent(open).setOngoing(true).addAction(new Notification.Action.Builder(null, "Stop", st).build()).build();
        startForeground(2, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        running = true; paused = false; stop = false; recordedMs = 0; level = 0; lastError = null;
        loop = new Thread(this::record, "voice");
        loop.start();
        return START_NOT_STICKY;
    }

    void record() {
        File f = new File(getCacheDir(), "voice.m4a");
        f.delete();
        AudioRecord rec = null;
        NoiseSuppressor ns = null; AutomaticGainControl agc = null;
        String err = null; Uri saved = null;
        try {
            int src = clean == 2 ? MediaRecorder.AudioSource.VOICE_COMMUNICATION : clean == 1 ? MediaRecorder.AudioSource.VOICE_RECOGNITION : MediaRecorder.AudioSource.MIC;
            int min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            rec = new AudioRecord(src, rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 4096) * 4);
            if (rec.getState() != AudioRecord.STATE_INITIALIZED) throw new Exception("the microphone is busy");
            if (clean > 0 && NoiseSuppressor.isAvailable()) { ns = NoiseSuppressor.create(rec.getAudioSessionId()); if (ns != null) ns.setEnabled(true); }
            if (clean > 0 && AutomaticGainControl.isAvailable()) { agc = AutomaticGainControl.create(rec.getAudioSessionId()); if (agc != null) agc.setEnabled(true); }
            AudioX.Aac enc = new AudioX.Aac(f, kbps);
            enc.format(rate, 1);
            rec.startRecording();
            int n = rate / 100; // 10 ms
            short[] s = new short[n];
            byte[] b = new byte[n * 2];
            double gain = Math.pow(10, boostDb / 20.0);
            double hp = 0, prevIn = 0;            // high-pass (rumble)
            double floor = 300, gate = 1;         // noise gate
            double hpA = Math.exp(-2 * Math.PI * 80 / rate);
            long frames = 0;
            while (!stop) {
                int got = AudioRecord_read(rec, s, n);
                if (got <= 0) continue;
                double sum = 0, peak = 0;
                for (int i = 0; i < got; i++) {
                    double x = s[i];
                    if (clean > 0) { hp = hpA * (hp + x - prevIn); prevIn = x; x = hp; }
                    sum += x * x;
                    s[i] = (short) x;
                }
                double rms = Math.sqrt(sum / got);
                if (clean == 2) {
                    // learn the room's quiet level, then turn down anything not much louder than it
                    floor = rms < floor ? floor * 0.9 + rms * 0.1 : floor * 1.0005;
                    double target = rms > floor * 3 ? 1 : rms < floor * 1.5 ? 0.08 : 0.08 + (rms - floor * 1.5) / (floor * 1.5) * 0.92;
                    double k = target > gate ? 0.5 : 0.06;
                    gate += (target - gate) * k;
                }
                for (int i = 0; i < got; i++) {
                    double x = s[i] * gain * (clean == 2 ? gate : 1);
                    if (Math.abs(x) > 24000) x = Math.signum(x) * (24000 + 8767 * Math.tanh((Math.abs(x) - 24000) / 8767)); // soft limit
                    int v = (int) Math.max(-32768, Math.min(32767, x));
                    peak = Math.max(peak, Math.abs(v));
                    b[i * 2] = (byte) v; b[i * 2 + 1] = (byte) (v >> 8);
                }
                level = (float) (peak / 32768);
                if (paused) { level = 0; continue; }
                enc.write(b, got * 2);
                frames += got;
                recordedMs = frames * 1000 / rate;
            }
            rec.stop();
            enc.close();
            if (frames > 0) saved = UI.saveFile(this, f, "Music/UltraNautic", "Voice_" + UI.stamp() + ".m4a", "audio/mp4");
        } catch (Throwable e) {
            err = e.getMessage();
        } finally {
            if (ns != null) ns.release();
            if (agc != null) agc.release();
            if (rec != null) rec.release();
        }
        final Uri sv = saved; final String er = err;
        main.post(() -> {
            lastSaved = sv; lastError = er;
            running = false; paused = false; level = 0;
            Toast.makeText(this, sv != null ? "Saved to Music/UltraNautic" : "Nothing was recorded" + (er != null ? ": " + er : ""), Toast.LENGTH_LONG).show();
            stopForeground(STOP_FOREGROUND_REMOVE);
            stopSelf();
        });
    }

    static int AudioRecord_read(AudioRecord r, short[] s, int n) { return RecorderService.readFull(r, s, n); }
}
