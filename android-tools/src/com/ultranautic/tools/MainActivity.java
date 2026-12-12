package com.ultranautic.tools;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;

// UltraNautic Tools: the Screen recorder. Opened from its own icon, or by the hub's Tools tab
// (ultranautic-tools://record?on=1&mode=both), which comes back to the hub once recording starts.
public class MainActivity extends Activity implements RecorderService.Listener {
    static final int BG = 0xff071a33, PANEL = 0xff0d2442, LINE = 0xff21406a, TX = 0xffeef4fb, DIM = 0xffa9bcd3, ACC = 0xff3fd6c0, ACC2 = 0xff04201b;
    static final int REQ_CAPTURE = 1, REQ_PERMS = 2;

    String mode = "both";
    boolean fromHub = false, pendingStart = false, waitingOverlay = false;
    Switch toggle, micToggle;
    boolean mic = true;
    Button[] modeBtns = new Button[4];
    static final String[] MODES = {"video", "audio", "both", "shots"};
    static final String[] MODE_NAMES = {"Video", "Audio", "Both", "Screenshots"};
    static final int[] COUNTDOWNS = {0, 3, 5, 10};
    static final long[] AUTOSTOPS = {0, 30_000, 60_000, 300_000, 600_000, 1_800_000};
    static final int[] BURSTS = {1, 3, 5, 10};
    static final int[] GAPS = {500, 1000, 2000};
    TextView status, ask;
    LinearLayout askBox;
    Button askBtn;
    boolean settingSwitch = false, askedCam = false;
    TextView volInfo;
    View volRow;

    void volText() {
        if (volInfo == null) return;
        boolean on = VolumeKeys.on(this);
        volInfo.setText(on ? "Volume stop is ready. Press volume down twice quickly while recording, even inside a game."
                : "Android needs one switch for this: tap \"Turn on in Accessibility\", open Installed apps (or Downloaded apps) > UltraNautic Tools volume stop and turn it on. If it is greyed out, tap App info, then the \u22ee menu at the top right > \"Allow restricted settings\", and try again.");
        volRow.setVisibility(on ? View.GONE : View.VISIBLE);
    }

