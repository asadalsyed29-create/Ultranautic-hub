package com.ultranautic.hub.tools;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.util.Size;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Locale;

// Gallery: screen recordings (Movies/UltraNautic), sound recordings (Music/UltraNautic) and pictures (Pictures/UltraNautic), newest first.
public class Gallery extends FrameLayout {
    static class Item { Uri uri; String name, mime; long dur, size, date; boolean audio, image; Bitmap thumb; }

    final MainActivity act;
    final ArrayList<Item> items = new ArrayList<>();
    final ListView list;
    final TextView empty;
    final Handler main = new Handler(Looper.getMainLooper());
    final Adapter adapter = new Adapter();
    int gen = 0;

    int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    public Gallery(MainActivity a) {
        super(a);
        act = a;
        list = new ListView(a);
        list.setDivider(new android.graphics.drawable.ColorDrawable(MainActivity.LINE));
        list.setDividerHeight(2);
        list.setAdapter(adapter);
        list.setOnItemClickListener((p, v, i, id) -> {
            Item it = items.get(i);
            if (it.image) { UI.open(a, it.uri, it.mime == null ? "image/*" : it.mime); return; }
            Intent o = new Intent(a, PlayerActivity.class);
            o.setData(it.uri);
            o.putExtra("name", it.name);
            o.putExtra("audio", it.audio);
            a.startActivity(o);
        });
        addView(list, new LayoutParams(-1, -1));
        empty = new TextView(a);
        empty.setText("Your screen recordings, sound recordings and pictures show here.");
        empty.setTextColor(MainActivity.DIM);
        empty.setTextSize(15);
        empty.setGravity(Gravity.CENTER);
        empty.setPadding(dp(24), dp(24), dp(24), dp(24));
        addView(empty, new LayoutParams(-1, -1));
    }

    void load() {
        final int g = ++gen;
        new Thread(() -> {
            ArrayList<Item> got = new ArrayList<>();
            ContentResolver cr = getContext().getContentResolver();
            query(cr, MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), "Movies/UltraNautic%", false, got);
            query(cr, MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), "Music/UltraNautic%", true, got);
            int before = got.size();
            query(cr, MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), "Pictures/UltraNautic%", false, got);
            for (int k = before; k < got.size(); k++) got.get(k).image = true;
            Collections.sort(got, (x, y) -> Long.compare(y.date, x.date));
            main.post(() -> {
                if (g != gen) return;
                items.clear(); items.addAll(got);
                empty.setVisibility(items.isEmpty() ? VISIBLE : GONE);
                adapter.notifyDataSetChanged();
            });
            for (Item it : got) {
                if (it.audio || g != gen) continue;
                try { it.thumb = cr.loadThumbnail(it.uri, new Size(320, 180), null); main.post(adapter::notifyDataSetChanged); } catch (Exception e) { }
            }
        }).start();
    }

    static void query(ContentResolver cr, Uri coll, String path, boolean audio, ArrayList<Item> out) {
        String[] cols = {MediaStore.MediaColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.DURATION, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_ADDED, MediaStore.MediaColumns.MIME_TYPE};
        try (Cursor c = cr.query(coll, cols, MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?", new String[]{path}, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                Item it = new Item();
                it.uri = ContentUris.withAppendedId(coll, c.getLong(0));
                it.name = c.getString(1);
                it.dur = c.getLong(2);
                it.size = c.getLong(3);
                it.date = c.getLong(4);
                it.audio = audio;
                it.mime = c.getString(5);
                out.add(it);
            }
        } catch (Exception e) { }
    }

    static String time(long ms) { long s = ms / 1000; return s >= 3600 ? String.format(Locale.US, "%d:%02d:%02d", s / 3600, s / 60 % 60, s % 60) : String.format(Locale.US, "%d:%02d", s / 60, s % 60); }
    static String size(long b) { return b >= 1 << 30 ? String.format(Locale.US, "%.1f GB", b / 1073741824.0) : b >= 1 << 20 ? String.format(Locale.US, "%.1f MB", b / 1048576.0) : String.format(Locale.US, "%d KB", Math.max(1, b / 1024)); }

    class Adapter extends BaseAdapter {
        public int getCount() { return items.size(); }
        public Object getItem(int i) { return items.get(i); }
        public long getItemId(int i) { return i; }
        public View getView(int i, View v, ViewGroup parent) {
            LinearLayout row;
            if (v == null) {
                row = new LinearLayout(getContext());
                row.setGravity(Gravity.CENTER_VERTICAL);
                row.setPadding(dp(16), dp(10), dp(16), dp(10));
                FrameLayout box = new FrameLayout(getContext());
                box.setBackgroundColor(0xff000000);
                ImageView img = new ImageView(getContext());
                img.setScaleType(ImageView.ScaleType.CENTER_CROP);
                box.addView(img, new FrameLayout.LayoutParams(-1, -1));
                TextView kind = new TextView(getContext());
                kind.setTextColor(MainActivity.DIM); kind.setTextSize(13); kind.setGravity(Gravity.CENTER);
                box.addView(kind, new FrameLayout.LayoutParams(-1, -1));
                row.addView(box, new LinearLayout.LayoutParams(dp(112), dp(63)));
                LinearLayout txt = new LinearLayout(getContext());
                txt.setOrientation(LinearLayout.VERTICAL);
                txt.setPadding(dp(14), 0, 0, 0);
                TextView n = new TextView(getContext()); n.setTextColor(MainActivity.TX); n.setTextSize(15); n.setTypeface(Typeface.DEFAULT_BOLD); n.setSingleLine(true);
                TextView d = new TextView(getContext()); d.setTextColor(MainActivity.DIM); d.setTextSize(13);
                txt.addView(n); txt.addView(d);
                row.addView(txt, new LinearLayout.LayoutParams(0, -2, 1));
                row.setTag(new Object[]{img, kind, n, d});
            } else row = (LinearLayout) v;
            Object[] t = (Object[]) row.getTag();
            Item it = items.get(i);
            ((ImageView) t[0]).setImageBitmap(it.thumb);
            ((TextView) t[1]).setText(it.audio ? "Audio" : it.thumb != null ? "" : it.image ? "Picture" : "Video");
            ((TextView) t[2]).setText(it.name);
            ((TextView) t[3]).setText(it.image ? ("image/gif".equals(it.mime) ? "GIF" : "Picture") + " · " + size(it.size) : (it.audio ? "Audio" : "Video") + " · " + time(it.dur) + " · " + size(it.size));
            return row;
        }
    }
}
