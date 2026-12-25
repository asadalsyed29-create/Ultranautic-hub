package com.ultranautic.hub.tools;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.net.Uri;

// Image converter: one or many pictures -> PNG / JPG / WEBP, resized, turned or flipped.
public class ImageActivity extends ToolActivity {
    static final String[] FORMATS = {"JPG", "PNG", "WEBP"};
    static final String[] SIZES = {"Same", "75%", "50%", "25%", "1920 px", "1280 px", "720 px"};
    static final int[] QUALITY = {100, 90, 80, 60, 40};

    String title() { return "Image converter"; }
    String goName() { return "Convert"; }

    void build() {
        UI.add(col, pickRow("Pick pictures", "image/*", true), 8);
        android.widget.LinearLayout b = UI.box(this);
        b.addView(UI.choice(this, "Change to", "img.fmt", FORMATS, 0, null));
        b.addView(UI.choice(this, "Size (px = longest side)", "img.size", SIZES, 0, null));
        b.addView(UI.choice(this, "Quality (JPG and WEBP)", "img.q", new String[]{"100", "90", "80", "60", "40"}, 1, null));
        b.addView(UI.choice(this, "Turn", "img.rot", new String[]{"No", "90° right", "180°", "90° left"}, 0, null));
        b.addView(UI.choice(this, "Flip", "img.flip", new String[]{"No", "Left-right", "Up-down"}, 0, null));
        UI.add(col, b, 12);
    }

    static Bitmap load(android.content.Context c, Uri u, int maxSide) throws Exception {
        ImageDecoder.Source src = ImageDecoder.createSource(c.getContentResolver(), u);
        return ImageDecoder.decodeBitmap(src, (dec, info, s) -> {
            dec.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            int w = info.getSize().getWidth(), h = info.getSize().getHeight();
            if (maxSide > 0 && Math.max(w, h) > maxSide) {
                double k = maxSide / (double) Math.max(w, h);
                dec.setTargetSize(Math.max(1, (int) Math.round(w * k)), Math.max(1, (int) Math.round(h * k)));
            }
        });
    }

    void start() {
        if (!need()) return;
        final android.content.SharedPreferences p = UI.prefs(this);
        final int fmt = p.getInt("img.fmt", 0), size = p.getInt("img.size", 0), q = QUALITY[p.getInt("img.q", 1)];
        final int rot = p.getInt("img.rot", 0), flip = p.getInt("img.flip", 0);
        final java.util.ArrayList<Uri> list = new java.util.ArrayList<>(picked);
        work("Converting...", () -> {
            Uri last = null;
            String mime = fmt == 0 ? "image/jpeg" : fmt == 1 ? "image/png" : "image/webp";
            for (int i = 0; i < list.size(); i++) {
                check();
                Uri u = list.get(i);
                int maxSide = size == 4 ? 1920 : size == 5 ? 1280 : size == 6 ? 720 : 0;
                Bitmap bm = load(this, u, maxSide);
                double scale = size == 1 ? 0.75 : size == 2 ? 0.5 : size == 3 ? 0.25 : 1;
                Matrix m = new Matrix();
                m.postScale((float) scale * (flip == 1 ? -1 : 1), (float) scale * (flip == 2 ? -1 : 1));
                m.postRotate(rot * 90);
                if (!m.isIdentity()) bm = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
                if (fmt == 0) { // JPG has no see-through parts: put white behind them
                    Bitmap o = Bitmap.createBitmap(bm.getWidth(), bm.getHeight(), Bitmap.Config.ARGB_8888);
                    Canvas c = new Canvas(o); c.drawColor(0xffffffff); c.drawBitmap(bm, 0, 0, new Paint(Paint.FILTER_BITMAP_FLAG));
                    bm = o;
                }
                Bitmap.CompressFormat cf = fmt == 0 ? Bitmap.CompressFormat.JPEG : fmt == 1 ? Bitmap.CompressFormat.PNG : UI.webp();
                String ext = fmt == 0 ? ".jpg" : fmt == 1 ? ".png" : ".webp";
                last = UI.saveBitmap(this, bm, "Pictures/UltraNautic", baseName(u) + "_converted" + ext, cf, q);
                progress((i + 1f) / list.size());
            }
            done((list.size() == 1 ? "Saved" : "Saved " + list.size() + " pictures") + " to Pictures/UltraNautic", last, mime);
        });
    }
}
