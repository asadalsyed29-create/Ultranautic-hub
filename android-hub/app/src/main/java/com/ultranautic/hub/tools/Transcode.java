package com.ultranautic.hub.tools;

import android.content.Context;
import android.graphics.SurfaceTexture;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.view.Surface;

import java.io.File;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

// Re-encodes a video smaller: decoder -> OpenGL (resizes) -> H.264 encoder. The sound is copied as it is.
public class Transcode {
    interface Prog { void on(float f) throws Exception; }

    // shortSide: 0 = keep; fps: 0 = keep; bitsPerPixel ~0.05-0.15
    static void run(Context c, Uri u, File out, int shortSide, int fpsWanted, double bitsPerPixel, boolean keepSound, Prog p) throws Exception {
        MediaExtractor vex = new MediaExtractor();
        vex.setDataSource(c, u, null);
        int vt = -1;
        for (int i = 0; i < vex.getTrackCount(); i++) { String m = vex.getTrackFormat(i).getString(MediaFormat.KEY_MIME); if (m != null && m.startsWith("video/")) { vt = i; break; } }
        if (vt < 0) { vex.release(); throw new Exception("no video in this file"); }
        MediaFormat vf = vex.getTrackFormat(vt);
        vex.selectTrack(vt);
        int sw = vf.getInteger(MediaFormat.KEY_WIDTH), sh = vf.getInteger(MediaFormat.KEY_HEIGHT);
        int rotation = vf.containsKey(MediaFormat.KEY_ROTATION) ? vf.getInteger(MediaFormat.KEY_ROTATION) : 0;
        long dur = vf.containsKey(MediaFormat.KEY_DURATION) ? vf.getLong(MediaFormat.KEY_DURATION) : 0;
        int srcFps = vf.containsKey(MediaFormat.KEY_FRAME_RATE) ? vf.getInteger(MediaFormat.KEY_FRAME_RATE) : 30;
        int fps = fpsWanted > 0 ? Math.min(fpsWanted, srcFps) : srcFps;
        double k = shortSide > 0 ? Math.min(1.0, shortSide / (double) Math.min(sw, sh)) : 1.0;
        int w = ((int) Math.round(sw * k)) & ~15, h = ((int) Math.round(sh * k)) & ~15;
        if (w < 16) w = 16; if (h < 16) h = 16;

        MediaFormat ef = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h);
        ef.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
        ef.setInteger(MediaFormat.KEY_BIT_RATE, Math.max(300_000, (int) (w * (long) h * fps * bitsPerPixel)));
        ef.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
        ef.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 2);
        MediaCodec enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC);
        enc.configure(ef, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        Surface encSurface = enc.createInputSurface();
        enc.start();

        Gl gl = new Gl(encSurface);
        final Object lock = new Object();
        final boolean[] ready = {false};
        SurfaceTexture st = new SurfaceTexture(gl.tex);
        android.os.HandlerThread ht = new android.os.HandlerThread("frames"); ht.start();
        st.setOnFrameAvailableListener(s -> { synchronized (lock) { ready[0] = true; lock.notifyAll(); } }, new android.os.Handler(ht.getLooper()));
        Surface decSurface = new Surface(st);
        MediaCodec dec = MediaCodec.createDecoderByType(vf.getString(MediaFormat.KEY_MIME));
        dec.configure(vf, decSurface, null, 0);
        dec.start();

        MediaMuxer mux = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        mux.setOrientationHint(rotation);
        MediaExtractor aex = null; int at = -1, muxAudio = -1;
        if (keepSound) {
            aex = new MediaExtractor();
            aex.setDataSource(c, u, null);
            for (int i = 0; i < aex.getTrackCount(); i++) { String m = aex.getTrackFormat(i).getString(MediaFormat.KEY_MIME); if (m != null && m.startsWith("audio/")) { at = i; break; } }
            if (at >= 0) { try { aex.selectTrack(at); muxAudio = mux.addTrack(aex.getTrackFormat(at)); } catch (Exception e) { muxAudio = -1; } }
        }
        int muxVideo = -1; boolean muxStarted = false;
        MediaCodec.BufferInfo di = new MediaCodec.BufferInfo(), ei = new MediaCodec.BufferInfo();
        boolean inDone = false, decDone = false, encDone = false;
        long nextPts = 0, step = 1_000_000L / fps;
        try {
            while (!encDone) {
                if (!inDone) {
                    int i = dec.dequeueInputBuffer(5000);
                    if (i >= 0) {
                        int n = vex.readSampleData(dec.getInputBuffer(i), 0);
                        if (n < 0) { dec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); inDone = true; }
                        else { dec.queueInputBuffer(i, 0, n, vex.getSampleTime(), 0); vex.advance(); }
                    }
                }
                if (!decDone) {
                    int o = dec.dequeueOutputBuffer(di, 5000);
                    if (o >= 0) {
                        boolean eos = (di.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
                        boolean draw = di.size > 0 && di.presentationTimeUs >= nextPts - 2000;
                        dec.releaseOutputBuffer(o, draw);
                        if (draw) {
                            synchronized (lock) { long t0 = System.currentTimeMillis(); while (!ready[0] && System.currentTimeMillis() - t0 < 2500) lock.wait(500); ready[0] = false; }
                            st.updateTexImage();
                            gl.draw(st, w, h);
                            EGLExt.eglPresentationTimeANDROID(gl.dpy, gl.surf, di.presentationTimeUs * 1000);
                            EGL14.eglSwapBuffers(gl.dpy, gl.surf);
                            nextPts = di.presentationTimeUs + step;
                            if (p != null && dur > 0) p.on(di.presentationTimeUs / (float) dur * 0.95f);
                        }
                        if (eos) { enc.signalEndOfInputStream(); decDone = true; }
                    }
                }
                while (true) {
                    int o = enc.dequeueOutputBuffer(ei, decDone ? 10_000 : 0);
                    if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { muxVideo = mux.addTrack(enc.getOutputFormat()); mux.start(); muxStarted = true; continue; }
                    if (o < 0) break;
                    if ((ei.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && ei.size > 0 && muxStarted) {
                        ByteBuffer b = enc.getOutputBuffer(o); b.position(ei.offset); b.limit(ei.offset + ei.size);
                        mux.writeSampleData(muxVideo, b, ei);
                    }
                    enc.releaseOutputBuffer(o, false);
                    if ((ei.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) { encDone = true; break; }
                }
            }
            if (!muxStarted) throw new Exception("nothing came out");
            if (muxAudio >= 0) {
                ByteBuffer buf = ByteBuffer.allocate(1 << 20);
                MediaCodec.BufferInfo ai = new MediaCodec.BufferInfo();
                while (true) {
                    int n = aex.readSampleData(buf, 0);
                    if (n < 0) break;
                    ai.set(0, n, aex.getSampleTime(), (aex.getSampleFlags() & MediaExtractor.SAMPLE_FLAG_SYNC) != 0 ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0);
                    mux.writeSampleData(muxAudio, buf, ai);
                    aex.advance();
                }
            }
            mux.stop();
            if (p != null) p.on(1);
        } finally {
            try { dec.stop(); } catch (Exception e) { } dec.release();
            try { enc.stop(); } catch (Exception e) { } enc.release();
            try { mux.release(); } catch (Exception e) { }
            vex.release(); if (aex != null) aex.release();
            gl.release(); st.release(); decSurface.release(); encSurface.release(); ht.quitSafely();
        }
    }

    // a GL context that draws the decoder's picture into the encoder's surface
    static class Gl {
        EGLDisplay dpy; EGLContext ctx; EGLSurface surf; int prog, tex, aPos, aTex, uMvp, uTex;
        final FloatBuffer quad;
        final float[] m = new float[16];
        Gl(Surface s) {
            dpy = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
            int[] v = new int[2];
            EGL14.eglInitialize(dpy, v, 0, v, 1);
            int[] attr = {EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, 0x3142, 1, EGL14.EGL_NONE};
            EGLConfig[] cf = new EGLConfig[1]; int[] n = new int[1];
            EGL14.eglChooseConfig(dpy, attr, 0, cf, 0, 1, n, 0);
            ctx = EGL14.eglCreateContext(dpy, cf[0], EGL14.EGL_NO_CONTEXT, new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE}, 0);
            surf = EGL14.eglCreateWindowSurface(dpy, cf[0], s, new int[]{EGL14.EGL_NONE}, 0);
            EGL14.eglMakeCurrent(dpy, surf, surf, ctx);
            String vs = "attribute vec4 aPos; attribute vec4 aTex; uniform mat4 uTex; varying vec2 vTex; void main(){ gl_Position = aPos; vTex = (uTex * aTex).xy; }";
            String fs = "#extension GL_OES_EGL_image_external : require\nprecision mediump float; varying vec2 vTex; uniform samplerExternalOES s; void main(){ gl_FragColor = texture2D(s, vTex); }";
            prog = GLES20.glCreateProgram();
            GLES20.glAttachShader(prog, shader(GLES20.GL_VERTEX_SHADER, vs));
            GLES20.glAttachShader(prog, shader(GLES20.GL_FRAGMENT_SHADER, fs));
            GLES20.glLinkProgram(prog);
            aPos = GLES20.glGetAttribLocation(prog, "aPos"); aTex = GLES20.glGetAttribLocation(prog, "aTex"); uTex = GLES20.glGetUniformLocation(prog, "uTex");
            int[] t = new int[1];
            GLES20.glGenTextures(1, t, 0); tex = t[0];
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, tex);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE);
            float[] q = {-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1};
            quad = ByteBuffer.allocateDirect(q.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
            quad.put(q).position(0);
        }
        static int shader(int type, String src) { int s = GLES20.glCreateShader(type); GLES20.glShaderSource(s, src); GLES20.glCompileShader(s); return s; }
        void draw(SurfaceTexture st, int w, int h) {
            st.getTransformMatrix(m);
            GLES20.glViewport(0, 0, w, h);
            GLES20.glUseProgram(prog);
            GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, tex);
            GLES20.glUniformMatrix4fv(uTex, 1, false, m, 0);
            quad.position(0); GLES20.glVertexAttribPointer(aPos, 2, GLES20.GL_FLOAT, false, 16, quad); GLES20.glEnableVertexAttribArray(aPos);
            quad.position(2); GLES20.glVertexAttribPointer(aTex, 2, GLES20.GL_FLOAT, false, 16, quad); GLES20.glEnableVertexAttribArray(aTex);
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        }
        // part of the picture (u0..u1, v0..v1, v counted from the bottom) into part of the output
        void drawRegion(SurfaceTexture st, int ow, int oh, int vx, int vy, int vw, int vh, float u0, float v0, float u1, float v1) {
            st.getTransformMatrix(m);
            GLES20.glViewport(0, 0, ow, oh);
            GLES20.glClearColor(0, 0, 0, 1);
            GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT);
            GLES20.glViewport(vx, vy, vw, vh);
            float[] q = {-1, -1, u0, v0, 1, -1, u1, v0, -1, 1, u0, v1, 1, 1, u1, v1};
            FloatBuffer b = ByteBuffer.allocateDirect(64).order(ByteOrder.nativeOrder()).asFloatBuffer();
            b.put(q).position(0);
            GLES20.glUseProgram(prog);
            GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, tex);
            GLES20.glUniformMatrix4fv(uTex, 1, false, m, 0);
            b.position(0); GLES20.glVertexAttribPointer(aPos, 2, GLES20.GL_FLOAT, false, 16, b); GLES20.glEnableVertexAttribArray(aPos);
            b.position(2); GLES20.glVertexAttribPointer(aTex, 2, GLES20.GL_FLOAT, false, 16, b); GLES20.glEnableVertexAttribArray(aTex);
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        }
        void release() {
            EGL14.eglMakeCurrent(dpy, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
            EGL14.eglDestroySurface(dpy, surf); EGL14.eglDestroyContext(dpy, ctx); EGL14.eglTerminate(dpy);
        }
    }
}
