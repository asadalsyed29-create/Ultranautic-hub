package com.ultranautic.hub.tools;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.File;
import java.io.FileOutputStream;

// Pictures to PDF: one picture per page, in the order you set.
public class PdfActivity extends ToolActivity {
    LinearLayout order;

    String title() { return "Pictures to PDF"; }
    String goName() { return "Make PDF"; }

    void build() {
        UI.add(col, pickRow("Pick pictures", "image/*", true), 8);
        order = new LinearLayout(this);
        order.setOrientation(LinearLayout.VERTICAL);
        UI.add(col, order, 4);
        LinearLayout b = UI.box(this);
        b.addView(UI.choice(this, "Page size", "pdf.page", new String[]{"Fit the picture", "A4", "Letter"}, 1, null));
        b.addView(UI.choice(this, "Edge around the picture", "pdf.margin", new String[]{"None", "Small", "Big"}, 1, null));
        b.addView(UI.choice(this, "Picture quality", "pdf.q", new String[]{"High", "Normal", "Small file"}, 1, null));
        UI.add(col, b, 12);
    }

    void onPicked() { listOrder(); }

    void listOrder() {
        order.removeAllViews();
        if (picked.size() < 2) return;
        for (int i = 0; i < picked.size(); i++) {
            final int k = i;
            LinearLayout r = new LinearLayout(this);
            r.setGravity(android.view.Gravity.CENTER_VERTICAL);
            TextView t = UI.text(this, (i + 1) + ". " + UI.nameOf(this, picked.get(i)), 14, UI.TX, false);
            t.setSingleLine(true);
            r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
            Button up = UI.button(this, "Up", false), rm = UI.button(this, "Remove", false);
            up.setEnabled(i > 0);
            up.setOnClickListener(v -> { Uri x = picked.remove(k); picked.add(k - 1, x); listOrder(); });
            rm.setOnClickListener(v -> { picked.remove(k); pickedText.setText(picked.size() + " pictures"); listOrder(); });
            r.addView(up);
            LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-2, -2); l.leftMargin = UI.dp(this, 6);
            r.addView(rm, l);
            UI.add(order, r, 6);
        }
    }

    void start() {
        if (!need()) return;
        final android.content.SharedPreferences p = UI.prefs(this);
        final int page = p.getInt("pdf.page", 1), margin = p.getInt("pdf.margin", 1), q = p.getInt("pdf.q", 1);
        final java.util.ArrayList<Uri> list = new java.util.ArrayList<>(picked);
        work("Making the PDF...", () -> {
            PdfDocument doc = new PdfDocument();
            int maxSide = q == 0 ? 2400 : q == 1 ? 1600 : 1000;
            float edge = margin == 0 ? 0 : margin == 1 ? 18 : 48; // points (1/72 inch)
            try {
                for (int i = 0; i < list.size(); i++) {
                    check();
                    Bitmap bm = ImageActivity.load(this, list.get(i), maxSide);
                    boolean wide = bm.getWidth() > bm.getHeight();
                    float pw, ph;
                    if (page == 0) { float k = 842f / Math.max(bm.getWidth(), bm.getHeight()); pw = bm.getWidth() * k + edge * 2; ph = bm.getHeight() * k + edge * 2; }
                    else { float a = page == 1 ? 595 : 612, b = page == 1 ? 842 : 792; pw = wide ? b : a; ph = wide ? a : b; }
                    PdfDocument.Page pg = doc.startPage(new PdfDocument.PageInfo.Builder(Math.round(pw), Math.round(ph), i + 1).create());
                    Canvas c = pg.getCanvas();
                    c.drawColor(0xffffffff);
                    float aw = pw - edge * 2, ah = ph - edge * 2;
                    float k = Math.min(aw / bm.getWidth(), ah / bm.getHeight());
                    float w = bm.getWidth() * k, h = bm.getHeight() * k;
                    float x = (pw - w) / 2, y = (ph - h) / 2;
                    c.drawBitmap(bm, null, new RectF(x, y, x + w, y + h), new Paint(Paint.FILTER_BITMAP_FLAG));
                    doc.finishPage(pg);
                    bm.recycle();
                    progress((i + 1f) / (list.size() + 1));
                }
                File f = new File(getCacheDir(), "out.pdf");
                try (FileOutputStream o = new FileOutputStream(f)) { doc.writeTo(o); }
                Uri u = UI.saveFile(this, f, "Download/UltraNautic", "Pictures_" + UI.stamp() + ".pdf", "application/pdf");
                progress(1);
                done("Saved to Download/UltraNautic (" + list.size() + (list.size() == 1 ? " page)" : " pages)"), u, "application/pdf");
            } finally { doc.close(); }
        });
    }
}
