package com.ultranautic.hub.tools;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Locale;

// Colour picker: touch any spot of a picture to get its colour as HEX, RGB and HSL. Also lists the picture's main colours.
public class ColorActivity extends ToolActivity {
    Bitmap bm;
    Spot spot;
    View swatch;
    TextView hex, rgb, hsl;
    LinearLayout mainColors;
    int color = 0xff3fd6c0;

    String title() { return "Colour picker"; }
    String goName() { return "Copy HEX"; }

    void build() {
        UI.add(col, pickRow("Pick a picture", "image/*", false), 8);
        spot = new Spot(this);
        spot.setBackgroundColor(0xff000000);
        LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(-1, UI.dp(this, 300));
        sl.topMargin = UI.dp(this, 12);
        col.addView(spot, sl);
        LinearLayout b = UI.box(this);
        LinearLayout r = new LinearLayout(this);
        swatch = new View(this);
        r.addView(swatch, new LinearLayout.LayoutParams(UI.dp(this, 72), UI.dp(this, 72)));
        LinearLayout t = new LinearLayout(this);
        t.setOrientation(LinearLayout.VERTICAL);
        t.setPadding(UI.dp(this, 14), 0, 0, 0);
        hex = UI.text(this, "", 18, UI.TX, true); rgb = UI.text(this, "", 14, UI.DIM, false); hsl = UI.text(this, "", 14, UI.DIM, false);
        t.addView(hex); t.addView(rgb); t.addView(hsl);
        r.addView(t);
        b.addView(r);
        LinearLayout copies = new LinearLayout(this);
        Button cr = UI.button(this, "Copy RGB", false), ch = UI.button(this, "Copy HSL", false);
        cr.setOnClickListener(v -> copy(rgb.getText().toString()));
        ch.setOnClickListener(v -> copy(hsl.getText().toString()));
        copies.addView(cr);
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-2, -2); cl.leftMargin = UI.dp(this, 8);
        copies.addView(ch, cl);
        UI.add(b, copies, 10);
        b.addView(UI.text(this, "Main colours (tap one)", 14, UI.DIM, false));
        mainColors = new LinearLayout(this);
        UI.add(b, mainColors, 6);
        UI.add(col, b, 12);
        setColor(color);
    }

    void onPicked() {
        work("Opening the picture...", () -> {
            Bitmap b = ImageActivity.load(this, picked.get(0), 2048);
            Bitmap small = Bitmap.createScaledBitmap(b, Math.max(1, b.getWidth() / 8), Math.max(1, b.getHeight() / 8), true);
            int[] px = new int[small.getWidth() * small.getHeight()];
            small.getPixels(px, 0, small.getWidth(), 0, 0, small.getWidth(), small.getHeight());
            ArrayList<int[]> s = new ArrayList<>(); s.add(px);
            int[] pal = Gif.palette(s, 8);
            runOnUiThread(() -> {
                bm = b; spot.px = -1; spot.invalidate();
                mainColors.removeAllViews();
                for (int c : pal) {
                    final int cc = 0xff000000 | c;
                    View v = new View(this);
                    v.setBackground(UI.border(cc, UI.LINE));
                    v.setOnClickListener(x -> setColor(cc));
                    LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(0, UI.dp(this, 40), 1);
                    l.rightMargin = UI.dp(this, 4);
                    mainColors.addView(v, l);
                }
                status.setText("Touch the picture to pick a colour.");
            });
        });
    }

    void setColor(int c) {
        color = c;
        swatch.setBackground(UI.border(c, UI.LINE));
        int r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255;
        hex.setText(String.format(Locale.US, "#%02X%02X%02X", r, g, b));
        rgb.setText(String.format(Locale.US, "rgb(%d, %d, %d)", r, g, b));
        float[] hs = new float[3];
        android.graphics.Color.colorToHSV(c, hs);
        double rf = r / 255.0, gf = g / 255.0, bf = b / 255.0, mx = Math.max(rf, Math.max(gf, bf)), mn = Math.min(rf, Math.min(gf, bf));
        double l = (mx + mn) / 2, s = mx == mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1));
        hsl.setText(String.format(Locale.US, "hsl(%d, %d%%, %d%%)", Math.round(hs[0]) % 360, Math.round(s * 100), Math.round(l * 100)));
    }

    void copy(String s) {
        ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("colour", s));
        status.setText("Copied " + s);
    }

    void start() { copy(hex.getText().toString()); }

    class Spot extends View {
        final Paint p = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);
        final RectF dst = new RectF();
        float px = -1, py = -1;
        Spot(Context c) { super(c); }
        @Override protected void onDraw(Canvas c) {
            if (bm == null) return;
            float k = Math.min(getWidth() / (float) bm.getWidth(), getHeight() / (float) bm.getHeight());
            float w = bm.getWidth() * k, h = bm.getHeight() * k;
            dst.set((getWidth() - w) / 2, (getHeight() - h) / 2, (getWidth() + w) / 2, (getHeight() + h) / 2);
            c.drawBitmap(bm, null, dst, p);
            if (px >= 0) {
                float d = getResources().getDisplayMetrics().density;
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(4 * d); p.setColor(0xff000000); c.drawCircle(px, py, 14 * d, p);
                p.setStrokeWidth(2 * d); p.setColor(0xffffffff); c.drawCircle(px, py, 14 * d, p);
                p.setStyle(Paint.Style.FILL);
            }
        }
        @Override public boolean onTouchEvent(MotionEvent e) {
            if (bm == null || dst.width() <= 0) return false;
            getParent().requestDisallowInterceptTouchEvent(true);
            px = Math.max(dst.left, Math.min(dst.right - 1, e.getX()));
            py = Math.max(dst.top, Math.min(dst.bottom - 1, e.getY()));
            int x = (int) ((px - dst.left) / dst.width() * bm.getWidth()), y = (int) ((py - dst.top) / dst.height() * bm.getHeight());
            setColor(bm.getPixel(Math.min(bm.getWidth() - 1, x), Math.min(bm.getHeight() - 1, y)) | 0xff000000);
            invalidate();
            return true;
        }
    }
}
