package com.ultranautic.hub.tools;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.net.Uri;
import android.provider.MediaStore;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;

// Trimming without re-encoding: copies the wanted stretches straight into a new MP4/M4A.
// A video piece starts at the key frame just before the chosen start (recordings have one every second).
public class Trim {
    // keep = true: keep a..b.  keep = false: cut a..b out and join what's left.
    static File cut(Context c, Uri src, long aUs, long bUs, boolean keep) throws Exception {
        MediaExtractor ex = new MediaExtractor();
        ex.setDataSource(c, src, null);
        File out = new File(c.getCacheDir(), "trim.mp4");
        if (out.exists()) out.delete();
        MediaMuxer mx = new MediaMuxer(out.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
        int n = ex.getTrackCount();
        int[] map = new int[n];
        int maxBuf = 1 << 20;
        for (int i = 0; i < n; i++) {
            MediaFormat f = ex.getTrackFormat(i);
            String mime = f.getString(MediaFormat.KEY_MIME);
            map[i] = -1;
            if (mime == null || !(mime.startsWith("video/") || mime.startsWith("audio/"))) continue;
            map[i] = mx.addTrack(f);
            ex.selectTrack(i);
            if (f.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) maxBuf = Math.max(maxBuf, f.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE));
            if (mime.startsWith("video/") && f.containsKey(MediaFormat.KEY_ROTATION)) mx.setOrientationHint(f.getInteger(MediaFormat.KEY_ROTATION));
        }
        mx.start();
        long[][] parts = keep ? new long[][]{{aUs, bUs}} : new long[][]{{0, aUs}, {bUs, Long.MAX_VALUE}};
        ByteBuffer buf = ByteBuffer.allocate(maxBuf);
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        long offset = 0;
        long[] lastOut = new long[n];
        for (int i = 0; i < n; i++) lastOut[i] = -1;
        boolean wrote = false;
        for (long[] p : parts) {
            if (p[1] - p[0] < 50_000) continue;
            ex.seekTo(p[0], MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            long base = -1, end = -1;
            while (true) {
                int tr = ex.getSampleTrackIndex();
                if (tr < 0) break;
                long t = ex.getSampleTime();
                if (t > p[1]) break;
                if (base < 0) base = t;
                if (t >= base && map[tr] >= 0) {
                    int size = ex.readSampleData(buf, 0);
                    long pts = offset + (t - base);
                    if (size > 0 && pts > lastOut[tr]) {
                        info.set(0, size, pts, (ex.getSampleFlags() & MediaExtractor.SAMPLE_FLAG_SYNC) != 0 ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0);
                        mx.writeSampleData(map[tr], buf, info);
                        lastOut[tr] = pts;
                        wrote = true;
                        end = Math.max(end, t);
                    }
                }
                ex.advance();
            }
            if (base >= 0 && end >= base) offset += (end - base) + 33_000;
        }
        ex.release();
        if (!wrote) { mx.release(); out.delete(); throw new Exception("nothing left"); }
        mx.stop();
        mx.release();
        return out;
    }

    // the trimmed copy goes next to the original, with "trimmed" in its name
    static String save(Context c, File f, String name, boolean audio) throws Exception {
        String base = name.replaceAll("\\.(mp4|m4a)$", "");
        ContentResolver cr = c.getContentResolver();
        ContentValues v = new ContentValues();
        Uri coll;
        String folder = audio ? "Music/UltraNautic" : "Movies/UltraNautic";
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, base + "_trimmed" + (audio ? ".m4a" : ".mp4"));
        v.put(MediaStore.MediaColumns.MIME_TYPE, audio ? "audio/mp4" : "video/mp4");
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        coll = audio ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) : MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        Uri u = cr.insert(coll, v);
        try (InputStream in = new FileInputStream(f); OutputStream out = cr.openOutputStream(u)) {
            byte[] b = new byte[1 << 16]; int k;
            while ((k = in.read(b)) > 0) out.write(b, 0, k);
        } catch (Exception e) { cr.delete(u, null, null); throw e; }
        ContentValues done = new ContentValues();
        done.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(u, done, null, null);
        f.delete();
        return folder;
    }
}
