package com.ultranautic.hub.tools;

import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.View;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;

// QR code maker: text or a link, or a Wi-Fi network (phones join it by scanning). Saved as PNG.
public class QrActivity extends ToolActivity {
    EditText text, wifiName, wifiPass;
    LinearLayout textBox, wifiBox;
    ImageView preview;
    int kind = 0, ecl = 1, colors = 0, size = 1;
    static final int[][] COLORS = {{0xff000000, 0xffffffff}, {0xffffffff, 0xff000000}, {0xff071a33, 0xffffffff}, {0xff0b6b5d, 0xffffffff}};
    static final int[] SIZES = {512, 1024, 2048};
    int wifiSec = 0;

    String title() { return "QR code maker"; }
    String goName() { return "Save picture"; }

    EditText field(String hint, boolean multi) {
        EditText e = new EditText(this);
        e.setHint(hint); e.setTextColor(UI.TX); e.setHintTextColor(UI.DIM); e.setTextSize(16);
        e.setBackground(UI.border(UI.BG, UI.LINE));
        e.setPadding(UI.dp(this, 10), UI.dp(this, 8), UI.dp(this, 10), UI.dp(this, 8));
        if (!multi) e.setSingleLine(true); else e.setMinLines(2);
        e.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence s, int a, int b, int c) { }
            public void onTextChanged(CharSequence s, int a, int b, int c) { }
            public void afterTextChanged(Editable s) { redraw(); }
        });
        return e;
    }

    void build() {
        android.content.SharedPreferences p = UI.prefs(this);
        kind = p.getInt("qr.kind", 0); ecl = p.getInt("qr.ecl", 1); colors = p.getInt("qr.col", 0); size = p.getInt("qr.size", 1); wifiSec = p.getInt("qr.sec", 0);
        LinearLayout b = UI.box(this);
        b.addView(UI.choice(this, "What it holds", "qr.kind", new String[]{"Text or link", "Wi-Fi"}, 0, i -> { kind = i; showKind(); redraw(); }));
        textBox = new LinearLayout(this); textBox.setOrientation(LinearLayout.VERTICAL);
        text = field("Type text or paste a link", true);
        UI.add(textBox, text, 10);
        b.addView(textBox);
        wifiBox = new LinearLayout(this); wifiBox.setOrientation(LinearLayout.VERTICAL);
        wifiName = field("Wi-Fi name", false); wifiPass = field("Password", false);
        UI.add(wifiBox, wifiName, 10); UI.add(wifiBox, wifiPass, 8);
        wifiBox.addView(UI.choice(this, "Security", "qr.sec", new String[]{"WPA/WPA2/WPA3", "WEP", "None"}, 0, i -> { wifiSec = i; redraw(); }));
        b.addView(wifiBox);
        UI.add(col, b, 8);
        LinearLayout o = UI.box(this);
        o.addView(UI.choice(this, "Damage it can survive", "qr.ecl", new String[]{"Low 7%", "Medium 15%", "High 25%", "Highest 30%"}, 1, i -> { ecl = i; redraw(); }));
        o.addView(UI.choice(this, "Colours", "qr.col", new String[]{"Black on white", "White on black", "Navy on white", "Green on white"}, 0, i -> { colors = i; redraw(); }));
        o.addView(UI.choice(this, "Picture size", "qr.size", new String[]{"512 px", "1024 px", "2048 px"}, 1, i -> size = i));
        UI.add(col, o, 12);
        preview = new ImageView(this);
        preview.setScaleType(ImageView.ScaleType.FIT_CENTER);
        LinearLayout.LayoutParams pl = new LinearLayout.LayoutParams(-1, UI.dp(this, 260));
        pl.topMargin = UI.dp(this, 12);
        col.addView(preview, pl);
        showKind();
    }

    void showKind() { textBox.setVisibility(kind == 0 ? View.VISIBLE : View.GONE); wifiBox.setVisibility(kind == 1 ? View.VISIBLE : View.GONE); }

    static String esc(String s) { return s.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace(":", "\\:").replace("\"", "\\\""); }

    String content() {
        if (kind == 0) return text.getText().toString();
        String name = wifiName.getText().toString();
        if (name.isEmpty()) return "";
        String t = wifiSec == 0 ? "WPA" : wifiSec == 1 ? "WEP" : "nopass";
        return "WIFI:T:" + t + ";S:" + esc(name) + ";" + (wifiSec == 2 ? "" : "P:" + esc(wifiPass.getText().toString()) + ";") + ";";
    }

    Bitmap render(int px) {
        String c = content();
        if (c.isEmpty()) return null;
        Qr q = Qr.make(c, ecl);
        if (q == null) return null;
        int n = q.size + 8, cell = Math.max(1, px / n), side = cell * n;
        int[] pix = new int[side * side];
        int fg = COLORS[colors][0], bg = COLORS[colors][1];
        for (int y = 0; y < side; y++) for (int x = 0; x < side; x++) {
            int qx = x / cell - 4, qy = y / cell - 4;
            pix[y * side + x] = qx >= 0 && qy >= 0 && qx < q.size && qy < q.size && q.dark[qy][qx] ? fg : bg;
        }
        Bitmap b = Bitmap.createBitmap(pix, side, side, Bitmap.Config.ARGB_8888);
        return side == px ? b : Bitmap.createScaledBitmap(b, px, px, false);
    }

    void redraw() {
        if (preview == null) return;
        String c = content();
        Bitmap b = render(512);
        preview.setImageBitmap(b);
        if (status != null) status.setText(c.isEmpty() ? "" : b == null ? "Too long for a QR code. Use less text or less damage protection." : "");
    }

    void start() {
        final Bitmap b = render(SIZES[size]);
        if (b == null) { status.setText(content().isEmpty() ? "Type something first." : "Too long for a QR code."); return; }
        work("Saving...", () -> {
            Uri u = UI.saveBitmap(this, b, "Pictures/UltraNautic", "QR_" + UI.stamp() + ".png", Bitmap.CompressFormat.PNG, 100);
            done("Saved to Pictures/UltraNautic", u, "image/png");
            runOnUiThread(() -> { openBtn.setText("Share"); openBtn.setOnClickListener(v -> share(u)); });
        });
    }

    void share(Uri u) {
        Intent s = new Intent(Intent.ACTION_SEND);
        s.setType("image/png");
        s.putExtra(Intent.EXTRA_STREAM, u);
        s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(Intent.createChooser(s, null));
    }
}
