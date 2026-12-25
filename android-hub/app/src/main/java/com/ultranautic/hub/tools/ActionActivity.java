package com.ultranautic.hub.tools;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

// A see-through screen opened by the notification's buttons. Opening it closes the notification panel;
// it passes the button on to the recorder and closes straight away.
public class ActionActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        String what = getIntent().getStringExtra("do");
        Intent i = new Intent(this, RecorderService.class);
        if ("stop".equals(what)) i.setAction(RecorderService.STOP).putExtra("shade", true);
        else i.setAction(what).putExtra("panel", true);
        try { startService(i); } catch (Exception e) { }
        finish();
        overridePendingTransition(0, 0);
    }
}
