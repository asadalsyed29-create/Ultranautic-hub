package com.ultranautic.hub.tools;

import android.content.Context;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;

import java.io.File;
import java.io.RandomAccessFile;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;

// Getting the sound out of a video: copy it as it is (AAC -> M4A), or decode it to plain PCM (for WAV, or to re-encode).
public class AudioX {
    interface Prog { void on(float f) throws Exception; }
    interface Pcm { void format(int rate, int ch) throws Exception; void write(byte[] b, int n) throws Exception; }

    static int audioTrack(MediaExtractor ex) {
        for (int i = 0; i < ex.getTrackCount(); i++) {
            String m = ex.getTrackFormat(i).getString(MediaFormat.KEY_MIME);
            if (m != null && m.startsWith("audio/")) return i;
        }
        return -1;
    }

    // true if it was AAC and was copied without re-encoding
    static boolean copyAac(Context c, Uri u, long aUs, long bUs, File out, Prog p) throws Exception {
        MediaExtractor ex = new MediaExtractor();
        ex.setDataSource(c, u, null);
        MediaMuxer mux = null;
        try {
            int t = audioTrack(ex);
            if (t < 0) throw new Exception("this video has no sound");
            MediaFormat f = ex.getTrackFormat(t);
            if (!MediaFormat.MIMETYPE_AUDIO_AAC.equals(f.getString(MediaFormat.KEY_MIME))) return false;
            ex.selectTrack(t);
            mux = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            int mt = mux.addTrack(f);
            mux.start();
            ex.seekTo(aUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            ByteBuffer buf = ByteBuffer.allocate(1 << 20);
            MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
            long first = -1; boolean any = false;
            while (true) {
                int n = ex.readSampleData(buf, 0);
                if (n < 0) break;
                long ts = ex.getSampleTime();
                if (ts > bUs) break;
                if (ts >= aUs - 30_000) {
                    if (first < 0) first = ts;
                    info.set(0, n, ts - first, MediaCodec.BUFFER_FLAG_KEY_FRAME);
                    mux.writeSampleData(mt, buf, info);
                    any = true;
                }
                if (p != null) p.on((ts - aUs) / (float) Math.max(1, bUs - aUs));
                ex.advance();
            }
            mux.stop();
            if (!any) throw new Exception("no sound in that part");
            return true;
        } finally {
            ex.release();
            if (mux != null) try { mux.release(); } catch (Exception e) { }
        }
    }

    static void decode(Context c, Uri u, long aUs, long bUs, Pcm sink, Prog p) throws Exception {
        MediaExtractor ex = new MediaExtractor();
        ex.setDataSource(c, u, null);
        MediaCodec dec = null;
        try {
            int t = audioTrack(ex);
            if (t < 0) throw new Exception("this video has no sound");
            MediaFormat f = ex.getTrackFormat(t);
            ex.selectTrack(t);
            ex.seekTo(aUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            dec = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME));
            dec.configure(f, null, null, 0);
            dec.start();
            MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
            boolean inDone = false, told = false;
            byte[] tmp = new byte[0];
            while (true) {
                if (!inDone) {
                    int i = dec.dequeueInputBuffer(10_000);
                    if (i >= 0) {
                        ByteBuffer ib = dec.getInputBuffer(i);
                        int n = ex.readSampleData(ib, 0);
                        long ts = ex.getSampleTime();
                        if (n < 0 || ts > bUs + 100_000) { dec.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); inDone = true; }
                        else { dec.queueInputBuffer(i, 0, n, ts, 0); ex.advance(); }
                    }
                }
                int o = dec.dequeueOutputBuffer(info, 10_000);
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    MediaFormat of = dec.getOutputFormat();
                    sink.format(of.getInteger(MediaFormat.KEY_SAMPLE_RATE), of.getInteger(MediaFormat.KEY_CHANNEL_COUNT));
                    told = true;
                    continue;
                }
                if (o < 0) continue;
                if (!told) { MediaFormat of = dec.getOutputFormat(); sink.format(of.getInteger(MediaFormat.KEY_SAMPLE_RATE), of.getInteger(MediaFormat.KEY_CHANNEL_COUNT)); told = true; }
                boolean eos = (info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
                if (info.size > 0 && info.presentationTimeUs >= aUs && info.presentationTimeUs <= bUs) {
                    ByteBuffer ob = dec.getOutputBuffer(o);
                    ob.position(info.offset); ob.limit(info.offset + info.size);
                    if (tmp.length < info.size) tmp = new byte[info.size];
                    ob.get(tmp, 0, info.size);
                    sink.write(tmp, info.size);
                }
                dec.releaseOutputBuffer(o, false);
                if (p != null) p.on((info.presentationTimeUs - aUs) / (float) Math.max(1, bUs - aUs));
                if (eos || info.presentationTimeUs > bUs) break;
            }
        } finally {
            ex.release();
            if (dec != null) try { dec.stop(); dec.release(); } catch (Exception e) { }
        }
    }

    // plain 16-bit WAV
    static class Wav implements Pcm {
        final RandomAccessFile f; int rate, ch; long bytes = 0;
        Wav(File out) throws Exception { out.delete(); f = new RandomAccessFile(out, "rw"); f.write(new byte[44]); }
        public void format(int r, int c) { rate = r; ch = c; }
        public void write(byte[] b, int n) throws Exception { f.write(b, 0, n); bytes += n; }
        void close() throws Exception {
            ByteBuffer h = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
            h.put("RIFF".getBytes("US-ASCII")).putInt((int) (36 + bytes)).put("WAVE".getBytes("US-ASCII"));
            h.put("fmt ".getBytes("US-ASCII")).putInt(16).putShort((short) 1).putShort((short) ch).putInt(rate).putInt(rate * ch * 2).putShort((short) (ch * 2)).putShort((short) 16);
            h.put("data".getBytes("US-ASCII")).putInt((int) bytes);
            f.seek(0); f.write(h.array()); f.close();
        }
    }

    // PCM -> AAC in an M4A
    static class Aac implements Pcm {
        final File out; final int kbps;
        MediaCodec enc; MediaMuxer mux; int track = -1, ch = 2, rate = 44100; long frames = 0; boolean started = false;
        final MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        Aac(File out, int kbps) { this.out = out; this.kbps = kbps; }
        public void format(int r, int c) throws Exception {
            if (enc != null) return;
            rate = r; ch = Math.min(2, c); srcCh = c;
            MediaFormat f = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, rate, ch);
            f.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
            f.setInteger(MediaFormat.KEY_BIT_RATE, kbps * 1000);
            f.setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, 1 << 16);
            enc = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
            enc.configure(f, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            enc.start();
            mux = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        }
        int srcCh = 2;
        public void write(byte[] b, int n) throws Exception {
            if (srcCh > 2) { // keep the first two channels
                int fr = n / (srcCh * 2), k = 0;
                for (int i = 0; i < fr; i++) for (int j = 0; j < 4; j++) b[k++] = b[i * srcCh * 2 + j];
                n = fr * 4;
            }
            int off = 0;
            while (off < n) {
                int i = enc.dequeueInputBuffer(10_000);
                if (i >= 0) {
                    ByteBuffer ib = enc.getInputBuffer(i); ib.clear();
                    int k = Math.min(ib.remaining(), n - off) / (ch * 2) * (ch * 2);
                    if (k <= 0) k = Math.min(ib.remaining(), n - off);
                    ib.put(b, off, k);
                    enc.queueInputBuffer(i, 0, k, frames * 1_000_000L / rate, 0);
                    frames += k / (ch * 2); off += k;
                }
                drain(false);
            }
        }
        void drain(boolean end) throws Exception {
            while (true) {
                int o = enc.dequeueOutputBuffer(info, end ? 10_000 : 0);
                if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { track = mux.addTrack(enc.getOutputFormat()); mux.start(); started = true; continue; }
                if (o < 0) { if (end && o == MediaCodec.INFO_TRY_AGAIN_LATER) continue; return; }
                boolean eos = (info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0;
                if ((info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0 && info.size > 0 && started) {
                    ByteBuffer ob = enc.getOutputBuffer(o); ob.position(info.offset); ob.limit(info.offset + info.size);
                    mux.writeSampleData(track, ob, info);
                }
                enc.releaseOutputBuffer(o, false);
                if (eos) return;
            }
        }
        void close() throws Exception {
            if (enc == null) throw new Exception("no sound");
            int i;
            while ((i = enc.dequeueInputBuffer(10_000)) < 0) drain(false);
            enc.queueInputBuffer(i, 0, 0, frames * 1_000_000L / rate, MediaCodec.BUFFER_FLAG_END_OF_STREAM);
            drain(true);
            enc.stop(); enc.release();
            if (started) mux.stop();
            mux.release();
        }
    }
}
