package com.ultranautic.hub.tools;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

import java.util.ArrayList;

// What every tool screen shares: pick files, run the work in the background with a progress bar, then show where it was saved.
public abstract class ToolActivity extends Activity {
    LinearLayout col;
    ProgressBar bar;
    TextView status, pickedText;
    Button go, openBtn, cancelBtn;
    final ArrayList<Uri> picked = new ArrayList<>();
    volatile boolean cancel = false, busy = false;
    Uri lastOut;
    String lastMime;
    static final int REQ_PICK = 40;

    interface Job { void run() throws Exception; }

    abstract String title();
    abstract void build();          // add the tool's own rows to col
    abstract void start();          // the main button
    String goName() { return "Make"; }
    void onPicked() { }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        col = UI.page(this, title());
        build();
        go = UI.button(this, goName(), true);
        go.setOnClickListener(v -> { if (!busy) start(); });
        LinearLayout row = new LinearLayout(this);
        row.addView(go);
        cancelBtn = UI.button(this, "Cancel", false);
        cancelBtn.setVisibility(View.GONE);
        cancelBtn.setOnClickListener(v -> cancel = true);
        LinearLayout.LayoutParams cl = new LinearLayout.LayoutParams(-2, -2); cl.leftMargin = UI.dp(this, 8);
        row.addView(cancelBtn, cl);
        UI.add(col, row, 18);
        bar = UI.progress(this);
        UI.add(col, bar, 12);
        status = UI.text(this, "", 14, UI.DIM, false);
        UI.add(col, status, 8);
        openBtn = UI.button(this, "Open", false);
        openBtn.setVisibility(View.GONE);
        openBtn.setOnClickListener(v -> { if (lastOut != null) UI.open(this, lastOut, lastMime); });
        LinearLayout.LayoutParams ol = new LinearLayout.LayoutParams(-2, -2); ol.topMargin = UI.dp(this, 8);
        col.addView(openBtn, ol);
    }

    // "Pick a video" row: a button and the picked file's name
    View pickRow(String label, String mime, boolean multi) {
        LinearLayout b = UI.box(this);
        Button p = UI.button(this, label, false);
        p.setOnClickListener(v -> pick(mime, multi));
        b.addView(p, new LinearLayout.LayoutParams(-2, -2));
        pickedText = UI.text(this, "Nothing picked yet.", 14, UI.DIM, false);
        LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-1, -2); l.topMargin = UI.dp(this, 8);
        b.addView(pickedText, l);
        return b;
    }

    void pick(String mime, boolean multi) {
        Intent i = new Intent(Intent.ACTION_GET_CONTENT);
        i.setType(mime);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        if (multi) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(Intent.createChooser(i, null), REQ_PICK); }
        catch (Exception e) { status.setText("No app on this phone can pick files."); }
    }

    @Override
    protected void onActivityResult(int code, int res, Intent data) {
        if (code != REQ_PICK || res != RESULT_OK || data == null) return;
        picked.clear();
        ClipData cd = data.getClipData();
        if (cd != null) for (int i = 0; i < cd.getItemCount(); i++) picked.add(cd.getItemAt(i).getUri());
        else if (data.getData() != null) picked.add(data.getData());
        if (pickedText != null) {
            if (picked.size() == 1) pickedText.setText(UI.nameOf(this, picked.get(0)));
            else pickedText.setText(picked.size() + " files picked");
        }
        openBtn.setVisibility(View.GONE);
        status.setText("");
        onPicked();
    }

    boolean need() { if (picked.isEmpty()) { status.setText("Pick a file first."); return false; } return true; }

    void work(String msg, Job j) {
        busy = true; cancel = false;
        go.setEnabled(false);
        cancelBtn.setVisibility(View.VISIBLE);
        openBtn.setVisibility(View.GONE);
        bar.setProgress(0); bar.setVisibility(View.VISIBLE);
        status.setText(msg);
        new Thread(() -> {
            String err = null;
            try { j.run(); } catch (Throwable e) { err = cancel ? "Cancelled." : "That did not work: " + e.getMessage(); }
            final String fe = err;
            runOnUiThread(() -> {
                busy = false;
                go.setEnabled(true);
                cancelBtn.setVisibility(View.GONE);
                bar.setVisibility(View.GONE);
                if (fe != null) status.setText(fe);
            });
        }).start();
    }

    void progress(float f) { runOnUiThread(() -> bar.setProgress((int) (Math.max(0, Math.min(1, f)) * 1000))); }
    void say(String s) { runOnUiThread(() -> status.setText(s)); }
    void check() throws Exception { if (cancel) throw new Exception("cancelled"); }

    void done(String msg, Uri out, String mime) {
        runOnUiThread(() -> {
            status.setText(msg);
            lastOut = out; lastMime = mime;
            openBtn.setVisibility(out != null ? View.VISIBLE : View.GONE);
        });
    }

    String baseName(Uri u) {
        String n = UI.nameOf(this, u);
        int dot = n.lastIndexOf('.');
        return dot > 0 ? n.substring(0, dot) : n;
    }

    @Override
    protected void onDestroy() { cancel = true; super.onDestroy(); }
}
