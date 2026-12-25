package com.ultranautic.hub.tools;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;

import java.util.ArrayList;

// Draw on screen while recording: a see-through layer over everything, plus a small bar with colours, sizes, Undo, Clear.
// When the pen is off the drawing stays on screen and touches go through to the apps below.
public class Pen {
    static final int[] COLORS = {0xffe53935, 0xfffdd835, 0xff43a047, 0xff1e88e5, 0xffffffff, 0xff000000};
    static final float[] SIZES = {3, 6, 12};

    final Context ctx;
    final WindowManager wm;
    final Runnable onTop;
    final float d;
    boolean drawing = false;
    int color = COLORS[0];
    float width;
    int sizeIdx = 1;
    final ArrayList<Path> paths = new ArrayList<>();
    final ArrayList<Paint> paints = new ArrayList<>();
    Layer layer;
    WindowManager.LayoutParams layerLp;
    LinearLayout bar;
    boolean barHidden = false;

    Pen(Context c, WindowManager wm, Runnable onTop) {
        ctx = c; this.wm = wm; this.onTop = onTop;
        d = c.getResources().getDisplayMetrics().density;
        width = SIZES[sizeIdx] * d;
    }

    class Layer extends View {
        Path cur;
        Layer(Context c) { super(c); }
        @Override protected void onDraw(Canvas c) { for (int i = 0; i < paths.size(); i++) c.drawPath(paths.get(i), paints.get(i)); }
        @Override public boolean onTouchEvent(MotionEvent e) {
            if (!drawing) return false;
            float x = e.getX(), y = e.getY();
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    cur = new Path(); cur.moveTo(x, y); cur.lineTo(x + 0.1f, y);
                    Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                    p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
                    p.setColor(color); p.setStrokeWidth(width);
                    paths.add(cur); paints.add(p);
                    break;
                case MotionEvent.ACTION_MOVE:
                    if (cur != null) { for (int h = 0; h < e.getHistorySize(); h++) cur.lineTo(e.getHistoricalX(h), e.getHistoricalY(h)); cur.lineTo(x, y); }
                    break;
                case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: cur = null; break;
            }
            invalidate();
            return true;
        }
    }

    void setDrawing(boolean on) {
        drawing = on;
        if (layer == null) {
            layer = new Layer(ctx);
            layerLp = new WindowManager.LayoutParams(-1, -1, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT);
            layerLp.gravity = Gravity.TOP | Gravity.START;
            try { wm.addView(layer, layerLp); } catch (Exception e) { layer = null; return; }
        }
        // Android only lets touches pass through a full-screen layer that is at most 80% see-through
        if (on) { layerLp.flags &= ~WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; layerLp.alpha = 1f; }
        else { layerLp.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE; layerLp.alpha = 0.8f; }
        try { wm.updateViewLayout(layer, layerLp); } catch (Exception e) { }
        if (on) showBar(); else removeBar();
        if (!on && paths.isEmpty()) { try { wm.removeView(layer); } catch (Exception e) { } layer = null; }
        if (onTop != null) onTop.run();
    }

    Button small(String t) {
        Button b = new Button(ctx);
        b.setText(t); b.setAllCaps(false); b.setTextSize(13); b.setTextColor(UI.TX); b.setStateListAnimator(null);
        b.setBackground(UI.border(0xe6071a33, UI.LINE));
        b.setPadding((int) (8 * d), 0, (int) (8 * d), 0);
        b.setMinWidth(0); b.setMinimumWidth(0);
        return b;
    }

    void showBar() {
        if (bar != null) return;
        bar = new LinearLayout(ctx);
        bar.setBackground(UI.border(0xe6071a33, UI.LINE));
        bar.setPadding((int) (4 * d), (int) (4 * d), (int) (4 * d), (int) (4 * d));
        final View[] sw = new View[COLORS.length];
        for (int i = 0; i < COLORS.length; i++) {
            final int c = COLORS[i];
            View v = new View(ctx) {
                final Paint p = new Paint();
                @Override protected void onDraw(Canvas cv) {
                    p.setStyle(Paint.Style.FILL); p.setColor(c); cv.drawRect(4 * d, 4 * d, getWidth() - 4 * d, getHeight() - 4 * d, p);
                    if (color == c) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(2 * d); p.setColor(UI.ACC); cv.drawRect(d, d, getWidth() - d, getHeight() - d, p); }
                }
            };
            v.setOnClickListener(x -> { color = c; for (View o : sw) o.invalidate(); });
            sw[i] = v;
            bar.addView(v, new LinearLayout.LayoutParams((int) (36 * d), (int) (36 * d)));
        }
        final Button size = small(sizeName());
        size.setOnClickListener(x -> { sizeIdx = (sizeIdx + 1) % SIZES.length; width = SIZES[sizeIdx] * d; size.setText(sizeName()); });
        Button undo = small("Undo");
        undo.setOnClickListener(x -> { if (!paths.isEmpty()) { paths.remove(paths.size() - 1); paints.remove(paints.size() - 1); if (layer != null) layer.invalidate(); } });
        Button clear = small("Clear");
        clear.setOnClickListener(x -> { paths.clear(); paints.clear(); if (layer != null) layer.invalidate(); });
        Button done = small("Done");
        done.setOnClickListener(x -> setDrawing(false));
        for (Button b : new Button[]{size, undo, clear, done}) {
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, (int) (36 * d));
            lp.leftMargin = (int) (4 * d);
            bar.addView(b, lp);
        }
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(-2, -2, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS, PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        lp.y = (int) (32 * d);
        try { wm.addView(bar, lp); } catch (Exception e) { bar = null; }
        if (bar != null && barHidden) bar.setVisibility(View.INVISIBLE);
    }
    String sizeName() { return sizeIdx == 0 ? "Thin" : sizeIdx == 1 ? "Medium" : "Thick"; }

    void hideBar(boolean h) { barHidden = h; if (bar != null) bar.setVisibility(h ? View.INVISIBLE : View.VISIBLE); }
    void removeBar() { if (bar != null) { try { wm.removeView(bar); } catch (Exception e) { } bar = null; } }

    void remove() {
        removeBar();
        if (layer != null) { try { wm.removeView(layer); } catch (Exception e) { } layer = null; }
    }
}
