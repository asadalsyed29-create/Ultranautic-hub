package com.ultranautic.hub;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;

// Android's answer after the app hands it an update: show its "Update this app?" screen, or say what went wrong.
public class InstallDone extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
            Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
            if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { ctx.startActivity(confirm); } catch (Exception e) { } }
            return;
        }
        if (st == PackageInstaller.STATUS_SUCCESS) return; // Android restarts the app as the new version
        MainActivity a = MainActivity.live;
        String why = st == PackageInstaller.STATUS_FAILURE_ABORTED ? "" : i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        if (a != null) a.runOnUiThread(() -> a.updateFailed(why));
    }
}
