package com.ultranautic.hub.tools;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.database.Cursor;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

// Plain building blocks shared by every screen: text, buttons, choice rows, and saving into the phone's folders.
public class UI {
    static final int BG = MainActivity.BG, PANEL = MainActivity.PANEL, LINE = MainActivity.LINE, TX = MainActivity.TX, DIM = MainActivity.DIM, ACC = MainActivity.ACC, ACC2 = MainActivity.ACC2;

    static int dp(Context c, float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics()); }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("tools", Context.MODE_PRIVATE); }

    static GradientDrawable border(int fill, int line) { GradientDrawable g = new GradientDrawable(); g.setColor(fill); g.setStroke(2, line); return g; }

    static TextView text(Context c, String s, float size, int color, boolean bold) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(size); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    static Button button(Context c, String s, boolean primary) {
        Button b = new Button(c);
        b.setText(s); b.setAllCaps(false); b.setTextSize(15); b.setStateListAnimator(null);
        b.setTextColor(primary ? ACC2 : TX);
        b.setBackground(primary ? border(ACC, ACC) : border(0, LINE));
        b.setPadding(dp(c, 14), 0, dp(c, 14), 0);
        b.setMinHeight(dp(c, 44)); b.setMinimumHeight(dp(c, 44));
        return b;
    }

    // a screen: top bar with Back and a title, then a scrolling column
    static LinearLayout page(Activity a, String title) {
        a.getWindow().setStatusBarColor(BG);
        a.getWindow().setNavigationBarColor(BG);
        LinearLayout outer = new LinearLayout(a);
        outer.setOrientation(LinearLayout.VERTICAL);
        outer.setBackgroundColor(BG);
        LinearLayout top = new LinearLayout(a);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(a, 8), dp(a, 6), dp(a, 16), dp(a, 6));
        Button back = button(a, "Back", false);
        back.setOnClickListener(v -> a.finish());
        top.addView(back);
        TextView t = text(a, title, 18, TX, true);
        t.setPadding(dp(a, 12), 0, 0, 0);
        top.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        outer.addView(top);
        View line = new View(a); line.setBackgroundColor(LINE);
        outer.addView(line, new LinearLayout.LayoutParams(-1, 2));
        ScrollView sc = new ScrollView(a);
        LinearLayout col = new LinearLayout(a);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(a, 16), dp(a, 8), dp(a, 16), dp(a, 24));
        sc.addView(col);
        outer.addView(sc, new LinearLayout.LayoutParams(-1, 0, 1));
        a.setContentView(outer);
        return col;
    }

    static LinearLayout box(Context c) {
        LinearLayout b = new LinearLayout(c);
        b.setOrientation(LinearLayout.VERTICAL);
        b.setPadding(dp(c, 16), dp(c, 12), dp(c, 16), dp(c, 14));
        b.setBackground(border(PANEL, LINE));
        return b;
    }

    static void add(LinearLayout parent, View v, int topDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(parent.getContext(), topDp);
        parent.addView(v, lp);
    }

    interface Pick { void on(int i); }

    // "Label   [A][B][C]": one of a few choices, remembered under key
    static View choice(Context c, String label, String key, String[] names, int def, Pick cb) {
        LinearLayout wrap = new LinearLayout(c);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.addView(text(c, label, 14, DIM, false));
        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(c);
        hs.setHorizontalScrollBarEnabled(false);
        LinearLayout seg = new LinearLayout(c);
        seg.setBackground(border(0, LINE));
        seg.setPadding(1, 1, 1, 1);
        Button[] bs = new Button[names.length];
        int cur = key == null ? def : prefs(c).getInt(key, def);
        for (int i = 0; i < names.length; i++) {
            final int k = i;
            Button b = new Button(c);
            b.setText(names[i]); b.setAllCaps(false); b.setTextSize(14); b.setStateListAnimator(null);
            b.setPadding(dp(c, 12), 0, dp(c, 12), 0);
            b.setMinWidth(dp(c, 56)); b.setMinimumWidth(dp(c, 56));
            b.setOnClickListener(v -> {
                if (key != null) prefs(c).edit().putInt(key, k).apply();
                for (int j = 0; j < bs.length; j++) paintSeg(bs[j], j == k);
                if (cb != null) cb.on(k);
            });
            seg.addView(b, new LinearLayout.LayoutParams(-2, dp(c, 40)));
            bs[i] = b;
            paintSeg(b, i == cur);
        }
        hs.addView(seg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.topMargin = dp(c, 4);
        wrap.addView(hs, lp);
        LinearLayout.LayoutParams wp = new LinearLayout.LayoutParams(-1, -2);
        wrap.setLayoutParams(wp);
        wrap.setPadding(0, dp(c, 10), 0, 0);
        return wrap;
    }
    static void paintSeg(Button b, boolean on) { b.setBackgroundColor(on ? ACC : 0); b.setTextColor(on ? ACC2 : TX); }

    // on/off row
    static View toggle(Context c, String label, String key, boolean def, android.widget.CompoundButton.OnCheckedChangeListener cb) {
        LinearLayout r = new LinearLayout(c);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(0, dp(c, 8), 0, 0);
        r.addView(text(c, label, 15, TX, false), new LinearLayout.LayoutParams(0, -2, 1));
        android.widget.Switch s = new android.widget.Switch(c);
        s.setChecked(prefs(c).getBoolean(key, def));
        s.setOnCheckedChangeListener((v, on) -> { prefs(c).edit().putBoolean(key, on).apply(); if (cb != null) cb.onCheckedChanged(v, on); });
        r.addView(s);
        return r;
    }

    static ProgressBar progress(Context c) {
        ProgressBar p = new ProgressBar(c, null, android.R.attr.progressBarStyleHorizontal);
        p.setMax(1000);
        p.setVisibility(View.GONE);
        return p;
    }

    static String stamp() { return new SimpleDateFormat("yyyy-MM-dd_HH-mm-ss", Locale.US).format(new Date()); }

    static String nameOf(Context c, Uri u) {
        try (Cursor cu = c.getContentResolver().query(u, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cu != null && cu.moveToFirst()) return cu.getString(0);
        } catch (Exception e) { }
        String s = u.getLastPathSegment();
        return s == null ? "file" : s;
    }

    // kinds of place: "Movies/UltraNautic", "Music/UltraNautic", "Pictures/UltraNautic", "Download/UltraNautic"
    static Uri collectionFor(String folder) {
        if (folder.startsWith("Movies")) return MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        if (folder.startsWith("Music")) return MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        if (folder.startsWith("Pictures")) return MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        return MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
    }

    static Uri saveFile(Context c, File f, String folder, String name, String mime) throws Exception {
        ContentResolver cr = c.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = cr.insert(collectionFor(folder), v);
        try (InputStream in = new FileInputStream(f); OutputStream out = cr.openOutputStream(u)) {
            byte[] b = new byte[1 << 16]; int k;
            while ((k = in.read(b)) > 0) out.write(b, 0, k);
        } catch (Exception e) { cr.delete(u, null, null); throw e; }
        ContentValues d = new ContentValues(); d.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(u, d, null, null);
        f.delete();
        return u;
    }

    static Uri saveBitmap(Context c, Bitmap bm, String folder, String name, Bitmap.CompressFormat fmt, int quality) throws Exception {
        ContentResolver cr = c.getContentResolver();
        ContentValues v = new ContentValues();
        String mime = fmt == Bitmap.CompressFormat.PNG ? "image/png" : fmt == Bitmap.CompressFormat.JPEG ? "image/jpeg" : "image/webp";
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, folder);
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri u = cr.insert(collectionFor(folder), v);
        try (OutputStream out = cr.openOutputStream(u)) { bm.compress(fmt, quality, out); }
        catch (Exception e) { cr.delete(u, null, null); throw e; }
        ContentValues d = new ContentValues(); d.put(MediaStore.MediaColumns.IS_PENDING, 0);
        cr.update(u, d, null, null);
        return u;
    }

    static void open(Activity a, Uri u, String mime) {
        try { Intent i = new Intent(Intent.ACTION_VIEW); i.setDataAndType(u, mime); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); a.startActivity(i); }
        catch (Exception e) { android.widget.Toast.makeText(a, "No app can open this", android.widget.Toast.LENGTH_SHORT).show(); }
    }

    static Bitmap.CompressFormat webp() { return android.os.Build.VERSION.SDK_INT >= 30 ? Bitmap.CompressFormat.WEBP_LOSSY : Bitmap.CompressFormat.WEBP; }
}
