package com.ultranautic.tools;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.widget.Toast;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

// Records the whole screen (Video), the phone's sound + microphone (Audio), or both, into one MP4/M4A.
// No watermark. A small floating stop button sits on screen while it records.
public class RecorderService extends Service {
    interface Listener { void onRecorderChanged(); }

    static final String START = "start", STOP = "stop";
    static volatile boolean running = false;
    static volatile String lastSaved = null;
    static Listener listener;

    static final int RATE = 48000;

    MediaProjection projection;
    VirtualDisplay display;
    MediaCodec videoEnc, audioEnc;
    Surface inputSurface;
    AudioRecord phoneRec, micRec;
    MediaMuxer muxer;
    File outFile;
    String mode;
    boolean wantVideo, wantAudio, wantMic;
    final Object muxLock = new Object();
    int videoTrack = -1, audioTrack = -1, tracksNeeded = 0, tracksAdded = 0;
    boolean muxStarted = false, sawKeyFrame = false, wroteAny = false;
    volatile boolean stopping = false;
    Thread videoThread, audioThread;
    View floatBtn;
    WindowManager wm;
    Handler main = new Handler(Looper.getMainLooper());

    static void changed() { Listener l = listener; if (l != null) l.onRecorderChanged(); }

    static void stop(Context c) {
        if (!running) return;
        Intent i = new Intent(c, RecorderService.class);
        i.setAction(STOP);
        c.startService(i);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int id) {
        String a = intent == null ? null : intent.getAction();
        if (STOP.equals(a)) { finish(); return START_NOT_STICKY; }
        if (!START.equals(a) || running) return START_NOT_STICKY;
        mode = intent.getStringExtra("mode");
        if (mode == null) mode = "both";
        wantVideo = !mode.equals("audio");
        wantAudio = !mode.equals("video");
        wantMic = wantAudio && intent.getBooleanExtra("mic", true);
        int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION | (wantAudio ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0);
        startForeground(1, notification(), type);
        try {
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
            Intent data = intent.getParcelableExtra("data");
            projection = mpm.getMediaProjection(intent.getIntExtra("code", 0), data);
            projection.registerCallback(new MediaProjection.Callback() {
                @Override public void onStop() { main.post(RecorderService.this::finish); }
            }, main);
            begin();
            running = true;
            showFloat();
            changed();
        } catch (Throwable e) {
            fail("Recording could not start: " + e.getMessage());
        }
        return START_NOT_STICKY;
    }

    Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("rec", "Screen recorder", NotificationManager.IMPORTANCE_LOW));
        Intent s = new Intent(this, RecorderService.class).setAction(STOP);
        PendingIntent stop = PendingIntent.getService(this, 1, s, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent open = PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this, "rec")
                .setSmallIcon(android.R.drawable.presence_video_online)
                .setContentTitle("Recording")
                .setContentIntent(open)
                .setOngoing(true)
                .addAction(new Notification.Action.Builder(null, "Stop", stop).build())
                .build();
    }

    void begin() throws Exception {
        String ext = wantVideo ? ".mp4" : ".m4a";
        outFile = new File(getCacheDir(), "rec" + ext);
        if (outFile.exists()) outFile.delete();
        muxer = new MediaMuxer(outFile.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        tracksNeeded = (wantVideo ? 1 : 0) + (wantAudio ? 1 : 0);
        if (wantAudio) startAudio();
        if (wantVideo) startVideo();
    }

    // ---------- video: the whole screen through a virtual display into the H.264 encoder ----------
    void startVideo() throws Exception {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        int sw, sh;
        if (android.os.Build.VERSION.SDK_INT >= 30) { Rect r = wm.getMaximumWindowMetrics().getBounds(); sw = r.width(); sh = r.height(); }
        else { DisplayMetrics dm = new DisplayMetrics(); wm.getDefaultDisplay().getRealMetrics(dm); sw = dm.widthPixels; sh = dm.heightPixels; }
        int dpi = getResources().getDisplayMetrics().densityDpi;
        int[][] tries = {{1920, 1080, 60}, {1920, 1080, 30}, {1280, 720, 30}};
        Exception last = null;
        for (int[] t : tries) {
            int longMax = t[0], shortMax = t[1], fps = t[2];
            double s = Math.min(1.0, Math.min((double) longMax / Math.max(sw, sh), (double) shortMax / Math.min(sw, sh)));
            int w = ((int) Math.round(sw * s)) & ~15, h = ((int) Math.round(sh * s)) & ~15;
            try {
                MediaFormat f = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h);
                f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
                f.setInteger(MediaFormat.KEY_BIT_RATE, Math.min(20_000_000, (int) (w * (long) h * fps * 0.14)));
                f.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
                f.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
                f.setLong(MediaFormat.KEY_REPEAT_PREVIOUS_FRAME_AFTER, 1_000_000L / fps);
                MediaCodec enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC);
                try {
                    enc.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
                } catch (Exception e) { enc.release(); throw e; }
                videoEnc = enc;
                inputSurface = enc.createInputSurface();
                enc.start();
                display = projection.createVirtualDisplay("UltraNautic Tools", w, h, dpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, inputSurface, null, null);
                videoThread = new Thread(this::drainVideo, "video");
                videoThread.start();
                return;
            } catch (Exception e) { last = e; }
        }
        throw last;
    }

    void drainVideo() {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        while (true) {
            int i;
            try { i = videoEnc.dequeueOutputBuffer(info, 10_000); } catch (Exception e) { return; }
            if (i == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { addTrack(true, videoEnc.getOutputFormat()); continue; }
            if (i < 0) continue;
            boolean eos = (info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
            if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && info.size > 0) {
                synchronized (muxLock) {
                    if (muxStarted) {
                        if (!sawKeyFrame && (info.flags & MediaCodec.BUFFER_FLAG_KEY_FRAME) != 0) sawKeyFrame = true;
                        if (sawKeyFrame) {
                            ByteBuffer b = videoEnc.getOutputBuffer(i);
                            b.position(info.offset); b.limit(info.offset + info.size);
                            muxer.writeSampleData(videoTrack, b, info);
                            wroteAny = true;
                        }
                    }
                }
            }
            videoEnc.releaseOutputBuffer(i, false);
            if (eos) return;
        }
    }

    // ---------- audio: what the phone plays + the microphone, mixed into AAC ----------
    void startAudio() throws Exception {
        AudioPlaybackCaptureConfiguration cfg = new AudioPlaybackCaptureConfiguration.Builder(projection)
                .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
                .addMatchingUsage(AudioAttributes.USAGE_GAME)
                .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
                .build();
        AudioFormat stereo = new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_IN_STEREO).build();
        int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT);
        try {
            phoneRec = new AudioRecord.Builder().setAudioFormat(stereo).setBufferSizeInBytes(Math.max(min, 8192) * 4).setAudioPlaybackCaptureConfig(cfg).build();
            if (phoneRec.getState() != AudioRecord.STATE_INITIALIZED) { phoneRec.release(); phoneRec = null; }
        } catch (Exception e) { phoneRec = null; }
        if (wantMic) {
        int mmin = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
        try {
            micRec = new AudioRecord(MediaRecorder.AudioSource.MIC, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(mmin, 4096) * 4);
            if (micRec.getState() != AudioRecord.STATE_INITIALIZED) { micRec.release(); micRec = null; }
        } catch (Exception e) { micRec = null; }
        }
        if (phoneRec == null && micRec == null) throw new Exception("no sound source");

        MediaFormat f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, RATE, 2);
        f.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
        f.setInteger(MediaFormat.KEY_BIT_RATE, 192_000);
        f.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 16384);
        audioEnc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
        audioEnc.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        audioEnc.start();
        if (phoneRec != null) phoneRec.startRecording();
        if (micRec != null) micRec.startRecording();
        audioThread = new Thread(this::audioLoop, "audio");
        audioThread.start();
    }

    void audioLoop() {
        final int frames = 1024;
        short[] phone = new short[frames * 2], mic = new short[frames];
        ByteBuffer mixBytes = ByteBuffer.allocate(frames * 4).order(ByteOrder.LITTLE_ENDIAN);
        long startUs = System.nanoTime() / 1000, done = 0;
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        boolean sentEos = false;
        while (true) {
            if (!sentEos) {
                int pn = 0, mn = 0;
                if (phoneRec != null) pn = readFull(phoneRec, phone, frames * 2);
                if (micRec != null) mn = readFull(micRec, mic, frames);
                mixBytes.clear();
                for (int k = 0; k < frames; k++) {
                    int m = k < mn ? mic[k] : 0;
                    int l = (2 * k < pn ? phone[2 * k] : 0) + m, r = (2 * k + 1 < pn ? phone[2 * k + 1] : 0) + m;
                    mixBytes.putShort((short) Math.max(-32768, Math.min(32767, l)));
                    mixBytes.putShort((short) Math.max(-32768, Math.min(32767, r)));
                }
                int in = audioEnc.dequeueInputBuffer(10_000);
                if (in >= 0) {
                    ByteBuffer ib = audioEnc.getInputBuffer(in);
                    ib.clear();
                    long pts = startUs + done * 1_000_000L / RATE;
                    if (stopping) {
                        audioEnc.queueInputBuffer(in, 0, 0, pts, MediaCodec.BUFFER_FLAG_END_OF_STREAM);
                        sentEos = true;
                    } else {
                        ib.put(mixBytes.array(), 0, frames * 4);
                        audioEnc.queueInputBuffer(in, 0, frames * 4, pts, 0);
                        done += frames;
                    }
                }
            }
            while (true) {
                int o = audioEnc.dequeueOutputBuffer(info, sentEos ? 10_000 : 0);
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { addTrack(false, audioEnc.getOutputFormat()); continue; }
                if (o < 0) break;
                boolean eos = (info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
                if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && info.size > 0) {
                    synchronized (muxLock) {
                        if (muxStarted) {
                            ByteBuffer b = audioEnc.getOutputBuffer(o);
                            b.position(info.offset); b.limit(info.offset + info.size);
                            muxer.writeSampleData(audioTrack, b, info);
                            wroteAny = true;
                        }
                    }
                }
                audioEnc.releaseOutputBuffer(o, false);
                if (eos) return;
            }
        }
    }

    static int readFull(AudioRecord rec, short[] buf, int n) {
        int got = 0;
        while (got < n) {
            int r = rec.read(buf, got, n - got, AudioRecord.READ_BLOCKING);
            if (r <= 0) break;
            got += r;
        }
        return got;
    }

    void addTrack(boolean video, MediaFormat f) {
        synchronized (muxLock) {
            if (video) videoTrack = muxer.addTrack(f); else audioTrack = muxer.addTrack(f);
            tracksAdded++;
            if (tracksAdded == tracksNeeded) {
                muxer.start();
                muxStarted = true;
                if (videoEnc != null) {
                    Bundle p = new Bundle();
                    p.putInt(MediaCodec.PARAMETER_KEY_REQUEST_SYNC_FRAME, 0);
                    try { videoEnc.setParameters(p); } catch (Exception e) { }
                }
            }
        }
    }

    // ---------- the floating stop button ----------
    void showFloat() {
        if (!android.provider.Settings.canDrawOverlays(this)) return;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        final float d = getResources().getDisplayMetrics().density;
        final int size = (int) (52 * d);
        floatBtn = new View(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas c) {
                int s = getWidth();
                p.setStyle(Paint.Style.FILL); p.setColor(0xe6071a33); c.drawRect(0, 0, s, s, p);
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2 * d); p.setColor(0xff21406a); c.drawRect(d, d, s - d, s - d, p);
                p.setStyle(Paint.Style.FILL); p.setColor(0xffe53935);
                float m = s * 0.3f; c.drawRect(m, m, s - m, s - m, p);
            }
        };
        floatBtn.setContentDescription("Stop recording");
        final WindowManager.LayoutParams lp = new WindowManager.LayoutParams(size, size,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        lp.x = dm.widthPixels - size - (int) (12 * d);
        lp.y = dm.heightPixels / 2 - size / 2;
        floatBtn.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int ox, oy; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: sx = e.getRawX(); sy = e.getRawY(); ox = lp.x; oy = lp.y; moved = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - sx, dy = e.getRawY() - sy;
                        if (Math.abs(dx) + Math.abs(dy) > 10 * d) moved = true;
                        if (moved) { lp.x = (int) (ox + dx); lp.y = (int) (oy + dy); try { wm.updateViewLayout(floatBtn, lp); } catch (Exception ex) { } }
                        return true;
                    case MotionEvent.ACTION_UP: if (!moved) finish(); return true;
                }
                return false;
            }
        });
        try { wm.addView(floatBtn, lp); } catch (Exception e) { floatBtn = null; }
    }

    // ---------- stopping and saving ----------
    void fail(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
        cleanup();
        running = false;
        changed();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    void finish() {
        if (!running || stopping) return;
        stopping = true;
        if (floatBtn != null) { try { wm.removeView(floatBtn); } catch (Exception e) { } floatBtn = null; }
        new Thread(() -> {
            try { if (videoEnc != null) videoEnc.signalEndOfInputStream(); } catch (Exception e) { }
            join(videoThread); join(audioThread);
            boolean ok;
            synchronized (muxLock) {
                ok = muxStarted && wroteAny;
                try { if (muxStarted) muxer.stop(); } catch (Exception e) { ok = false; }
            }
            cleanup();
            String where = ok ? save() : null;
            main.post(() -> {
                running = false;
                stopping = false;
                lastSaved = where;
                Toast.makeText(this, where != null ? "Saved to " + where : "Nothing was recorded", Toast.LENGTH_LONG).show();
                changed();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
            });
        }).start();
    }

    static void join(Thread t) { if (t != null) try { t.join(5000); } catch (InterruptedException e) { } }

    void cleanup() {
        try { if (display != null) display.release(); } catch (Exception e) { }
        display = null;
        try { if (videoEnc != null) { videoEnc.stop(); videoEnc.release(); } } catch (Exception e) { }
        videoEnc = null;
        try { if (inputSurface != null) inputSurface.release(); } catch (Exception e) { }
        try { if (audioEnc != null) { audioEnc.stop(); audioEnc.release(); } } catch (Exception e) { }
        audioEnc = null;
        try { if (phoneRec != null) { phoneRec.stop(); phoneRec.release(); } } catch (Exception e) { }
        try { if (micRec != null) { micRec.stop(); micRec.release(); } } catch (Exception e) { }
        phoneRec = micRec = null;
        try { if (muxer != null) muxer.release(); } catch (Exception e) { }
        muxer = null;
        try { if (projection != null) projection.stop(); } catch (Exception e) { }
        projection = null;
    }

    // into the phone's gallery: Movies/UltraNautic (video) or Music/UltraNautic (sound only)
    String save() {
        String stamp = new SimpleDateFormat("yyyy-MM-dd_HH-mm-ss", Locale.US).format(new Date());
        ContentResolver cr = getContentResolver();
        ContentValues v = new ContentValues();
        Uri coll;
        String folder;
        if (wantVideo) {
            folder = "Movies/UltraNautic";
            v.put(MediaStore.Video.Media.DISPLAY_NAME, "Recording_" + stamp + ".mp4");
            v.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            v.put(MediaStore.Video.Media.RELATIVE_PATH, folder);
            v.put(MediaStore.Video.Media.IS_PENDING, 1);
            coll = MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        } else {
            folder = "Music/UltraNautic";
            v.put(MediaStore.Audio.Media.DISPLAY_NAME, "Recording_" + stamp + ".m4a");
            v.put(MediaStore.Audio.Media.MIME_TYPE, "audio/mp4");
            v.put(MediaStore.Audio.Media.RELATIVE_PATH, folder);
            v.put(MediaStore.Audio.Media.IS_PENDING, 1);
            coll = MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        }
        Uri u = null;
        try {
            u = cr.insert(coll, v);
            try (InputStream in = new FileInputStream(outFile); OutputStream out = cr.openOutputStream(u)) {
                byte[] buf = new byte[1 << 16];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            cr.update(u, done, null, null);
            outFile.delete();
            return folder;
        } catch (Exception e) {
            if (u != null) try { cr.delete(u, null, null); } catch (Exception x) { }
            return null;
        }
    }

    @Override
    public void onDestroy() {
        if (floatBtn != null) { try { wm.removeView(floatBtn); } catch (Exception e) { } }
        super.onDestroy();
    }
}
