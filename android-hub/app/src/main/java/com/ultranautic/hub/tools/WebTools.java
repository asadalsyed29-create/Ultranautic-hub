package com.ultranautic.hub.tools;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.media.MediaMetadataRetriever;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Size;
import android.webkit.WebResourceResponse;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedOutputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Consumer;

// The tools inside the hub's own Tools tab: the page (hub/tools.js) draws every tool, and what a web page can't do
// is done here, through window.NauticApp: the screen recorder (MediaProjection), the Gallery of recordings, and the
// heavy video jobs (compress, video to GIF, video to sound, trim). Results go back to the page as HubTools.on*(…) calls.
// Files are shown in the page from /__app/pick/<token>, /__app/media/<v|a|i>/<id> and /__app/thumb/<v|i>/<id>.
public class WebTools {
    public static final int REQ_PICK = 41, REQ_CAPTURE = 42, REQ_PERMS = 43, REQ_DELETE = 44;
    final Activity a;
    final Consumer<String> js;
    final HashMap<String, Uri> picks = new HashMap<>();
    final HashMap<String, boolean[]> cancels = new HashMap<>();
    boolean pendingRec;

    public WebTools(Activity a, Consumer<String> js) { this.a = a; this.js = js; }

    SharedPreferences prefs() { return UI.prefs(a); }
    static String q(String s) { return JSONObject.quote(s == null ? "" : s); }
    void call(String fn, String args) { js.accept("window.HubTools&&HubTools." + fn + "&&HubTools." + fn + "(" + args + ")"); }

    // ---------- picking a file for a native job ----------
    public void pick(String accept, boolean multiple) {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(accept == null || accept.isEmpty() ? "*/*" : accept);
        if (multiple) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { a.startActivityForResult(i, REQ_PICK); } catch (Exception e) { call("onPick", "[]"); }
    }

