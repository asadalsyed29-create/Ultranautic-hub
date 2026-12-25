package com.ultranautic.hub.tools;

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
import android.graphics.Bitmap;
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
    static volatile boolean running = false, shotsNow = false;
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
    // settings picked in the app
    int countdown = 0, resIdx = 0, fpsIdx = 0, qIdx = 0, burstN = 1, burstGapMs = 1000;
    long autoStopMs = 0;
    boolean shotsOnly, shotBtn, penBtn, faceCam, begun = false, noBubble, cropTop, cropNav, cutEnd = false;
    CropGl crop;
    Surface vdSurface;
    int encW, encH, dpi, screenW, screenH;
    Runnable autoStop = this::finish;
    View countView;
    Pen pen;
    FaceCam cam;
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
        if (STOP.equals(a)) { if (intent.getBooleanExtra("shade", false)) cutEnd = true; finish(); return START_NOT_STICKY; }
        if ("shot".equals(a)) { if (running && begun) main.postDelayed(this::screenshot, intent.getBooleanExtra("panel", false) ? 700 : 50); return START_NOT_STICKY; }
        if ("pen".equals(a)) { if (running && begun) togglePen(); return START_NOT_STICKY; }
        if (!START.equals(a) || running) return START_NOT_STICKY;
        mode = intent.getStringExtra("mode");
        if (mode == null) mode = "both";
        shotsOnly = mode.equals("shots");
        shotsNow = shotsOnly;
        wantVideo = !mode.equals("audio") && !shotsOnly;
        wantAudio = !mode.equals("video") && !shotsOnly;
        wantMic = wantAudio && intent.getBooleanExtra("mic", true);
        countdown = shotsOnly ? 0 : intent.getIntExtra("countdown", 0);
        autoStopMs = shotsOnly ? 0 : intent.getLongExtra("autoStop", 0);
        resIdx = intent.getIntExtra("res", 0); fpsIdx = intent.getIntExtra("fps", 0); qIdx = intent.getIntExtra("quality", 0);
        shotBtn = shotsOnly || intent.getBooleanExtra("shotBtn", false);
        penBtn = intent.getBooleanExtra("penBtn", false);
        faceCam = intent.getBooleanExtra("faceCam", false) && checkSelfPermission(android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        burstN = Math.max(1, intent.getIntExtra("burst", 1));
        noBubble = true;
        cropTop = intent.getBooleanExtra("cropTop", false);
        cropNav = intent.getBooleanExtra("cropNav", false);
        cutEnd = false;
        if (intent.getBooleanExtra("shake", true)) startShake(intent.getFloatExtra("shakeG", 2.6f));
        burstGapMs = intent.getIntExtra("burstGap", 1000);
        begun = false;
        int type = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION | (wantAudio ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0) | (faceCam ? ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA : 0);
        startForeground(1, notification(), type);
        try {
            MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
            Intent data = intent.getParcelableExtra("data");
            projection = mpm.getMediaProjection(intent.getIntExtra("code", 0), data);
            projection.registerCallback(new MediaProjection.Callback() {
                @Override public void onStop() { main.post(RecorderService.this::finish); }
            }, main);
            running = true;
            wm = (WindowManager) getSystemService(WINDOW_SERVICE);
            measureScreen();
            if (faceCam) { cam = new FaceCam(this, wm, intent.getIntExtra("camSize", 1), intent.getBooleanExtra("camRound", true)); cam.show(); }
            changed();
            if (countdown > 0) showCountdown(countdown); else startNow();
        } catch (Throwable e) {
            fail("Recording could not start: " + e.getMessage());
        }
        return START_NOT_STICKY;
    }

    // where the bars are, in a copy of the screen that is vw x vh (the screen is fitted into it, centred)
    float[] cropRect(int vw, int vh) {
        int cw = screenW, ch = screenH, t = 0, b = 0, l = 0, r = 0;
        try {
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.view.WindowMetrics m = wm.getCurrentWindowMetrics();
                cw = m.getBounds().width(); ch = m.getBounds().height();
                android.view.WindowInsets wi = m.getWindowInsets();
                android.graphics.Insets st = wi.getInsetsIgnoringVisibility(android.view.WindowInsets.Type.statusBars());
                android.graphics.Insets nv = wi.getInsetsIgnoringVisibility(android.view.WindowInsets.Type.navigationBars());
                if (cropTop) { t += st.top; l += st.left; r += st.right; b += st.bottom; }
                if (cropNav) { t += nv.top; l += nv.left; r += nv.right; b += nv.bottom; }
            } else throw new Exception();
        } catch (Throwable e) {
            android.content.res.Resources res = getResources();
            int si = res.getIdentifier("status_bar_height", "dimen", "android"), ni = res.getIdentifier("navigation_bar_height", "dimen", "android");
            if (cropTop && si > 0) t = res.getDimensionPixelSize(si);
            if (cropNav && ni > 0) b = res.getDimensionPixelSize(ni);
        }
        float k = Math.min(vw / (float) cw, vh / (float) ch);
        float ox = (vw - cw * k) / 2, oy = (vh - ch * k) / 2;
        return new float[]{ox + l * k, oy + t * k, ox + (cw - r) * k, oy + (ch - b) * k};
    }

    void startNow() {
        if (!running || stopping) return;
        try {
            begin();
            begun = true;
            if (autoStopMs > 0) main.postDelayed(autoStop, autoStopMs);
            changed();
        } catch (Throwable e) {
            fail("Recording could not start: " + e.getMessage());
        }
    }

    void measureScreen() {
        if (android.os.Build.VERSION.SDK_INT >= 30) { Rect r = wm.getMaximumWindowMetrics().getBounds(); screenW = r.width(); screenH = r.height(); }
        else { DisplayMetrics dm = new DisplayMetrics(); wm.getDefaultDisplay().getRealMetrics(dm); screenW = dm.widthPixels; screenH = dm.heightPixels; }
        dpi = getResources().getDisplayMetrics().densityDpi;
    }

    // big 3, 2, 1 in the middle of the screen before recording starts (it is not in the video)
    void showCountdown(int n) {
        if (!android.provider.Settings.canDrawOverlays(this)) { main.postDelayed(this::startNow, n * 1000L); return; }
        final float d = getResources().getDisplayMetrics().density;
        final android.widget.TextView t = new android.widget.TextView(this);
        t.setTextSize(96); t.setTextColor(0xffffffff); t.setGravity(Gravity.CENTER);
        t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        t.setShadowLayer(8 * d, 0, 0, 0xff000000);
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(-2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.CENTER;
        lp.alpha = 0.8f;
        countView = t;
        try { wm.addView(t, lp); } catch (Exception e) { countView = null; }
        final int[] left = {n};
        Runnable tick = new Runnable() {
            public void run() {
                if (!running || stopping) return;
                if (left[0] == 0) {
                    removeCount();
                    main.postDelayed(RecorderService.this::startNow, 150); // let the number leave the screen first
                    return;
                }
                t.setText(String.valueOf(left[0]--));
                main.postDelayed(this, 1000);
            }
        };
        tick.run();
    }
    void removeCount() { if (countView != null) { try { wm.removeView(countView); } catch (Exception e) { } countView = null; } }

    // No floating button: Stop, Screenshot and Pen are buttons in the notification. They go through a see-through
    // screen that closes the notification panel, so the panel is gone before a screenshot is taken.
    PendingIntent act(String what, int code) {
        Intent i = new Intent(this, ActionActivity.class).putExtra("do", what).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION);
        return PendingIntent.getActivity(this, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    Notification notification() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel("rec", "Screen recorder", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(this, "rec")
                .setSmallIcon(shotsOnly ? android.R.drawable.ic_menu_camera : android.R.drawable.presence_video_online)
                .setContentTitle(shotsOnly ? "Screenshot mode is on" : "Recording")
                .setContentText(shotsOnly ? "Tap Screenshot to take one" : "Tap Stop to save")
                .setContentIntent(open)
                .setOngoing(true);
        if (shotBtn) b.addAction(new Notification.Action.Builder(null, "Screenshot", act("shot", 3)).build());
        if (penBtn && !shotsOnly) b.addAction(new Notification.Action.Builder(null, "Pen", act("pen", 4)).build());
        b.addAction(new Notification.Action.Builder(null, "Stop", act("stop", 1)).build());
        return b.build();
    }

    void begin() throws Exception {
        if (shotsOnly) return;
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
        int sw = screenW, sh = screenH;
        int[][] sizes = {{1920, 1080}, {1280, 720}, {854, 480}};
        int[] rates = {60, 30, 24};
        double[] amount = {0.2, 0.12, 0.06};
        int[] sz = sizes[Math.min(2, resIdx)];
        int fps0 = rates[Math.min(2, fpsIdx)];
        double q = amount[Math.min(2, qIdx)];
        int[][] tries = {{sz[0], sz[1], fps0}, {sz[0], sz[1], Math.min(30, fps0)}, {1280, 720, 30}, {854, 480, 30}};
        Exception last = null;
        for (int[] t : tries) {
            int longMax = t[0], shortMax = t[1], fps = t[2];
            double s = Math.min(1.0, Math.min((double) longMax / Math.max(sw, sh), (double) shortMax / Math.min(sw, sh)));
            int w = ((int) Math.round(sw * s)) & ~15, h = ((int) Math.round(sh * s)) & ~15;
            int ew = w, eh = h;
            float[] cr = null;
            if (cropTop || cropNav) {
                cr = cropRect(w, h);
                ew = ((int) (cr[2] - cr[0])) & ~15; eh = ((int) (cr[3] - cr[1])) & ~15;
                if (ew < 64 || eh < 64) { cr = null; ew = w; eh = h; }
            }
            try {
                MediaFormat f = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, ew, eh);
                f.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
                f.setInteger(MediaFormat.KEY_BIT_RATE, Math.min(24_000_000, (int) (ew * (long) eh * fps * q)));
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
                encW = w; encH = h;
                vdSurface = inputSurface;
                if (cr != null) {
                    try { crop = new CropGl(inputSurface, w, h, ew, eh, cr); vdSurface = crop.surface; }
                    catch (Exception e) { videoEnc = null; enc.stop(); enc.release(); inputSurface.release(); throw e; }
                }
                display = projection.createVirtualDisplay("UltraNautic Hub recorder", w, h, dpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, vdSurface, null, null);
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

    // ---------- the floating bubble: stop, screenshot, pen ----------
    WindowManager.LayoutParams floatLp;
    android.widget.LinearLayout bubble;
    View shotKey, penKey;

    View key(final int kind, final float d) {
        View v = new View(this) {
            final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            @Override protected void onDraw(Canvas c) {
                int s = getWidth();
                p.setStyle(Paint.Style.FILL); p.setColor(0xe6071a33); c.drawRect(0, 0, s, s, p);
                p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2 * d); p.setColor(0xff21406a); c.drawRect(d, d, s - d, s - d, p);
                if (kind == 0) { p.setStyle(Paint.Style.FILL); p.setColor(0xffe53935); float m = s * 0.3f; c.drawRect(m, m, s - m, s - m, p); }
                else if (kind == 1) { // camera
                    p.setStyle(Paint.Style.STROKE); p.setColor(0xffeef4fb); p.setStrokeWidth(2.5f * d);
                    c.drawRect(s * 0.22f, s * 0.34f, s * 0.78f, s * 0.72f, p);
                    c.drawRect(s * 0.38f, s * 0.26f, s * 0.56f, s * 0.34f, p);
                    c.drawCircle(s * 0.5f, s * 0.53f, s * 0.1f, p);
                } else { // pen
                    boolean on = pen != null && pen.drawing;
                    p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setColor(on ? 0xff3fd6c0 : 0xffeef4fb); p.setStrokeWidth(5 * d);
                    c.drawLine(s * 0.3f, s * 0.7f, s * 0.68f, s * 0.32f, p);
                    p.setStrokeWidth(2 * d); c.drawLine(s * 0.24f, s * 0.78f, s * 0.36f, s * 0.78f, p);
                }
            }
        };
        v.setContentDescription(kind == 0 ? "Stop" : kind == 1 ? "Screenshot" : "Draw on screen");
        return v;
    }

    void showFloat() {
        if (noBubble || !android.provider.Settings.canDrawOverlays(this)) return;
        final float d = getResources().getDisplayMetrics().density;
        final int size = (int) (52 * d);
        bubble = new android.widget.LinearLayout(this);
        bubble.setOrientation(android.widget.LinearLayout.VERTICAL);
        final View stop = key(0, d);
        bubble.addView(stop, new android.widget.LinearLayout.LayoutParams(size, size));
        if (shotBtn) { shotKey = key(1, d); bubble.addView(shotKey, new android.widget.LinearLayout.LayoutParams(size, size)); }
        if (penBtn) { penKey = key(2, d); bubble.addView(penKey, new android.widget.LinearLayout.LayoutParams(size, size)); }
        floatBtn = bubble;
        int keys = bubble.getChildCount();
        final WindowManager.LayoutParams lp = new WindowManager.LayoutParams(size, size * keys,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        lp.x = dm.widthPixels - size - (int) (12 * d);
        lp.y = dm.heightPixels / 2 - size * keys / 2;
        floatLp = lp;
        View.OnTouchListener drag = new View.OnTouchListener() {
            float sx, sy; int ox, oy; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN: sx = e.getRawX(); sy = e.getRawY(); ox = lp.x; oy = lp.y; moved = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        float dx = e.getRawX() - sx, dy = e.getRawY() - sy;
                        if (Math.abs(dx) + Math.abs(dy) > 10 * d) moved = true;
                        if (moved) { lp.x = (int) (ox + dx); lp.y = (int) (oy + dy); try { wm.updateViewLayout(bubble, lp); } catch (Exception ex) { } }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!moved) {
                            if (v == stop) finish();
                            else if (v == shotKey) screenshot();
                            else if (v == penKey) togglePen();
                        }
                        return true;
                }
                return false;
            }
        };
        for (int i = 0; i < keys; i++) bubble.getChildAt(i).setOnTouchListener(drag);
        try { wm.addView(bubble, lp); } catch (Exception e) { floatBtn = bubble = null; }
    }

    void hideBubble(boolean hide) {
        int v = hide ? View.INVISIBLE : View.VISIBLE;
        if (bubble != null) bubble.setVisibility(v);
        if (pen != null) pen.hideBar(hide);
    }

    // keep the bubble above the drawing layer
    void raiseBubble() {
        if (bubble == null) return;
        try { wm.removeView(bubble); wm.addView(bubble, floatLp); } catch (Exception e) { }
    }

    void togglePen() {
        if (pen == null) pen = new Pen(this, wm, this::raiseBubble);
        pen.setDrawing(!pen.drawing);
        if (penKey != null) penKey.invalidate();
    }

    // ---------- screenshots (one, or a burst) ----------
    boolean shooting = false;
    android.media.ImageReader reader;
    int shotsSaved = 0;

    void screenshot() {
        if (shooting || projection == null) return;
        shooting = true;
        final int w, h;
        if (display != null && wantVideo) { w = encW; h = encH; } else { w = screenW; h = screenH; }
        try {
            reader = android.media.ImageReader.newInstance(w, h, PixelFormat.RGBA_8888, 3);
            if (display == null) display = projection.createVirtualDisplay("UltraNautic Hub shots", w, h, dpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, reader.getSurface(), null, null);
            else display.setSurface(reader.getSurface());
        } catch (Exception e) { shooting = false; Toast.makeText(this, "Screenshot did not work", Toast.LENGTH_SHORT).show(); return; }
        hideBubble(true);
        final int[] left = {burstN};
        final Bitmap[] last = {null};
        Runnable grab = new Runnable() {
            public void run() {
                Bitmap bm = null;
                try (android.media.Image im = reader.acquireLatestImage()) {
                    if (im != null) bm = toBitmap(im, w, h);
                } catch (Exception e) { }
                if (bm == null) bm = last[0];
                if (bm != null && bm != last[0] && (cropTop || cropNav)) {
                    float[] c = cropRect(bm.getWidth(), bm.getHeight());
                    int x0 = Math.max(0, (int) c[0]), y0 = Math.max(0, (int) c[1]);
                    int x1 = Math.min(bm.getWidth(), (int) c[2]), y1 = Math.min(bm.getHeight(), (int) c[3]);
                    if (x1 - x0 > 16 && y1 - y0 > 16) bm = Bitmap.createBitmap(bm, x0, y0, x1 - x0, y1 - y0);
                }
                if (bm != null) { last[0] = bm; saveShot(bm); }
                if (--left[0] > 0) { main.postDelayed(this, burstGapMs); return; }
                try { if (wantVideo && vdSurface != null) display.setSurface(vdSurface); else display.setSurface(null); } catch (Exception e) { }
                final android.media.ImageReader r = reader;
                main.postDelayed(() -> { try { r.close(); } catch (Exception e) { } }, 500);
                reader = null;
                hideBubble(false);
                shooting = false;
                Toast.makeText(RecorderService.this, (burstN > 1 ? burstN + " screenshots" : "Screenshot") + " saved to Pictures/UltraNautic", Toast.LENGTH_SHORT).show();
            }
        };
        main.postDelayed(grab, 300);
    }

    static Bitmap toBitmap(android.media.Image im, int w, int h) {
        android.media.Image.Plane pl = im.getPlanes()[0];
        int rowPx = pl.getRowStride() / pl.getPixelStride();
        Bitmap full = Bitmap.createBitmap(rowPx, h, Bitmap.Config.ARGB_8888);
        full.copyPixelsFromBuffer(pl.getBuffer());
        Bitmap bm = rowPx == w ? full : Bitmap.createBitmap(full, 0, 0, w, h);
        return bm;
    }

    void saveShot(final Bitmap bm) {
        final String name = "Screenshot_" + UI.stamp() + (shotsSaved++ > 0 ? "_" + shotsSaved : "") + ".png";
        new Thread(() -> { try { UI.saveBitmap(this, bm, "Pictures/UltraNautic", name, Bitmap.CompressFormat.PNG, 100); } catch (Exception e) { } }).start();
    }

    // ---------- stopping and saving ----------
    void fail(String msg) {
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show();
        removeOverlays();
        cleanup();
        running = false;
        changed();
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    // shake to stop (or to take a screenshot in Screenshots mode): two strong jolts within a second
    android.hardware.SensorManager sm;
    android.hardware.SensorEventListener shakeL;
    void startShake(final float g) {
        if (shakeL != null) return;
        sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
        android.hardware.Sensor acc = sm == null ? null : sm.getDefaultSensor(android.hardware.Sensor.TYPE_ACCELEROMETER);
        if (acc == null) return;
        shakeL = new android.hardware.SensorEventListener() {
            long first = 0, quietUntil = 0, lastPeak = 0;
            public void onSensorChanged(android.hardware.SensorEvent e) {
                float x = e.values[0], y = e.values[1], z = e.values[2];
                double f = Math.sqrt(x * x + y * y + z * z) / 9.81;
                long now = System.currentTimeMillis();
                if (f < g || now < quietUntil || now - lastPeak < 150) return;
                lastPeak = now;
                if (first == 0 || now - first > 1000) { first = now; return; }
                first = 0; quietUntil = now + 1500;
                main.post(() -> {
                    if (!running || stopping || !begun) return;
                    if (shotsOnly) screenshot(); else finish();
                });
            }
            public void onAccuracyChanged(android.hardware.Sensor s, int a) { }
        };
        sm.registerListener(shakeL, acc, android.hardware.SensorManager.SENSOR_DELAY_GAME);
    }

    void removeOverlays() {
        if (shakeL != null) { try { sm.unregisterListener(shakeL); } catch (Exception e) { } shakeL = null; }
        main.removeCallbacks(autoStop);
        removeCount();
        if (floatBtn != null) { try { wm.removeView(floatBtn); } catch (Exception e) { } floatBtn = bubble = null; }
        if (pen != null) { pen.remove(); pen = null; }
        if (cam != null) { cam.close(); cam = null; }
    }

    void finish() {
        if (!running || stopping) return;
        stopping = true;
        removeOverlays();
        if (shotsOnly || !begun) {
            final boolean shots = shotsOnly;
            main.postDelayed(() -> {
                cleanup();
                running = false; stopping = false;
                if (shots) lastSaved = shotsSaved > 0 ? "Pictures/UltraNautic" : null;
                changed();
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
            }, 400);
            return;
        }
        new Thread(() -> {
            try { if (videoEnc != null) videoEnc.signalEndOfInputStream(); } catch (Exception e) { }
            join(videoThread); join(audioThread);
            boolean ok;
            synchronized (muxLock) {
                ok = muxStarted && wroteAny;
                try { if (muxStarted) muxer.stop(); } catch (Exception e) { ok = false; }
            }
            cleanup();
            if (ok && cutEnd && wantVideo) cutLast(2_000_000L);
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

    // stopped from the notification with no floating button: drop the last moments (pulling the panel down)
    void cutLast(long us) {
        try {
            android.media.MediaMetadataRetriever r = new android.media.MediaMetadataRetriever();
            r.setDataSource(outFile.getAbsolutePath());
            long d = Long.parseLong(r.extractMetadata(android.media.MediaMetadataRetriever.METADATA_KEY_DURATION)) * 1000;
            r.release();
            if (d <= us + 1_000_000L) return;
            File t = Trim.cut(this, Uri.fromFile(outFile), 0, d - us, true);
            if (t.length() > 0) { outFile.delete(); if (!t.renameTo(outFile)) return; }
        } catch (Exception e) { }
    }

    static void join(Thread t) { if (t != null) try { t.join(5000); } catch (InterruptedException e) { } }

    void cleanup() {
        try { if (reader != null) reader.close(); } catch (Exception e) { }
        reader = null;
        try { if (display != null) display.release(); } catch (Exception e) { }
        display = null;
        if (crop != null) { crop.release(); crop = null; }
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
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        if (cam != null) cam.fit();
        if (crop != null) { final CropGl cg = crop; main.postDelayed(() -> { if (crop == cg) cg.crop = cropRect(cg.vw, cg.vh); }, 300); }
    }

    @Override
    public void onDestroy() {
        removeOverlays();
        super.onDestroy();
    }
}
