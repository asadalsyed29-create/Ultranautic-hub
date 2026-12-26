package com.ultranautic.hub;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;

// UltraNautic Hub for Android. The hub and all its apps load from the hub's own site in a full-screen WebView,
// so every update of the hub reaches the app by itself; only changes to this Java code need a new APK, and the
// app offers those with one tap (app/version.txt on the site holds the newest versionCode).
// What the app adds over the browser: no browser bars, listed as a game (Game Turbo / game mode), the WebView
// renderer kept at top priority, keeping the screen on, locking the screen sideways, saving downloads to the phone,
// Google sign-in through the phone's browser, and bringing a player's saves over from the browser.
public class MainActivity extends Activity {
    static final String SITE = "https://ultranautic.asadalsyed29.workers.dev/";
    static final String HOST = "ultranautic.asadalsyed29.workers.dev";
    static final int BG = 0xff071a33, PANEL = 0xff0d2442, LINE = 0xff21406a, TX = 0xffeef4fb, ACC = 0xff3fd6c0, ACC2 = 0xff04201b;
    static final int REQ_FILE = 1, REQ_WEBPERMS = 4, REQ_NOTIFY = 5;

    FrameLayout root;
    WebView web;
    // the Tools tab's native parts (screen recorder, gallery, video jobs), see tools/WebTools.java
    final com.ultranautic.hub.tools.WebTools tools = new com.ultranautic.hub.tools.WebTools(this, js -> runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); }));
    View fullView;
    WebChromeClient.CustomViewCallback fullCb;
    ValueCallback<Uri[]> fileCb;
    PermissionRequest webPerm;
    LinearLayout askBox;
    TextView askText;
    Button askBtn, askClose;
    String pendingJs = null;
    boolean pageReady = false, wantUpdate = false, updating = false, mustUpdate = false;
    long lastUpdateCheck = 0;

    OutputStream dlOut;
    Uri dlUri;

    int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        // steady speed instead of short bursts that then slow down when the phone warms up (on phones that offer it)
        try { PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE); if (pm != null && pm.isSustainedPerformanceModeSupported()) getWindow().setSustainedPerformanceMode(true); } catch (Throwable e) { }

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        buildAsk();
        setContentView(root);
        immersive();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);
        // look exactly like the hub in Chrome: text at its normal size even when the phone's font size is bigger,
        // and the hub's own colours (no automatic dark mode)
        s.setTextZoom(100);
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        else try { s.setForceDark(WebSettings.FORCE_DARK_OFF); } catch (Throwable e) { }
        s.setUserAgentString(s.getUserAgentString() + " UltraNauticHubApp/" + versionCode());
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        // the page's drawing process gets the phone's attention first, also while a game is busy
        web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.addJavascriptInterface(new Bridge(), "NauticApp");
        // requests that go through a page's service worker skip the WebViewClient, so the font is handed out here too
        try {
            android.webkit.ServiceWorkerController.getInstance().setServiceWorkerClient(new android.webkit.ServiceWorkerClient() {
                @Override public android.webkit.WebResourceResponse shouldInterceptRequest(WebResourceRequest r) { return font(r.getUrl()); }
            });
        } catch (Throwable e) { }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) return false;
                return route(r.getUrl());
            }
            // the hub's text font: Chrome draws it with the phone's real Roboto, but a WebView on Xiaomi phones uses the
            // theme font instead, so the app hands the page the phone's own Roboto files (hub/app.js asks for them)
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String p = u.getPath();
                if (HOST.equals(u.getHost()) && p != null && (p.startsWith("/__app/pick/") || p.startsWith("/__app/media/") || p.startsWith("/__app/thumb/"))) return tools.serve(u, r.getRequestHeaders());
                return font(u);
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                pageReady = true;
                if (pendingJs != null) { String js = pendingJs; pendingJs = null; v.evaluateJavascript(js, null); }
            }
            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame() || String.valueOf(e.getDescription()).contains("ERR_ABORTED")) return;
                ask("UltraNautic Hub could not load. Check your internet, then try again.", "Try again", () -> { askBox.setVisibility(View.GONE); v.reload(); });
            }
            @Override
            public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) {
                // the page ran out of memory or crashed: start the app fresh instead of closing it
                root.removeView(web); web.destroy(); web = null;
                startActivity(new Intent(MainActivity.this, MainActivity.class)); finish(); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest req) {
                runOnUiThread(() -> {
                    ArrayList<String> need = new ArrayList<>();
                    for (String r : req.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.RECORD_AUDIO);
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r) && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) need.add(Manifest.permission.CAMERA);
                    }
                    if (need.isEmpty()) { req.grant(req.getResources()); return; }
                    if (webPerm != null) webPerm.deny();
                    webPerm = req;
                    requestPermissions(need.toArray(new String[0]), REQ_WEBPERMS);
                });
            }
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = p.createIntent();
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, REQ_FILE); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) {
                if (fullView != null) { cb.onCustomViewHidden(); return; }
                fullView = view; fullCb = cb;
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
                immersive();
            }
            @Override
            public void onHideCustomView() {
                if (fullView == null) return;
                root.removeView(fullView); fullView = null;
                if (fullCb != null) fullCb.onCustomViewHidden();
                fullCb = null;
            }
            // window.open: the hub's own pages open in the app, everything else in the phone's browser
            @Override
            public boolean onCreateWindow(WebView v, boolean dialog, boolean user, android.os.Message m) {
                WebView tmp = new WebView(MainActivity.this);
                tmp.setWebViewClient(new WebViewClient() {
                    boolean used = false;
                    void go(WebView t, Uri u) {
                        if (used || u == null || "about".equals(u.getScheme())) return; used = true;
                        if (HOST.equals(u.getHost())) web.loadUrl(u.toString()); else openOutside(u);
                        t.stopLoading(); t.post(t::destroy);
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView t, WebResourceRequest r) { go(t, r.getUrl()); return true; }
                    @Override public void onPageStarted(WebView t, String url, android.graphics.Bitmap f) { go(t, Uri.parse(url)); }
                });
                ((WebView.WebViewTransport) m.obj).setWebView(tmp);
                m.sendToTarget();
                return true;
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            if (!url.startsWith("http")) return; // blob: and data: downloads come through NauticApp.save*
            if (oldTools(url) || oldTools(cd)) { blockedTools(); return; }
            try {
                DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
                String name = URLUtil.guessFileName(url, cd, mime);
                r.setMimeType(mime);
                r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name);
                r.addRequestHeader("User-Agent", ua);
                ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(r);
                Toast.makeText(this, "Downloading " + name, Toast.LENGTH_SHORT).show();
            } catch (Exception e) { openOutside(Uri.parse(url)); }
        });

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            && !getSharedPreferences("hub", MODE_PRIVATE).getBoolean("notifyAsked", false)) {
            getSharedPreferences("hub", MODE_PRIVATE).edit().putBoolean("notifyAsked", true).apply();
            requestPermissions(new String[]{ Manifest.permission.POST_NOTIFICATIONS }, REQ_NOTIFY);
        }
        if (b != null) web.restoreState(b);
        if (!handle(getIntent()) && b == null) web.loadUrl(SITE);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); try { if (web != null) web.saveState(out); } catch (Exception e) { } }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (wantUpdate && canInstall()) { wantUpdate = false; startUpdate(); }
        // an update can't be skipped: back in the app without it, it starts again
        else if (mustUpdate && !updating) update();
        else if (System.currentTimeMillis() - lastUpdateCheck > 600000) checkUpdate();
        if (!mustUpdate && !updating) askRemoveOldTools();
    }

    // the tools are part of this app now: if the old separate UltraNautic Tools app is still on the phone, offer to
    // remove it (Android asks "Do you want to uninstall this app?"). Asked once each time the app starts.
    static boolean askedOldTools;
    void askRemoveOldTools() {
        if (askedOldTools) return;
        try { getPackageManager().getPackageInfo("com.ultranautic.tools", 0); } catch (Exception e) { return; }
        askedOldTools = true;
        try {
            new android.app.AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Remove the old Tools app")
                .setMessage("The screen recorder and every tool are inside UltraNautic Hub now, on the Tools tab. The old UltraNautic Tools app isn't needed any more.")
                .setPositiveButton("Remove it", (d, w) -> {
                    try { startActivity(new Intent(Intent.ACTION_DELETE, Uri.parse("package:com.ultranautic.tools"))); }
                    catch (Exception e) { Toast.makeText(this, "Remove UltraNautic Tools in your phone's Settings, Apps", Toast.LENGTH_LONG).show(); }
                })
                .setNegativeButton("Later", null)
                .show();
        } catch (Exception e) { }
    }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }

    // /__app/roboto-400.ttf, -500, -700: the phone's own Roboto. From Android 12 it is one file with every weight in it;
    // older phones have a file per weight
    static android.webkit.WebResourceResponse font(Uri u) {
        if (u == null || !HOST.equals(u.getHost()) || u.getPath() == null || !u.getPath().matches("/__app/roboto-[0-9]{3}\\.ttf")) return null;
        String w = u.getPath().substring(14, 17);
        String one = w.equals("700") ? "Bold" : w.equals("500") ? "Medium" : "Regular";
        String[] files = Build.VERSION.SDK_INT >= 31 ? new String[]{ "/system/fonts/Roboto-Regular.ttf" } : new String[]{ "/system/fonts/Roboto-" + one + ".ttf", "/system/fonts/Roboto-Regular.ttf" };
        for (String f : files) {
            try {
                java.io.File file = new java.io.File(f);
                if (!file.canRead()) continue;
                java.util.HashMap<String, String> h = new java.util.HashMap<>();
                h.put("Access-Control-Allow-Origin", "*"); h.put("Cache-Control", "max-age=86400");
                return new android.webkit.WebResourceResponse("font/ttf", null, 200, "OK", h, new java.io.FileInputStream(file));
            } catch (Exception e) { }
        }
        return new android.webkit.WebResourceResponse("text/plain", null, 404, "Not Found", null, new java.io.ByteArrayInputStream(new byte[0]));
    }

    void askNotify() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            && !getSharedPreferences("hub", MODE_PRIVATE).getBoolean("notifyAsked", false)) {
            getSharedPreferences("hub", MODE_PRIVATE).edit().putBoolean("notifyAsked", true).apply();
            requestPermissions(new String[]{ Manifest.permission.POST_NOTIFICATIONS }, REQ_NOTIFY); return;
        }
        try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (Exception e) { }
    }

    long versionCode() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode(); } catch (Exception e) { return 0; } }

    void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }

    @Override
    public void onBackPressed() {
        if (fullView != null) { web.getWebChromeClient().onHideCustomView(); return; }
        if (askBox.getVisibility() == View.VISIBLE && !updating && askClose.getVisibility() == View.VISIBLE) { askBox.setVisibility(View.GONE); return; }
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        moveTaskToBack(true); // keep the hub open in the background instead of closing it
    }

    // where a link goes: the hub stays here, intent: and ultranautic-hub: links are handled, the rest opens in the browser
    // the old separate UltraNautic Tools app is gone: links that would download, update or open it do nothing
    static boolean oldTools(String s) {
        String l = s == null ? "" : s.toLowerCase(java.util.Locale.US);
        return l.contains("ultranautictools") || l.contains("ultranautic-tools") || l.contains("com.ultranautic.tools");
    }
    void blockedTools() { Toast.makeText(this, "UltraNautic Tools is gone. Every tool is on the Tools tab here.", Toast.LENGTH_LONG).show(); }
    boolean route(Uri u) {
        String sc = u.getScheme() == null ? "" : u.getScheme();
        if (oldTools(u.toString())) { blockedTools(); return true; }
        if (sc.equals("ultranautic-hub")) { handle(new Intent(Intent.ACTION_VIEW, u)); return true; }
        if (sc.equals("intent")) {
            try {
                Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                if (getPackageName().equals(i.getPackage())) { handle(i); return true; }
                i.addCategory(Intent.CATEGORY_BROWSABLE); i.setComponent(null); i.setSelector(null);
                startActivity(i);
            } catch (Exception e) {
                try { String fb = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME).getStringExtra("browser_fallback_url"); if (fb != null) openOutside(Uri.parse(fb)); } catch (Exception x) { }
            }
            return true;
        }
        if ((sc.equals("https") || sc.equals("http")) && HOST.equals(u.getHost())) return false;
        if (sc.equals("about") || sc.equals("blob") || sc.equals("data") || sc.equals("javascript")) return false;
        openOutside(u);
        return true;
    }

    void openOutside(Uri u) {
        if (oldTools(String.valueOf(u))) { blockedTools(); return; }
        try { Intent i = new Intent(Intent.ACTION_VIEW, u); i.addCategory(Intent.CATEGORY_BROWSABLE); startActivity(i); }
        catch (Exception e) { Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show(); }
    }
    // the hub in the phone's browser: Chrome first (where most players have the hub), or a list of browsers
    void openHubInBrowser(String path, boolean pickBrowser) {
        Uri u = Uri.parse(SITE + path);
        Intent i = new Intent(Intent.ACTION_VIEW, u); i.addCategory(Intent.CATEGORY_BROWSABLE);
        if (pickBrowser) { try { startActivity(Intent.createChooser(i, "Open the hub in")); } catch (Exception e) { openOutside(u); } return; }
        i.setPackage("com.android.chrome");
        try { startActivity(i); } catch (Exception e) { openOutside(u); }
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); handle(i); }

    // ultranautic-hub://move?c=..&k=..  saves sent from the browser (locked; c = where they wait, k = the key)
    // ultranautic-hub://signin          S.t = the Google pass after signing in with Google in the browser
    boolean handle(Intent i) {
        if (i != null && i.hasExtra("hubGo")) {
            String js = "setTimeout(function(){window.HubChat&&HubChat.go({hubGo:" + JSONObject.quote(i.getStringExtra("hubGo")) + ",who:" + JSONObject.quote(String.valueOf(i.getStringExtra("who"))) + "})},1200)";
            i.removeExtra("hubGo");
            if (pageReady && web.getUrl() != null && web.getUrl().startsWith(SITE)) web.evaluateJavascript(js, null);
            else { pendingJs = js; if (web.getUrl() == null) web.loadUrl(SITE); }
            return true;
        }
        Uri u = i == null ? null : i.getData();
        if (u == null || !"ultranautic-hub".equals(u.getScheme())) return false;
        String host = u.getHost() == null ? "" : u.getHost();
        if (host.equals("move")) {
            String c = u.getQueryParameter("c"), k = u.getQueryParameter("k");
            if (c == null || k == null || !c.matches("[a-f0-9]{32}") || !k.matches("[A-Za-z0-9_-]{43}")) return false;
            String go = SITE + "app/move#c=" + c + "&k=" + k;
            // only straight in when the player tapped "Bring my stuff" in the app in the last hour: a link from
            // anywhere else (someone could send one) could swap their account for another, so it asks first
            if (System.currentTimeMillis() - getSharedPreferences("hub", MODE_PRIVATE).getLong("moveAsked", 0) < 3600000) web.loadUrl(go);
            else ask("Bring games, saves and a sign-in from a browser into the app? They replace the account in the app. Only say yes if you just sent them yourself.", "Bring them", () -> { askBox.setVisibility(View.GONE); web.loadUrl(go); });
            getSharedPreferences("hub", MODE_PRIVATE).edit().remove("moveAsked").apply();
            return true;
        }
        if (host.equals("signin")) {
            String t = i.getStringExtra("t");
            if (t == null) t = u.getQueryParameter("t");
            if (t == null) return false;
            String js = "window.HubAccount&&HubAccount.fromApp(" + JSONObject.quote(t) + ")";
            if (pageReady && web.getUrl() != null && web.getUrl().startsWith(SITE) && !web.getUrl().contains("/app/")) web.evaluateJavascript(js, null);
            else { pendingJs = js; web.loadUrl(SITE); }
            return true;
        }
        return false;
    }

    @Override
    protected void onActivityResult(int code, int res, Intent data) {
        super.onActivityResult(code, res, data);
        if (tools.onResult(code, res, data)) return;
        if (code == REQ_FILE && fileCb != null) {
            Uri[] out = null;
            if (res == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount(); out = new Uri[n];
                    for (int k = 0; k < n; k++) out[k] = data.getClipData().getItemAt(k).getUri();
                } else if (data.getData() != null) out = new Uri[]{ data.getData() };
            }
            fileCb.onReceiveValue(out); fileCb = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (tools.onPermissions(code)) return;
        if (code == REQ_WEBPERMS && webPerm != null) {
            ArrayList<String> ok = new ArrayList<>();
            for (String r : webPerm.getResources()) {
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) { if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ok.add(r); }
                else if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) { if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) ok.add(r); }
                else ok.add(r);
            }
            if (ok.isEmpty()) webPerm.deny(); else webPerm.grant(ok.toArray(new String[0]));
            webPerm = null;
        }
    }

    // ---------- messages from the app: a plain bar at the bottom ----------
    void buildAsk() {
        askBox = new LinearLayout(this);
        askBox.setOrientation(LinearLayout.VERTICAL);
        askBox.setPadding(dp(16), dp(12), dp(16), dp(12));
        GradientDrawable g = new GradientDrawable(); g.setColor(PANEL); g.setStroke(2, LINE);
        askBox.setBackground(g);
        askText = new TextView(this); askText.setTextColor(TX); askText.setTextSize(15);
        askBox.addView(askText);
        LinearLayout row = new LinearLayout(this);
        row.setGravity(Gravity.END);
        askClose = new Button(this); askClose.setText("Close"); askClose.setAllCaps(false); askClose.setTextColor(TX); askClose.setBackgroundColor(0); askClose.setStateListAnimator(null);
        askClose.setOnClickListener(v -> askBox.setVisibility(View.GONE));
        askBtn = new Button(this); askBtn.setAllCaps(false); askBtn.setTextColor(ACC2); askBtn.setBackgroundColor(ACC); askBtn.setStateListAnimator(null);
        row.addView(askClose, new LinearLayout.LayoutParams(-2, dp(44)));
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-2, dp(44)); bp.leftMargin = dp(8);
        row.addView(askBtn, bp);
        LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(-1, -2); rp.topMargin = dp(10);
        askBox.addView(row, rp);
        askBox.setVisibility(View.GONE);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(Math.min(dp(520), getResources().getDisplayMetrics().widthPixels - dp(24)), -2, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        lp.bottomMargin = dp(12);
        root.addView(askBox, lp);
    }
    // while an update is needed the message covers the whole app, so the hub can't be used without updating
    void cover(boolean on) {
        FrameLayout.LayoutParams lp = (FrameLayout.LayoutParams) askBox.getLayoutParams();
        if (on) { lp.width = -1; lp.height = -1; lp.bottomMargin = 0; lp.gravity = Gravity.CENTER; askBox.setGravity(Gravity.CENTER); askBox.setPadding(dp(28), dp(28), dp(28), dp(28)); askBox.setBackgroundColor(BG); }
        askBox.setLayoutParams(lp);
        askBox.setClickable(true);
    }
    void ask(String msg, String btn, Runnable r) {
        askText.setText(msg);
        askBtn.setVisibility(btn == null ? View.GONE : View.VISIBLE);
        askClose.setVisibility(View.VISIBLE);
        if (btn != null) { askBtn.setText(btn); askBtn.setOnClickListener(v -> r.run()); }
        askBox.setVisibility(View.VISIBLE);
        if (mustUpdate) cover(true);
        askBox.bringToFront();
    }

    // ---------- one-tap updates of the app itself, straight from the hub's site ----------
    void checkUpdate() {
        lastUpdateCheck = System.currentTimeMillis();
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(SITE + "app/version.txt?t=" + System.currentTimeMillis()).openConnection();
                c.setUseCaches(false); c.setConnectTimeout(8000); c.setReadTimeout(8000);
                if (c.getResponseCode() != 200) return;
                String t;
                try (java.io.BufferedReader r = new java.io.BufferedReader(new java.io.InputStreamReader(c.getInputStream()))) { t = r.readLine(); }
                // a new version updates by itself: it downloads straight away and installs (after the first update made
                // by the app itself, Android lets it install the next ones with no question at all)
                if (Long.parseLong(t.trim()) > versionCode()) runOnUiThread(() -> { mustUpdate = true; if (!updating) update(); });
            } catch (Throwable e) { }
        }).start();
    }
    boolean canInstall() { return getPackageManager().canRequestPackageInstalls(); }
    void update() {
        if (canInstall()) { startUpdate(); return; }
        // Android asks once: allow this app to install its own updates
        ask("A new version of UltraNautic Hub is ready. Allow the app to install its updates: turn on \"Allow from this source\", then come back.", "Allow", () -> {
            askBox.setVisibility(View.GONE); wantUpdate = true;
            try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
            catch (Exception e) { wantUpdate = false; openOutside(Uri.parse(SITE + "app/UltraNauticHub.apk")); }
        });
        askClose.setVisibility(View.GONE);
    }
    void startUpdate() {
        if (updating) return;
        updating = true;
        ask("Downloading the update…", null, null);
        askClose.setVisibility(View.GONE);
        new Thread(() -> {
            PackageInstaller.Session session = null;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(SITE + "app/UltraNauticHub.apk?t=" + System.currentTimeMillis()).openConnection();
                c.setUseCaches(false); c.setConnectTimeout(15000); c.setReadTimeout(30000);
                if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                long total = c.getContentLengthLong();
                PackageInstaller pi = getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(getPackageName());
                if (total > 0) sp.setSize(total);
                if (Build.VERSION.SDK_INT >= 31) sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
                int id = pi.createSession(sp);
                session = pi.openSession(id);
                try (InputStream in = c.getInputStream(); OutputStream out = session.openWrite("hub.apk", 0, total > 0 ? total : -1)) {
                    byte[] buf = new byte[65536]; long got = 0; int n, last = -1;
                    while ((n = in.read(buf)) > 0) {
                        out.write(buf, 0, n); got += n;
                        if (total > 0) { int pct = (int) (got * 100 / total); if (pct != last) { last = pct; runOnUiThread(() -> askText.setText("Downloading the update… " + pct + "%")); } }
                    }
                    session.fsync(out);
                }
                Intent done = new Intent(this, InstallDone.class);
                int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
                session.commit(PendingIntent.getBroadcast(this, id, done, fl).getIntentSender());
                session.close(); session = null;
                runOnUiThread(() -> askText.setText("Installing the update…"));
            } catch (Throwable e) {
                if (session != null) try { session.abandon(); } catch (Throwable x) { }
                runOnUiThread(() -> { updating = false; ask("The update did not download. Check your internet and try again.", "Try again", this::startUpdate); askClose.setVisibility(View.GONE); });
            }
        }).start();
    }
    void updateFailed(String why) { updating = false; ask("You need the new version of UltraNautic Hub to keep playing. Tap Update, then Update again on Android's screen." + (why == null || why.isEmpty() ? "" : " (" + why + ")"), "Update", this::startUpdate); askClose.setVisibility(View.GONE); }
    static MainActivity live;
    @Override protected void onStart() { super.onStart(); live = this; }

    // ---------- what the hub page can call: window.NauticApp ----------
    class Bridge {
        @JavascriptInterface public long version() { return versionCode(); }
        @JavascriptInterface public void openInBrowser(String url) {
            runOnUiThread(() -> { Uri u = Uri.parse(url); if ("https".equals(u.getScheme())) openOutside(u); });
        }
        // opens a page of the hub in the phone's browser (path inside the site, such as app/send.html)
        @JavascriptInterface public void openHub(String path, boolean pickBrowser) {
            if (path == null || !path.matches("[A-Za-z0-9_./?=&%-]*") || path.contains("..")) return;
            if (path.startsWith("app/send")) getSharedPreferences("hub", MODE_PRIVATE).edit().putLong("moveAsked", System.currentTimeMillis()).apply();
            runOnUiThread(() -> openHubInBrowser(path, pickBrowser));
        }
        @JavascriptInterface public void keepScreenOn(boolean on) {
            runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        }
        // screen.orientation.lock() from a game: landscape, portrait, or any (unlock)
        @JavascriptInterface public void setOrientation(String o) {
            String w = o == null ? "" : o;
            int v = w.startsWith("landscape") ? (w.endsWith("primary") ? ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE)
                : w.startsWith("portrait") ? (w.endsWith("primary") ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT)
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
            runOnUiThread(() -> setRequestedOrientation(v));
        }
        // copy and paste (the web clipboard can fail inside apps)
        @JavascriptInterface public void copy(String t) {
            runOnUiThread(() -> { android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE); if (cm != null) cm.setPrimaryClip(android.content.ClipData.newPlainText("UltraNautic Hub", t == null ? "" : t)); });
        }
        @JavascriptInterface public String paste() {
            try { android.content.ClipboardManager cm = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE); if (cm == null || !cm.hasPrimaryClip()) return ""; CharSequence c = cm.getPrimaryClip().getItemAt(0).coerceToText(MainActivity.this); return c == null ? "" : c.toString(); } catch (Exception e) { return ""; }
        }
        // navigator.share: the phone's share sheet
        @JavascriptInterface public void share(String title, String text) {
            runOnUiThread(() -> { Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_TEXT, text == null ? "" : text); if (title != null && !title.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, title); try { startActivity(Intent.createChooser(i, "Share")); } catch (Exception e) { } });
        }
        // notifications: this phone's address for the hub's server, whether they're allowed, and asking for them
        // Tools: 0 = Screen recorder, 1 = Gallery, 2 = the tools
        @JavascriptInterface public void openTools(int tab) {
            runOnUiThread(() -> startActivity(new Intent(MainActivity.this, com.ultranautic.hub.tools.MainActivity.class).putExtra("tab", Math.max(0, Math.min(2, tab)))));
        }
        // one tool straight from the hub's Tools page
        @JavascriptInterface public void openTool(String k) {
            String n = k == null ? "" : k;
            runOnUiThread(() -> {
                Class<?> c = null; Intent i;
                switch (n) {
                    case "voice": c = com.ultranautic.hub.tools.VoiceActivity.class; break;
                    case "gif": c = com.ultranautic.hub.tools.GifActivity.class; break;
                    case "sound": c = com.ultranautic.hub.tools.SoundActivity.class; break;
                    case "compress": c = com.ultranautic.hub.tools.CompressActivity.class; break;
                    case "frames": c = com.ultranautic.hub.tools.FramesActivity.class; break;
                    case "image": c = com.ultranautic.hub.tools.ImageActivity.class; break;
                    case "pdf": c = com.ultranautic.hub.tools.PdfActivity.class; break;
                    case "color": c = com.ultranautic.hub.tools.ColorActivity.class; break;
                    case "qr": c = com.ultranautic.hub.tools.QrActivity.class; break;
                }
                if (c != null) i = new Intent(MainActivity.this, c);
                else i = new Intent(MainActivity.this, com.ultranautic.hub.tools.MainActivity.class).putExtra("tab", n.equals("gallery") ? 1 : 0).putExtra("only", true);
                startActivity(i);
            });
        }
        // the Tools tab (hub/tools.js) inside the app
        @JavascriptInterface public int toolsApi() { return 1; }
        @JavascriptInterface public void toolPick(String accept, boolean multiple) { runOnUiThread(() -> tools.pick(accept, multiple)); }
        @JavascriptInterface public void toolCancel(String job) { tools.cancel(job); }
        @JavascriptInterface public void toolCompress(String job, String t, int size, int fps, int q, boolean sound) { tools.compress(job, t, size, fps, q, sound); }
        @JavascriptInterface public void toolSound(String job, String t, double a, double b, boolean wav) { tools.sound(job, t, (long) a, (long) b, wav); }
        @JavascriptInterface public void toolGif(String job, String t, double a, double b, int width, int fps, double speed, int colors, boolean dither, int loops) { tools.gif(job, t, (long) a, (long) b, width, fps, speed, colors, dither, loops); }
        @JavascriptInterface public String recPrefs() { return tools.recPrefs(); }
        @JavascriptInterface public void recSet(String k, String v) { tools.recSet(k, v); }
        @JavascriptInterface public String recState() { return tools.recState(); }
        @JavascriptInterface public void recStart() { runOnUiThread(tools::recStart); }
        @JavascriptInterface public void recStop() { runOnUiThread(tools::recStop); }
        @JavascriptInterface public void recOpenOverlay() { runOnUiThread(tools::recOpenOverlay); }
        @JavascriptInterface public void recOpenXiaomi() { runOnUiThread(tools::recOpenXiaomi); }
        @JavascriptInterface public void recOpenDevOptions() { runOnUiThread(tools::recOpenDevOptions); }
        @JavascriptInterface public String galleryList() { return tools.galleryList(); }
        @JavascriptInterface public void mediaShare(String k, String id) { tools.mediaShare(k, id); }
        @JavascriptInterface public void mediaDelete(String k, String id) { tools.mediaDelete(k, id); }
        @JavascriptInterface public void mediaTrim(String job, String k, String id, double a, double b, boolean keep) { tools.mediaTrim(job, k, id, (long) a, (long) b, keep); }
        @JavascriptInterface public String fcmToken() { if (Hub.token.isEmpty()) Hub.fetchToken(); return Hub.token; }
        @JavascriptInterface public String fcmError() { return Hub.tokenError; }
        @JavascriptInterface public boolean notifyOn() {
            android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
            return nm != null && nm.areNotificationsEnabled();
        }
        @JavascriptInterface public void askNotify() { runOnUiThread(MainActivity.this::askNotify); }
        @JavascriptInterface public void checkUpdate() { runOnUiThread(MainActivity.this::checkUpdate); }
        // a file from the page, sent in base64 pieces, saved to Download/UltraNautic
        @JavascriptInterface public boolean saveStart(String name, String mime) {
            closeDownload();
            if (oldTools(name)) { runOnUiThread(MainActivity.this::blockedTools); return false; }
            try {
                name = name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (name.isEmpty()) name = "download";
                                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, name);
                if (mime != null && !mime.isEmpty()) v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, "Download/UltraNautic");
                v.put(MediaStore.Downloads.IS_PENDING, 1);
                dlUri = getContentResolver().insert(MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), v);
                dlOut = getContentResolver().openOutputStream(dlUri);
                return true;
            } catch (Exception e) { closeDownload(); return false; }
        }
        @JavascriptInterface public void saveChunk(String b64) {
            try { if (dlOut != null) dlOut.write(Base64.decode(b64, Base64.DEFAULT)); } catch (Exception e) { closeDownload(); }
        }
        @JavascriptInterface public String saveEnd() {
            if (dlOut == null) return "";
            try {
                dlOut.close(); dlOut = null;
                ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.IS_PENDING, 0);
                getContentResolver().update(dlUri, v, null, null);
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Download/UltraNautic", Toast.LENGTH_SHORT).show());
                return "Download/UltraNautic";
            } catch (Exception e) { closeDownload(); return ""; }
        }
    }
    void closeDownload() {
        try { if (dlOut != null) dlOut.close(); } catch (Exception e) { }
        if (dlOut != null && dlUri != null) try { getContentResolver().delete(dlUri, null, null); } catch (Exception e) { }
        dlOut = null;
    }
}
