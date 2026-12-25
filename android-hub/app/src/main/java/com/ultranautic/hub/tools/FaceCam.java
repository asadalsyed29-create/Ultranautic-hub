package com.ultranautic.hub.tools;

import android.content.Context;
import android.graphics.Matrix;
import android.graphics.Outline;
import android.graphics.PixelFormat;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Size;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.view.ViewOutlineProvider;
import android.view.WindowManager;
import android.widget.FrameLayout;

import java.util.Collections;

// Face cam: the front camera in a small square or round bubble that you can drag anywhere. It shows in the recording.
public class FaceCam {
    static final int[] SIZES_DP = {96, 140, 200};
    final Context ctx;
    final WindowManager wm;
    final int sizePx;
    final boolean round;
    FrameLayout box;
    TextureView tv;
    WindowManager.LayoutParams lp;
    HandlerThread thread;
    Handler bg;
    CameraDevice dev;
    CameraCaptureSession session;
    Size prev;
    boolean closed = false;

    FaceCam(Context c, WindowManager wm, int sizeIdx, boolean round) {
        ctx = c; this.wm = wm; this.round = round;
        sizePx = (int) (SIZES_DP[Math.max(0, Math.min(2, sizeIdx))] * c.getResources().getDisplayMetrics().density);
    }

    void show() {
        if (!android.provider.Settings.canDrawOverlays(ctx)) return;
        final float d = ctx.getResources().getDisplayMetrics().density;
        box = new FrameLayout(ctx);
        box.setBackgroundColor(0xff000000);
        box.setOutlineProvider(new ViewOutlineProvider() {
            @Override public void getOutline(View v, Outline o) { if (round) o.setOval(0, 0, v.getWidth(), v.getHeight()); else o.setRect(0, 0, v.getWidth(), v.getHeight()); }
        });
        box.setClipToOutline(true);
        tv = new TextureView(ctx);
        box.addView(tv, new FrameLayout.LayoutParams(-1, -1));
        lp = new WindowManager.LayoutParams(sizePx, sizePx, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.START;
        lp.x = (int) (16 * d);
        lp.y = (int) (80 * d);
        box.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int ox, oy;
            @Override public boolean onTouch(View v, MotionEvent e) {
                if (e.getActionMasked() == MotionEvent.ACTION_DOWN) { sx = e.getRawX(); sy = e.getRawY(); ox = lp.x; oy = lp.y; }
                else if (e.getActionMasked() == MotionEvent.ACTION_MOVE) { lp.x = (int) (ox + e.getRawX() - sx); lp.y = (int) (oy + e.getRawY() - sy); try { wm.updateViewLayout(box, lp); } catch (Exception x) { } }
                return true;
            }
        });
        tv.setSurfaceTextureListener(new TextureView.SurfaceTextureListener() {
            @Override public void onSurfaceTextureAvailable(SurfaceTexture st, int w, int h) { open(st); }
            @Override public void onSurfaceTextureSizeChanged(SurfaceTexture st, int w, int h) { fit(); }
            @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture st) { return true; }
            @Override public void onSurfaceTextureUpdated(SurfaceTexture st) { }
        });
        try { wm.addView(box, lp); } catch (Exception e) { box = null; }
    }

    void open(SurfaceTexture st) {
        try {
            CameraManager cm = (CameraManager) ctx.getSystemService(Context.CAMERA_SERVICE);
            String id = null;
            for (String c : cm.getCameraIdList()) {
                Integer f = cm.getCameraCharacteristics(c).get(CameraCharacteristics.LENS_FACING);
                if (f != null && f == CameraCharacteristics.LENS_FACING_FRONT) { id = c; break; }
            }
            if (id == null) id = cm.getCameraIdList()[0];
            StreamConfigurationMap map = cm.getCameraCharacteristics(id).get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            Size best = null;
            for (Size s : map.getOutputSizes(SurfaceTexture.class)) {
                if (s.getWidth() * 3 != s.getHeight() * 4 || s.getWidth() > 1280) continue;
                if (best == null || Math.abs(s.getWidth() - 640) < Math.abs(best.getWidth() - 640)) best = s;
            }
            if (best == null) best = map.getOutputSizes(SurfaceTexture.class)[0];
            prev = best;
            st.setDefaultBufferSize(best.getWidth(), best.getHeight());
            fit();
            thread = new HandlerThread("facecam"); thread.start();
            bg = new Handler(thread.getLooper());
            final Surface surface = new Surface(st);
            cm.openCamera(id, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice c) {
                    if (closed) { c.close(); return; }
                    dev = c;
                    try {
                        final CaptureRequest.Builder rb = c.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
                        rb.addTarget(surface);
                        c.createCaptureSession(Collections.singletonList(surface), new CameraCaptureSession.StateCallback() {
                            @Override public void onConfigured(CameraCaptureSession s) {
                                session = s;
                                try { s.setRepeatingRequest(rb.build(), null, bg); } catch (Exception e) { }
                            }
                            @Override public void onConfigureFailed(CameraCaptureSession s) { }
                        }, bg);
                    } catch (Exception e) { }
                }
                @Override public void onDisconnected(CameraDevice c) { c.close(); }
                @Override public void onError(CameraDevice c, int err) { c.close(); }
            }, bg);
        } catch (SecurityException e) {
        } catch (Exception e) { }
    }

    // fill the square without stretching, and stay upright when the phone turns
    void fit() {
        if (tv == null || prev == null) return;
        float s = sizePx, c = s / 2f;
        int rot = wm.getDefaultDisplay().getRotation();
        float a = Math.min(prev.getWidth(), prev.getHeight()) / (float) Math.max(prev.getWidth(), prev.getHeight());
        Matrix m = new Matrix();
        m.setScale(1f, 1f / a, c, c); // the picture comes in tall: crop its top and bottom
        if (rot == Surface.ROTATION_90 || rot == Surface.ROTATION_270) m.postRotate(90 * (rot - 2), c, c);
        else if (rot == Surface.ROTATION_180) m.postRotate(180, c, c);
        tv.setTransform(m);
    }

    void close() {
        closed = true;
        try { if (session != null) session.close(); } catch (Exception e) { }
        try { if (dev != null) dev.close(); } catch (Exception e) { }
        if (thread != null) thread.quitSafely();
        if (box != null) { try { wm.removeView(box); } catch (Exception e) { } box = null; }
    }
}
