package com.ultranautic.tools;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.media.AudioManager;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

// Double-press volume down to stop recording, or to take a screenshot in Screenshots mode (works inside games). Android only lets apps see the volume
// buttons in the background through an Accessibility service. It does nothing unless a recording is running.
public class VolumeKeys extends AccessibilityService {
    final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
    boolean pending = false;
    // a single press still turns the volume down, just without the volume panel (so it isn't in the video)
    final Runnable lower = () -> {
        pending = false;
        try { ((AudioManager) getSystemService(AUDIO_SERVICE)).adjustSuggestedStreamVolume(AudioManager.ADJUST_LOWER, AudioManager.USE_DEFAULT_STREAM_TYPE, 0); } catch (Exception x) { }
    };

    @Override
    protected boolean onKeyEvent(KeyEvent e) {
        if (e.getKeyCode() != KeyEvent.KEYCODE_VOLUME_DOWN || !RecorderService.running) return false;
        if (e.getAction() != KeyEvent.ACTION_DOWN) return true;
        if (e.getRepeatCount() > 0) return true;
        if (pending) {
            h.removeCallbacks(lower);
            pending = false;
            // twice: a screenshot in Screenshots mode, otherwise stop and save
            Intent i = new Intent(this, RecorderService.class);
            if (RecorderService.shotsNow) i.setAction("shot"); else i.setAction(RecorderService.STOP);
            try { startService(i); } catch (Exception x) { }
            return true;
        }
        pending = true;
        h.postDelayed(lower, 450);
        return true;
    }

    static boolean on(android.content.Context c) {
        String s = android.provider.Settings.Secure.getString(c.getContentResolver(), android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return s != null && s.contains(c.getPackageName() + "/");
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) { }
    @Override public void onInterrupt() { }
}