    // ---------- the screen recorder ----------
    static final String[] INT_KEYS = {"countdown", "autoStop", "res", "fps", "quality", "burst", "burstGap", "shakeHard", "camSize", "camShape"};
    static final String[] BOOL_KEYS = {"mic", "shotBtn", "penBtn", "shake", "cropTop", "cropNav", "faceCam"};
    public String recPrefs() {
        try {
            SharedPreferences p = prefs();
            JSONObject o = new JSONObject();
            o.put("mode", p.getString("mode", "both"));
            for (String k : INT_KEYS) o.put(k, p.getInt(k, k.equals("burstGap") || k.equals("shakeHard") || k.equals("camSize") ? 1 : 0));
            for (String k : BOOL_KEYS) o.put(k, p.getBoolean(k, k.equals("mic") || k.equals("shake")));
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
    public void recSet(String key, String val) {
        SharedPreferences.Editor e = prefs().edit();
        if ("mode".equals(key)) { if (val.equals("video") || val.equals("audio") || val.equals("both") || val.equals("shots")) e.putString("mode", val); }
        else for (String k : BOOL_KEYS) if (k.equals(key)) e.putBoolean(k, "1".equals(val) || "true".equals(val));
        for (String k : INT_KEYS) if (k.equals(key)) try { e.putInt(k, Integer.parseInt(val)); } catch (Exception x) { }
        e.apply();
    }
    public String recState() {
        try {
            JSONObject o = new JSONObject();
            o.put("running", RecorderService.running);
            o.put("shots", RecorderService.shotsNow);
            o.put("last", RecorderService.lastSaved == null ? "" : RecorderService.lastSaved);
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }
    public void recStop() { RecorderService.stop(a); }
    public void recOpenOverlay() { try { a.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + a.getPackageName()))); } catch (Exception e) { } }
    public void recOpenXiaomi() {
        prefs().edit().putBoolean("miuiDone", true).apply();
        Intent m = new Intent("miui.intent.action.APP_PERM_EDITOR");
        m.putExtra("extra_pkgname", a.getPackageName());
        try { a.startActivity(m); } catch (Exception e) { try { a.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.getPackageName()))); } catch (Exception x) { } }
    }
    public void recOpenDevOptions() {
        try { a.startActivity(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)); }
        catch (Exception e) { try { a.startActivity(new Intent(Settings.ACTION_DEVICE_INFO_SETTINGS)); } catch (Exception x) { } }
    }
    // start: permissions, then "Display over other apps" if the countdown/pen/face cam need it, then Android's "Start recording?"
    public void recStart() {
        if (RecorderService.running) return;
        pendingRec = true;
        SharedPreferences p = prefs();
        String mode = p.getString("mode", "both");
        ArrayList<String> need = new ArrayList<>();
        if (!mode.equals("video") && !mode.equals("shots") && a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.RECORD_AUDIO);
        if (p.getBoolean("faceCam", false) && a.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33 && a.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && !p.getBoolean("askedNotif", false)) { need.add(Manifest.permission.POST_NOTIFICATIONS); p.edit().putBoolean("askedNotif", true).apply(); }
        if (!need.isEmpty()) { a.requestPermissions(need.toArray(new String[0]), REQ_PERMS); return; }
        afterPerms();
    }
    void afterPerms() {
        SharedPreferences p = prefs();
        String mode = p.getString("mode", "both");
        if (!mode.equals("video") && !mode.equals("shots") && a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { pendingRec = false; call("onRecAsk", q("mic")); return; }
        if (p.getBoolean("faceCam", false) && a.checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) p.edit().putBoolean("faceCam", false).apply();
        boolean overlays = p.getBoolean("penBtn", false) || p.getBoolean("faceCam", false) || p.getInt("countdown", 0) > 0;
        if (overlays && !Settings.canDrawOverlays(a)) { pendingRec = false; call("onRecAsk", q("overlay")); return; }
        if (overlays && MainActivity.xiaomi() && !p.getBoolean("miuiDone", false)) { pendingRec = false; call("onRecAsk", q("xiaomi")); return; }
        MediaProjectionManager mpm = (MediaProjectionManager) a.getSystemService(Activity.MEDIA_PROJECTION_SERVICE);
        try { a.startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE); } catch (Exception e) { pendingRec = false; }
    }
    public boolean onPermissions(int code) {
        if (code != REQ_PERMS) return false;
        if (pendingRec) afterPerms();
        return true;
    }
    void startRecorder(int res, Intent data) {
        SharedPreferences p = prefs();
        Intent s = new Intent(a, RecorderService.class);
        s.setAction(RecorderService.START);
        s.putExtra("code", res);
        s.putExtra("data", data);
        s.putExtra("mode", p.getString("mode", "both"));
        s.putExtra("mic", p.getBoolean("mic", true));
        s.putExtra("countdown", MainActivity.COUNTDOWNS[Math.min(3, p.getInt("countdown", 0))]);
        s.putExtra("autoStop", MainActivity.AUTOSTOPS[Math.min(5, p.getInt("autoStop", 0))]);
        s.putExtra("res", p.getInt("res", 0));
        s.putExtra("fps", p.getInt("fps", 0));
        s.putExtra("quality", p.getInt("quality", 0));
        s.putExtra("shotBtn", p.getBoolean("shotBtn", false));
        s.putExtra("burst", MainActivity.BURSTS[Math.min(3, p.getInt("burst", 0))]);
        s.putExtra("burstGap", MainActivity.GAPS[Math.min(2, p.getInt("burstGap", 1))]);
        s.putExtra("penBtn", p.getBoolean("penBtn", false));
        s.putExtra("shake", p.getBoolean("shake", true));
        s.putExtra("shakeG", new float[]{2.0f, 2.6f, 3.3f}[Math.min(2, p.getInt("shakeHard", 1))]);
        s.putExtra("cropTop", p.getBoolean("cropTop", false));
        s.putExtra("cropNav", p.getBoolean("cropNav", false));
        s.putExtra("faceCam", p.getBoolean("faceCam", false));
        s.putExtra("camSize", p.getInt("camSize", 1));
        s.putExtra("camRound", p.getInt("camShape", 0) == 0);
        RecorderService.lastSaved = null;
        a.startForegroundService(s);
    }

    // ---------- results from Android's screens ----------
    public boolean onResult(int code, int res, Intent data) {
        if (code == REQ_CAPTURE) {
            pendingRec = false;
            if (res == Activity.RESULT_OK && data != null) startRecorder(res, data);
            call("onRecState", recState());
            return true;
        }
        if (code == REQ_DELETE) { call("onGallery", "0"); return true; }
        if (code != REQ_PICK) return false;
        ArrayList<Uri> got = new ArrayList<>();
        if (res == Activity.RESULT_OK && data != null) {
            if (data.getClipData() != null) for (int i = 0; i < data.getClipData().getItemCount(); i++) got.add(data.getClipData().getItemAt(i).getUri());
            else if (data.getData() != null) got.add(data.getData());
        }
        new Thread(() -> {
            JSONArray arr = new JSONArray();
            for (Uri u : got) {
                try {
                    String t = Long.toHexString(Double.doubleToLongBits(Math.random())) + Long.toHexString(System.nanoTime());
                    picks.put(t, u);
                    JSONObject o = new JSONObject();
                    o.put("t", t);
                    o.put("name", UI.nameOf(a, u));
                    String mime = a.getContentResolver().getType(u);
                    o.put("mime", mime == null ? "" : mime);
                    long size = -1;
                    try (Cursor c = a.getContentResolver().query(u, new String[]{OpenableColumns.SIZE}, null, null, null)) { if (c != null && c.moveToFirst() && !c.isNull(0)) size = c.getLong(0); } catch (Exception e) { }
                    o.put("size", size);
                    o.put("dur", mime != null && (mime.startsWith("video") || mime.startsWith("audio")) ? VideoInfo.duration(a, u) : 0);
                    arr.put(o);
                } catch (Exception e) { }
            }
            call("onPick", arr.toString());
        }).start();
        return true;
    }

    // ---------- heavy jobs ----------
    interface Job { void run(AudioX.Prog p) throws Exception; }
    public void cancel(String job) { boolean[] c = cancels.get(job); if (c != null) c[0] = true; }
    void work(String job, Job w) {
        boolean[] stop = {false};
        cancels.put(job, stop);
        new Thread(() -> {
            long[] last = {0};
            AudioX.Prog p = f -> {
                if (stop[0]) throw new Exception("stopped");
                long now = System.currentTimeMillis();
                if (now - last[0] > 200) { last[0] = now; call("onProg", q(job) + "," + f); }
            };
            try { w.run(p); }
            catch (Throwable e) { call("onDone", q(job) + ",false," + q(stop[0] ? "Stopped." : "That didn't work: " + e.getMessage())); }
            finally { cancels.remove(job); }
        }).start();
    }
    void done(String job, String msg) { call("onDone", q(job) + ",true," + q(msg)); }
    static String base(String n) { int d = n.lastIndexOf('.'); return d > 0 ? n.substring(0, d) : n; }

    public void compress(String job, String token, int size, int fps, int q, boolean sound) {
        Uri src = picks.get(token);
        if (src == null) { call("onDone", q(job) + ",false," + q("Pick the video again.")); return; }
        work(job, p -> {
            long before = -1;
            try (Cursor c = a.getContentResolver().query(src, new String[]{OpenableColumns.SIZE}, null, null, null)) { if (c != null && c.moveToFirst() && !c.isNull(0)) before = c.getLong(0); } catch (Exception e) { }
            File f = new File(a.getCacheDir(), "web-out.mp4");
            f.delete();
            Transcode.run(a, src, f, CompressActivity.SIZES[Math.max(0, Math.min(3, size))], CompressActivity.FPS[Math.max(0, Math.min(2, fps))], CompressActivity.AMOUNT[Math.max(0, Math.min(2, q))], sound, p::on);
            long after = f.length();
            UI.saveFile(a, f, "Movies/UltraNautic", base(UI.nameOf(a, src)) + "_small.mp4", "video/mp4");
            done(job, "Saved to Movies/UltraNautic. " + (before > 0 ? "Was " + Gallery.size(before) + ", now " + Gallery.size(after) + "." : "Now " + Gallery.size(after) + "."));
        });
    }

    public void sound(String job, String token, long aMs, long bMs, boolean wav) {
        Uri src = picks.get(token);
        if (src == null) { call("onDone", q(job) + ",false," + q("Pick the video again.")); return; }
        work(job, p -> {
            long aUs = aMs * 1000, bUs = bMs <= aMs ? Long.MAX_VALUE : bMs * 1000;
            String b = base(UI.nameOf(a, src));
            File f = new File(a.getCacheDir(), wav ? "web-out.wav" : "web-out.m4a");
            f.delete();
            if (!wav) {
                if (!AudioX.copyAac(a, src, aUs, bUs, f, p)) {
                    AudioX.Aac enc = new AudioX.Aac(f, 192);
                    AudioX.decode(a, src, aUs, bUs, enc, p);
                    enc.close();
                }
                UI.saveFile(a, f, "Music/UltraNautic", b + "_sound.m4a", "audio/mp4");
            } else {
                AudioX.Wav w = new AudioX.Wav(f);
                try { AudioX.decode(a, src, aUs, bUs, w, p); } finally { w.close(); }
                UI.saveFile(a, f, "Music/UltraNautic", b + "_sound.wav", "audio/wav");
            }
            done(job, "Saved to Music/UltraNautic");
        });
    }

    public void gif(String job, String token, long aMs, long bMs, int width, int fps, double speed, int colors, boolean dither, int loops) {
        Uri src = picks.get(token);
        if (src == null) { call("onDone", q(job) + ",false," + q("Pick the video again.")); return; }
        work(job, p -> {
            long b = Math.max(bMs, aMs + 100);
            MediaMetadataRetriever r = new MediaMetadataRetriever();
            r.setDataSource(a, src);
            File f = new File(a.getCacheDir(), "web-out.gif");
            try {
                double step = 1000.0 / fps * speed;
                int frames = (int) Math.max(1, Math.floor((b - aMs) / step));
                int delayCs = Math.max(2, (int) Math.round(100.0 / fps));
                Bitmap first = VideoInfo.frame(r, aMs, width);
                if (first == null) throw new Exception("this video can't be read");
                int w = first.getWidth() & ~1, h = first.getHeight() & ~1;
                ArrayList<int[]> samples = new ArrayList<>();
                int ns = Math.min(8, frames);
                for (int i = 0; i < ns; i++) {
                    Bitmap s = i == 0 ? first : VideoInfo.frame(r, aMs + (long) ((b - aMs) * i / (double) ns), width);
                    if (s != null) samples.add(GifActivity.pixels(s, w, h));
                }
                try (BufferedOutputStream o = new BufferedOutputStream(new FileOutputStream(f), 1 << 16)) {
                    Gif g = new Gif(o, w, h, loops);
                    g.setPalette(Gif.palette(samples, colors));
                    samples.clear();
                    for (int i = 0; i < frames; i++) {
                        Bitmap fr = i == 0 ? first : VideoInfo.frame(r, aMs + (long) (i * step), width);
                        if (fr == null) continue;
                        g.addFrame(GifActivity.pixels(fr, w, h), delayCs, dither);
                        p.on((i + 1f) / frames);
                    }
                    g.finish();
                }
                long size = f.length();
                UI.saveFile(a, f, "Pictures/UltraNautic", "GIF_" + UI.stamp() + ".gif", "image/gif");
                done(job, "Saved to Pictures/UltraNautic (" + w + "x" + h + ", " + frames + " frames, " + Gallery.size(size) + ")");
            } finally { r.release(); }
        });
    }

    // ---------- the Gallery ----------
    static Uri coll(String k) {
        return "a".equals(k) ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
             : "i".equals(k) ? MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY)
             : MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
    }
    static String folder(String k) { return "a".equals(k) ? "Music/UltraNautic" : "i".equals(k) ? "Pictures/UltraNautic" : "Movies/UltraNautic"; }
    // only the hub's own folders can be read through the page
    Uri mine(String k, String id) {
        try {
            Uri u = ContentUris.withAppendedId(coll(k), Long.parseLong(id));
            try (Cursor c = a.getContentResolver().query(u, new String[]{MediaStore.MediaColumns.RELATIVE_PATH}, null, null, null)) {
                if (c != null && c.moveToFirst() && c.getString(0) != null && c.getString(0).startsWith(folder(k))) return u;
            }
        } catch (Exception e) { }
        return null;
    }
    public String galleryList() {
        ArrayList<Gallery.Item> got = new ArrayList<>();
        ContentResolver cr = a.getContentResolver();
        Gallery.query(cr, coll("v"), "Movies/UltraNautic%", false, got);
        Gallery.query(cr, coll("a"), "Music/UltraNautic%", true, got);
        int before = got.size();
        Gallery.query(cr, coll("i"), "Pictures/UltraNautic%", false, got);
        for (int k = before; k < got.size(); k++) got.get(k).image = true;
        Collections.sort(got, (x, y) -> Long.compare(y.date, x.date));
        JSONArray arr = new JSONArray();
        for (Gallery.Item it : got) {
            try {
                JSONObject o = new JSONObject();
                o.put("k", it.audio ? "a" : it.image ? "i" : "v");
                o.put("id", String.valueOf(ContentUris.parseId(it.uri)));
                o.put("name", it.name); o.put("mime", it.mime == null ? "" : it.mime);
                o.put("dur", it.dur); o.put("size", it.size); o.put("date", it.date);
                arr.put(o);
            } catch (Exception e) { }
        }
        return arr.toString();
    }
    public void mediaShare(String k, String id) {
        Uri u = mine(k, id); if (u == null) return;
        String mime = a.getContentResolver().getType(u);
        Intent s = new Intent(Intent.ACTION_SEND);
        s.setType(mime == null ? "*/*" : mime);
        s.putExtra(Intent.EXTRA_STREAM, u);
        s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        a.runOnUiThread(() -> { try { a.startActivity(Intent.createChooser(s, null)); } catch (Exception e) { } });
    }
    public void mediaDelete(String k, String id) {
        Uri u = mine(k, id); if (u == null) return;
        try { if (a.getContentResolver().delete(u, null, null) > 0) { call("onGallery", "0"); return; } } catch (Exception e) { }
        // made by the old Tools app (or another app): Android asks "Allow UltraNautic Hub to delete this?"
        try {
            PendingIntent pi = MediaStore.createDeleteRequest(a.getContentResolver(), Collections.singletonList(u));
            a.runOnUiThread(() -> { try { a.startIntentSenderForResult(pi.getIntentSender(), REQ_DELETE, null, 0, 0, 0); } catch (Exception e) { } });
        } catch (Exception e) { }
    }
    public void mediaTrim(String job, String k, String id, long aMs, long bMs, boolean keep) {
        Uri u = mine(k, id);
        if (u == null || "i".equals(k)) { call("onDone", q(job) + ",false," + q("This can't be trimmed.")); return; }
        work(job, p -> {
            File f = Trim.cut(a, u, aMs * 1000, bMs * 1000, keep);
            String where = Trim.save(a, f, UI.nameOf(a, u), "a".equals(k));
            done(job, "Saved a trimmed copy to " + where);
        });
    }

    // ---------- files for the page ----------
    public WebResourceResponse serve(Uri url, Map<String, String> headers) {
        String path = url.getPath();
        if (path == null) return null;
        try {
            Uri src = null; boolean thumb = false; String k = "v";
            String[] s = path.split("/");
            if (path.startsWith("/__app/pick/") && s.length >= 4) src = picks.get(s[3]);
            else if (path.startsWith("/__app/media/") && s.length >= 5) { k = s[3]; src = mine(k, s[4]); }
            else if (path.startsWith("/__app/thumb/") && s.length >= 5) { k = s[3]; src = mine(k, s[4]); thumb = true; }
            else return null;
            HashMap<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-store");
            if (src == null) return new WebResourceResponse("text/plain", null, 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
            ContentResolver cr = a.getContentResolver();
            if (thumb) {
                Bitmap b = cr.loadThumbnail(src, new Size(320, 180), null);
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                b.compress(Bitmap.CompressFormat.JPEG, 82, o);
                return new WebResourceResponse("image/jpeg", null, 200, "OK", h, new ByteArrayInputStream(o.toByteArray()));
            }
            String mime = cr.getType(src);
            if (mime == null) mime = "application/octet-stream";
            long len = -1;
            try (android.content.res.AssetFileDescriptor fd = cr.openAssetFileDescriptor(src, "r")) { if (fd != null) len = fd.getLength(); } catch (Exception e) { }
            h.put("Accept-Ranges", "bytes");
            String range = null;
            if (headers != null) for (Map.Entry<String, String> e : headers.entrySet()) if ("range".equalsIgnoreCase(e.getKey())) range = e.getValue();
            InputStream in = cr.openInputStream(src);
            if (range != null && range.startsWith("bytes=") && len > 0) {
                String[] r = range.substring(6).split(",")[0].split("-", -1);
                long start, end;
                if (r[0].isEmpty()) { start = Math.max(0, len - Long.parseLong(r[1])); end = len - 1; }
                else { start = Long.parseLong(r[0]); end = r.length > 1 && !r[1].isEmpty() ? Math.min(len - 1, Long.parseLong(r[1])) : len - 1; }
                if (start >= len) { in.close(); h.put("Content-Range", "bytes */" + len); return new WebResourceResponse(mime, null, 416, "Range Not Satisfiable", h, new ByteArrayInputStream(new byte[0])); }
                long skip = start; while (skip > 0) { long n = in.skip(skip); if (n <= 0) break; skip -= n; }
                h.put("Content-Range", "bytes " + start + "-" + end + "/" + len);
                h.put("Content-Length", String.valueOf(end - start + 1));
                return new WebResourceResponse(mime, null, 206, "Partial Content", h, new Limit(in, end - start + 1));
            }
            if (len > 0) h.put("Content-Length", String.valueOf(len));
            return new WebResourceResponse(mime, null, 200, "OK", h, in);
        } catch (Exception e) { return null; }
    }
    static class Limit extends FilterInputStream {
        long left;
        Limit(InputStream in, long n) { super(in); left = n; }
        @Override public int read() throws IOException { if (left <= 0) return -1; int b = super.read(); if (b >= 0) left--; return b; }
        @Override public int read(byte[] b, int o, int n) throws IOException { if (left <= 0) return -1; int k = super.read(b, o, (int) Math.min(n, left)); if (k > 0) left -= k; return k; }
    }
}
