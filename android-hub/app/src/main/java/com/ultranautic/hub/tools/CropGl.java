package com.ultranautic.hub.tools;

import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLExt;
import android.os.Handler;
import android.os.HandlerThread;
import android.view.Surface;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

// Leaves the top bar and/or navigation bar out of the video: the screen goes into a texture and only the part
// without the bars is drawn into the video encoder.
public class CropGl {
    final HandlerThread thread = new HandlerThread("crop");
    final Handler h;
    final int vw, vh, ow, oh;
    Transcode.Gl gl;
    SurfaceTexture st;
    Surface surface;          // the screen is mirrored into this
    volatile float[] crop;    // left, top, right, bottom in screen-copy pixels

    CropGl(final Surface encoder, int vw, int vh, int ow, int oh, float[] crop) throws Exception {
        this.vw = vw; this.vh = vh; this.ow = ow; this.oh = oh; this.crop = crop;
        thread.start();
        h = new Handler(thread.getLooper());
        final CountDownLatch l = new CountDownLatch(1);
        h.post(() -> {
            try {
                gl = new Transcode.Gl(encoder);
                st = new SurfaceTexture(gl.tex);
                st.setDefaultBufferSize(vw, vh);
                st.setOnFrameAvailableListener(s -> frame(), h);
                surface = new Surface(st);
            } catch (Throwable e) { }
            l.countDown();
        });
        l.await(3, TimeUnit.SECONDS);
        if (surface == null) { thread.quitSafely(); throw new Exception("could not set up cropping"); }
    }

    void frame() {
        try {
            st.updateTexImage();
            float[] c = crop;
            float cw = c[2] - c[0], ch = c[3] - c[1];
            if (cw <= 0 || ch <= 0) return;
            float k = Math.min(ow / cw, oh / ch); // after turning the phone the part may have another shape: fit it
            int w = Math.round(cw * k), hh = Math.round(ch * k);
            gl.drawRegion(st, ow, oh, (ow - w) / 2, (oh - hh) / 2, w, hh, c[0] / vw, 1 - c[3] / vh, c[2] / vw, 1 - c[1] / vh);
            EGLExt.eglPresentationTimeANDROID(gl.dpy, gl.surf, st.getTimestamp());
            EGL14.eglSwapBuffers(gl.dpy, gl.surf);
        } catch (Throwable e) { }
    }

    void release() {
        final CountDownLatch l = new CountDownLatch(1);
        h.post(() -> {
            try { st.setOnFrameAvailableListener(null); gl.release(); st.release(); surface.release(); } catch (Throwable e) { }
            l.countDown();
        });
        try { l.await(2, TimeUnit.SECONDS); } catch (InterruptedException e) { }
        thread.quitSafely();
    }
}