    int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    SharedPreferences prefs() { return getSharedPreferences("tools", MODE_PRIVATE); }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        mode = prefs().getString("mode", "both");
        mic = prefs().getBoolean("mic", true);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(BG);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(16), dp(20), dp(24));
        scroll.addView(root);


        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(16), dp(12), dp(16), dp(14));
        box.setBackground(border(PANEL, LINE));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = dp(16);
        root.addView(box, lp);

        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.CENTER_VERTICAL);
        TextView name = text("Screen recorder", 18, TX, true);
        row.addView(name, new LinearLayout.LayoutParams(0, -2, 1));
        toggle = new Switch(this);
        toggle.setOnCheckedChangeListener((v, on) -> { if (settingSwitch) return; if (on) begin(); else RecorderService.stop(this); });
        row.addView(toggle);
        box.addView(row);

        LinearLayout seg = new LinearLayout(this);
        seg.setBackground(border(0, LINE));
        seg.setPadding(dp(1), dp(1), dp(1), dp(1));
        for (int i = 0; i < 4; i++) {
            final int k = i;
            Button m = new Button(this);
            m.setText(MODE_NAMES[i]);
            m.setAllCaps(false);
            m.setTextSize(15);
            m.setStateListAnimator(null);
            m.setOnClickListener(v -> { if (RecorderService.running) return; mode = MODES[k]; prefs().edit().putString("mode", mode).apply(); paint(); });
            m.setPadding(dp(14), 0, dp(14), 0);
            m.setMinWidth(dp(72)); m.setMinimumWidth(dp(72));
            seg.addView(m, new LinearLayout.LayoutParams(-2, dp(44)));
            modeBtns[i] = m;
        }
        android.widget.HorizontalScrollView segScroll = new android.widget.HorizontalScrollView(this);
        segScroll.setHorizontalScrollBarEnabled(false);
        segScroll.addView(seg);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-2, -2);
        sp.topMargin = dp(12);
        box.addView(segScroll, sp);

        LinearLayout mrow = new LinearLayout(this);
        mrow.setGravity(Gravity.CENTER_VERTICAL);
        mrow.addView(text("Microphone", 16, TX, false), new LinearLayout.LayoutParams(0, -2, 1));
        micToggle = new Switch(this);
        micToggle.setOnCheckedChangeListener((v, on) -> { if (settingSwitch) return; mic = on; prefs().edit().putBoolean("mic", mic).apply(); paint(); });
        mrow.addView(micToggle);
        LinearLayout.LayoutParams mp = new LinearLayout.LayoutParams(-1, -2);
        mp.topMargin = dp(12);
        box.addView(mrow, mp);

        status = text("", 14, DIM, false);
        LinearLayout.LayoutParams stp = new LinearLayout.LayoutParams(-1, -2);
        stp.topMargin = dp(10);
        box.addView(status, stp);

        askBox = new LinearLayout(this);
        askBox.setOrientation(LinearLayout.VERTICAL);
        askBox.setPadding(dp(16), dp(12), dp(16), dp(14));
        askBox.setBackground(border(PANEL, LINE));
        ask = text("", 15, TX, false);
        askBox.addView(ask);
        askBtn = new Button(this);
        askBtn.setAllCaps(false);
        askBtn.setTextColor(ACC2);
        askBtn.setBackground(border(ACC, ACC));
        askBtn.setStateListAnimator(null);
        LinearLayout.LayoutParams ab = new LinearLayout.LayoutParams(-2, dp(44));
        ab.topMargin = dp(10);
        askBox.addView(askBtn, ab);
        askBox.setVisibility(View.GONE);
        LinearLayout.LayoutParams akp = new LinearLayout.LayoutParams(-1, -2);
        akp.topMargin = dp(12);
        root.addView(askBox, akp);
        settings(root);

        // top bar: the name, then Recorder and Gallery
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setBackgroundColor(BG);
        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(20), dp(10), dp(12), 0);
        top.addView(text("UltraNautic Tools", 22, TX, true), new LinearLayout.LayoutParams(0, -2, 1));
        page.addView(top);
        LinearLayout tabs = new LinearLayout(this);
        tabs.setPadding(dp(8), 0, dp(8), 0);
        tabRec = tab("Recorder"); tabGal = tab("Gallery"); tabTools = tab("Tools");
        tabs.addView(tabRec); tabs.addView(tabGal); tabs.addView(tabTools);
        page.addView(tabs);
        View line = new View(this); line.setBackgroundColor(LINE);
        page.addView(line, new LinearLayout.LayoutParams(-1, 2));
        FrameLayout content = new FrameLayout(this);
        content.addView(scroll, new FrameLayout.LayoutParams(-1, -1));
        gallery = new Gallery(this);
        gallery.setVisibility(View.GONE);
        content.addView(gallery, new FrameLayout.LayoutParams(-1, -1));
        toolsView = toolsList();
        toolsView.setVisibility(View.GONE);
        content.addView(toolsView, new FrameLayout.LayoutParams(-1, -1));
        page.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));
        tabRec.setOnClickListener(v -> show(0));
        tabGal.setOnClickListener(v -> show(1));
        tabTools.setOnClickListener(v -> show(2));
        recorderView = scroll;
        setContentView(page);
        show(prefs().getInt("tab", 0));
        RecorderService.listener = this;
        paint();
        handle(getIntent());
        checkUpdate();
    }

    // updates come from the hub's own site: tools/version.txt holds the newest versionCode
    static final String SITE = "https://ultranautic.asadalsyed29.workers.dev/tools/";
    void checkUpdate() {
        new Thread(() -> {
            try {
                java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(SITE + "version.txt").openConnection();
                c.setUseCaches(false);
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                if (c.getResponseCode() != 200) return;
                String t;
                try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream()))) { t = r.readLine(); }
                long newest = Long.parseLong(t.trim());
                long mine = getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode();
                if (newest > mine) runOnUiThread(() -> { if (askBox.getVisibility() == View.GONE && !RecorderService.running) showAsk("A new version of UltraNautic Tools is ready.", "Update", () -> { askBox.setVisibility(View.GONE); startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(SITE + "UltraNauticTools.apk"))); }); });
            } catch (Throwable e) { }
        }).start();
    }

    Button tabRec, tabGal, tabTools;
    Gallery gallery;
    View recorderView, toolsView;

    Button tab(String name) {
        Button b = new Button(this);
        b.setText(name); b.setAllCaps(false); b.setTextSize(15); b.setStateListAnimator(null); b.setBackgroundColor(0);
        b.setMinWidth(dp(96));
        return b;
    }

    void show(int tab) {
        if (tab < 0 || tab > 2) tab = 0;
        prefs().edit().putInt("tab", tab).apply();
        View[] views = {recorderView, gallery, toolsView};
        Button[] bs = {tabRec, tabGal, tabTools};
        for (int i = 0; i < 3; i++) {
            views[i].setVisibility(i == tab ? View.VISIBLE : View.GONE);
            bs[i].setTextColor(i == tab ? TX : DIM);
            bs[i].setBackground(i == tab ? underline() : null);
        }
        if (tab == 1) gallery.load();
    }

    // ---------- recorder settings ----------
    void settings(LinearLayout root) {
        LinearLayout rec = UI.box(this);
        rec.addView(text("Recording", 16, TX, true));
        rec.addView(UI.choice(this, "Countdown before it starts", "countdown", new String[]{"Off", "3 s", "5 s", "10 s"}, 0, null));
        rec.addView(UI.choice(this, "Stop by itself after", "autoStop", new String[]{"Off", "30 s", "1 min", "5 min", "10 min", "30 min"}, 0, null));
        UI.add(root, rec, 12);

        LinearLayout q = UI.box(this);
        q.addView(text("Video quality", 16, TX, true));
        q.addView(UI.choice(this, "Size", "res", new String[]{"1080p", "720p", "480p"}, 0, null));
        q.addView(UI.choice(this, "Frames per second", "fps", new String[]{"60", "30", "24"}, 0, null));
        q.addView(UI.choice(this, "Sharpness (bigger files look better)", "quality", new String[]{"High", "Normal", "Small file"}, 0, null));
        q.addView(UI.toggle(this, "Leave out the top bar (time, battery)", "cropTop", false, null));
        q.addView(UI.toggle(this, "Leave out the navigation bar", "cropNav", false, null));
        UI.add(root, q, 12);

        LinearLayout bub = UI.box(this);
        bub.addView(text("Notification buttons", 16, TX, true));
        bub.addView(text("Nothing floats over the screen. While it records, pull down the notification and tap Stop. The last 2 seconds are cut so pulling the panel down isn't in the video. Add more buttons to the notification:", 14, DIM, false));
        bub.addView(UI.toggle(this, "Press the power button to stop and save", "lockStop", true, null));
        bub.addView(UI.toggle(this, "Press volume down twice to stop and save", "volStop", true, null));
        volInfo = text("", 13, DIM, false);
        bub.addView(volInfo);
        LinearLayout vrow = new LinearLayout(this);
        Button vOn = UI.button(this, "Turn on in Accessibility", false);
        vOn.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        Button vInfo = UI.button(this, "App info", false);
        vInfo.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        vrow.addView(vOn);
        LinearLayout.LayoutParams vl = new LinearLayout.LayoutParams(-2, -2); vl.leftMargin = dp(8);
        vrow.addView(vInfo, vl);
        volRow = vrow;
        UI.add(bub, vrow, 6);
        volText();
        bub.addView(UI.toggle(this, "Screenshot button", "shotBtn", false, null));
        bub.addView(UI.choice(this, "Screenshots per tap", "burst", new String[]{"1", "3", "5", "10"}, 0, null));
        bub.addView(UI.choice(this, "Time between them", "burstGap", new String[]{"0.5 s", "1 s", "2 s"}, 1, null));
        bub.addView(UI.toggle(this, "Pen button (draw on the screen)", "penBtn", false, null));
        UI.add(root, bub, 12);

        LinearLayout fc = UI.box(this);
        fc.addView(text("Face cam", 16, TX, true));
        fc.addView(text("Your front camera in a small bubble you can drag. It shows in the video.", 14, DIM, false));
        fc.addView(UI.toggle(this, "Face cam", "faceCam", false, null));
        fc.addView(UI.choice(this, "Size", "camSize", new String[]{"Small", "Medium", "Big"}, 1, null));
        fc.addView(UI.choice(this, "Shape", "camShape", new String[]{"Round", "Square"}, 0, null));
        UI.add(root, fc, 12);

        LinearLayout taps = UI.box(this);
        taps.addView(text("Show taps", 16, TX, true));
        taps.addView(text("Android can draw a dot wherever you touch, and it shows in recordings. Turn on \"Show taps\" in Developer options. If you don't see Developer options: Settings > About phone, tap \"Build number\" (on Xiaomi: \"OS version\") 7 times.", 14, DIM, false));
        Button dev = UI.button(this, "Open Developer options", false);
        dev.setOnClickListener(v -> {
            try { startActivity(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)); }
            catch (Exception e) { startActivity(new Intent(Settings.ACTION_DEVICE_INFO_SETTINGS)); }
        });
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(-2, -2); dl.topMargin = dp(10);
        taps.addView(dev, dl);
        UI.add(root, taps, 12);
    }

    // ---------- the Tools tab ----------
    View toolsList() {
        ScrollView sc = new ScrollView(this);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(dp(16), dp(4), dp(16), dp(24));
        sc.addView(col);
        Object[][] tools = {
            {"Voice recorder", "Record your voice with noise removal, boost and pause.", VoiceActivity.class},
            {"Video to GIF", "Turn part of a video into a GIF.", GifActivity.class},
            {"Video to sound", "Take the sound out of a video as M4A or WAV.", SoundActivity.class},
            {"Compress video", "Make a video file smaller.", CompressActivity.class},
            {"Video to pictures", "Save frames from a video as pictures.", FramesActivity.class},
            {"Image converter", "Resize, turn and change pictures to PNG, JPG or WEBP.", ImageActivity.class},
            {"Pictures to PDF", "Put pictures into one PDF file.", PdfActivity.class},
            {"Colour picker", "Get the exact colour of any spot in a picture.", ColorActivity.class},
            {"QR code maker", "Make a QR code for text, a link or Wi-Fi.", QrActivity.class},
        };
        for (Object[] t : tools) {
            LinearLayout b = UI.box(this);
            b.addView(text((String) t[0], 16, TX, true));
            b.addView(text((String) t[1], 14, DIM, false));
            final Class<?> cls = (Class<?>) t[2];
            b.setClickable(true);
            b.setOnClickListener(v -> startActivity(new Intent(this, cls)));
            UI.add(col, b, 12);
        }
        return sc;
    }

    android.graphics.drawable.Drawable underline() {
        GradientDrawable g = new GradientDrawable(); g.setColor(ACC);
        android.graphics.drawable.LayerDrawable l = new android.graphics.drawable.LayerDrawable(new android.graphics.drawable.Drawable[]{g});
        l.setLayerInset(0, 0, dp(41), 0, 0);
        return l;
    }

    TextView text(String s, float size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    static GradientDrawable border(int fill, int line) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(fill);
        g.setStroke(2, line);
        return g;
    }

    void paint() {
        boolean rec = RecorderService.running;
        settingSwitch = true;
        toggle.setChecked(rec || pendingStart);
        micToggle.setChecked(mic);
        micToggle.setEnabled(!rec && !mode.equals("video") && !mode.equals("shots"));
        settingSwitch = false;
        for (int i = 0; i < 4; i++) {
            boolean on = MODES[i].equals(mode);
            modeBtns[i].setBackgroundColor(on ? ACC : 0);
            modeBtns[i].setTextColor(on ? ACC2 : TX);
            modeBtns[i].setEnabled(!rec);
        }
        if (rec && mode.equals("shots")) status.setText("Pull down the notification and tap Screenshot. The panel closes first, so it isn't in the picture.");
        else if (rec) status.setText(prefs().getBoolean("lockStop", true) ? "Recording. Press the power button" + (VolumeKeys.on(this) && prefs().getBoolean("volStop", true) ? " or volume down twice" : "") + " to stop and save, or tap Stop in the notification." : "Recording. Pull down the notification and tap Stop.");
        else if (mode.equals("shots")) status.setText("Puts a Screenshot button in the notification, without recording.");
        else if (RecorderService.lastSaved != null) status.setText("Saved to " + RecorderService.lastSaved);
        else { String snd = mic ? "the phone's sound and your microphone" : "the phone's sound"; status.setText(mode.equals("video") ? "Records the screen, with no sound." : mode.equals("audio") ? "Records " + snd + ", with no picture." : (mic ? "Records the screen, " : "Records the screen and ") + snd + "."); }
    }

    @Override
    protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handle(i); }

    // ultranautic-tools://record?on=1&mode=video|audio|both  (on=0 stops)
    void handle(Intent i) {
        Uri u = i == null ? null : i.getData();
        if (u == null || !"ultranautic-tools".equals(u.getScheme())) return;
        fromHub = true;
        String m = u.getQueryParameter("mode");
        if (m != null && (m.equals("video") || m.equals("audio") || m.equals("both") || m.equals("shots"))) { mode = m; prefs().edit().putString("mode", mode).apply(); }
        String mc = u.getQueryParameter("mic");
        if (mc != null) { mic = !"0".equals(mc); prefs().edit().putBoolean("mic", mic).apply(); }
        if ("0".equals(u.getQueryParameter("on"))) { RecorderService.stop(this); paint(); backToHub(); return; }
        paint();
        if (!RecorderService.running) begin();
        else backToHub();
    }

    void backToHub() { if (fromHub) { fromHub = false; moveTaskToBack(true); } }

    // start: microphone (for sound), the floating button permission, then Android's "Start recording?" screen
    void begin() {
        pendingStart = true;
        askBox.setVisibility(View.GONE);
        java.util.ArrayList<String> need = new java.util.ArrayList<>();
        if (!mode.equals("video") && !mode.equals("shots") && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.RECORD_AUDIO);
        if (prefs().getBoolean("faceCam", false) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED && !askedCam) { need.add(Manifest.permission.CAMERA); askedCam = true; }
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && !prefs().getBoolean("askedNotif", false)) { need.add(Manifest.permission.POST_NOTIFICATIONS); prefs().edit().putBoolean("askedNotif", true).apply(); }
        if (!need.isEmpty()) { requestPermissions(need.toArray(new String[0]), REQ_PERMS); return; }
        boolean overlays = prefs().getBoolean("penBtn", false) || prefs().getBoolean("faceCam", false) || prefs().getInt("countdown", 0) > 0;
        if (overlays && !Settings.canDrawOverlays(this)) {
            showAsk("The countdown, pen and face cam show over other apps. Allow \"Display over other apps\" for UltraNautic Tools, then come back.", "Allow", () -> {
                waitingOverlay = true;
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            });
            return;
        }
        if (overlays && xiaomi() && !xiaomiPopupAllowed() && !prefs().getBoolean("miuiDone", false)) {
            showAsk("On Xiaomi phones the pen and face cam also need \"Display pop-up windows while running in the background\". Tap Open settings, turn it on in Other permissions, then come back.", "Open settings", () -> {
                prefs().edit().putBoolean("miuiDone", true).apply();
                waitingOverlay = true;
                Intent m = new Intent("miui.intent.action.APP_PERM_EDITOR");
                m.putExtra("extra_pkgname", getPackageName());
                try { startActivity(m); }
                catch (Exception e) { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
            });
            return;
        }
        if (overlays && brand("vivo", "iqoo") && !prefs().getBoolean("vivoDone", false)) {
            showAsk("On vivo phones the pen and face cam also need \"Display pop-up windows while running in the background\". Tap Open settings, turn it on, then come back.", "Open settings", () -> {
                prefs().edit().putBoolean("vivoDone", true).apply();
                waitingOverlay = true;
                Intent v = new Intent();
                v.setClassName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.SoftPermissionDetailActivity");
                v.putExtra("packagename", getPackageName());
                try { startActivity(v); }
                catch (Exception e) { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); }
            });
            return;
        }
        MediaProjectionManager mpm = (MediaProjectionManager) getSystemService(MEDIA_PROJECTION_SERVICE);
        startActivityForResult(mpm.createScreenCaptureIntent(), REQ_CAPTURE);
    }

    static boolean brand(String... names) { String m = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(); for (String n : names) if (m.contains(n)) return true; return false; }
    static boolean xiaomi() { return brand("xiaomi", "redmi", "poco"); }

    // MIUI/HyperOS keeps its own switch (op 10021) for showing windows while the app is in the background
    boolean xiaomiPopupAllowed() {
        try {
            android.app.AppOpsManager ops = (android.app.AppOpsManager) getSystemService(APP_OPS_SERVICE);
            java.lang.reflect.Method m = android.app.AppOpsManager.class.getMethod("checkOpNoThrow", int.class, int.class, String.class);
            return (Integer) m.invoke(ops, 10021, android.os.Process.myUid(), getPackageName()) == android.app.AppOpsManager.MODE_ALLOWED;
        } catch (Throwable e) { return false; }
    }

    void showAsk(String msg, String btn, Runnable r) {
        ask.setText(msg);
        askBtn.setText(btn);
        askBtn.setOnClickListener(v -> r.run());
        askBox.setVisibility(View.VISIBLE);
    }

    void cancelStart(String why) {
        pendingStart = false;
        paint();
        if (why != null) showAsk(why, "OK", () -> askBox.setVisibility(View.GONE));
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code != REQ_PERMS) return;
        if (prefs().getBoolean("faceCam", false) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED)
            android.widget.Toast.makeText(this, "Face cam needs the camera permission, so it is left out.", android.widget.Toast.LENGTH_LONG).show();
        if (!mode.equals("video") && !mode.equals("shots") && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            cancelStart("Sound needs the microphone permission. Pick Video to record without sound, or allow the microphone in the app's settings.");
            return;
        }
        begin();
    }

    @Override
    protected void onResume() {
        super.onResume();
        RecorderService.listener = this;
        volText();
        if (gallery != null && gallery.getVisibility() == View.VISIBLE) gallery.load();
        if (waitingOverlay) {
            waitingOverlay = false;
            if (Settings.canDrawOverlays(this)) begin();
            else cancelStart(null);
        }
        paint();
    }

    @Override
    protected void onActivityResult(int code, int res, Intent data) {
        if (code != REQ_CAPTURE) return;
        if (res != RESULT_OK || data == null) { cancelStart(null); backToHub(); return; }
        Intent s = new Intent(this, RecorderService.class);
        s.setAction(RecorderService.START);
        s.putExtra("code", res);
        s.putExtra("data", data);
        s.putExtra("mode", mode);
        s.putExtra("mic", mic);
        SharedPreferences p = prefs();
        s.putExtra("countdown", COUNTDOWNS[Math.min(3, p.getInt("countdown", 0))]);
        s.putExtra("autoStop", AUTOSTOPS[Math.min(5, p.getInt("autoStop", 0))]);
        s.putExtra("res", p.getInt("res", 0));
        s.putExtra("fps", p.getInt("fps", 0));
        s.putExtra("quality", p.getInt("quality", 0));
        s.putExtra("shotBtn", p.getBoolean("shotBtn", false));
        s.putExtra("burst", BURSTS[Math.min(3, p.getInt("burst", 0))]);
        s.putExtra("burstGap", GAPS[Math.min(2, p.getInt("burstGap", 1))]);
        s.putExtra("penBtn", p.getBoolean("penBtn", false));
        s.putExtra("lockStop", p.getBoolean("lockStop", true));
        s.putExtra("cropTop", p.getBoolean("cropTop", false));
        s.putExtra("cropNav", p.getBoolean("cropNav", false));
        s.putExtra("faceCam", p.getBoolean("faceCam", false));
        s.putExtra("camSize", p.getInt("camSize", 1));
        s.putExtra("camRound", p.getInt("camShape", 0) == 0);
        askedCam = false;
        startForegroundService(s);
        pendingStart = false;
        RecorderService.lastSaved = null;
        backToHub();
    }

    @Override
    public void onRecorderChanged() { runOnUiThread(() -> { paint(); if (gallery.getVisibility() == View.VISIBLE && !RecorderService.running) gallery.load(); }); }


    @Override
    protected void onDestroy() { if (RecorderService.listener == this) RecorderService.listener = null; super.onDestroy(); }
}
