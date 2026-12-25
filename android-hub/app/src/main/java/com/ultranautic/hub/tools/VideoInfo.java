package com.ultranautic.hub.tools;

import android.content.Context;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.net.Uri;

// Small helpers for reading a picked video
public class VideoInfo {
    static long duration(Context c, Uri u) {
        MediaMetadataRetriever r = new MediaMetadataRetriever();
        try { r.setDataSource(c, u); String d = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION); return d == null ? 0 : Long.parseLong(d); }
        catch (Exception e) { return 0; }
        finally { try { r.release(); } catch (Exception e) { } }
    }

    // one frame, at most maxW wide (0 = full size), turned the right way up
    static Bitmap frame(MediaMetadataRetriever r, long ms, int maxW) {
        Bitmap b = maxW > 0
                ? r.getScaledFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST, maxW, maxW * 4)
                : r.getFrameAtTime(ms * 1000, MediaMetadataRetriever.OPTION_CLOSEST);
        return b;
    }
}
