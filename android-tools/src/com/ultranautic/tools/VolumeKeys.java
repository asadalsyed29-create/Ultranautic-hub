package com.ultranautic.tools;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
import android.media.AudioManager;
import android.view.KeyEvent;
import android.view.accessibility.AccessibilityEvent;

// Double-press volume down to stop recording (works inside games). Android only lets apps see the volume
// buttons in the background through an Accessibility service. It does nothing unless a recording is running.
public class VolumeKeys extends AccessibilityService {
    long lastDown = 0;

    @Override
    protected boolean onKeyEvent(KeyEvent e) {
        if (e.getKeyCode() != KeyEvent.KEYCODE_VOLUME_DOWN || !RecorderService.running) return false;
        if (!UI.prefs(this).getBoolean("volStop", true)) return false;
        if (e.getAction() != KeyEvent.ACTION_DOWN || e.getRepeatCount() > 0) return false;
        long now = e.getEventTime();
        if (now - lastDown < 450) {
            lastDown = 0;
            // undo the first press's volume step, then stop and save
            try { ((AudioManager) getSystemService(AUDIO_SERVICE)).adjustSuggestedStreamVolume(AudioManager.ADJUST_RAISE, AudioManager.USE_DEFAULT_STREAM_TYPE, 0); } catch (Exception x) { }
            try { startService(new Intent(this, RecorderService.class).setAction(RecorderService.STOP).putExtra("shade", true)); } catch (Exception x) { }
            return true;
        }
        lastDown = now;
        return false;
    }

    static boolean on(android.content.Context c) {
        String s = android.provider.Settings.Secure.getString(c.getContentResolver(), android.provider.Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return s != null && s.contains(c.getPackageName() + "/");
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) { }
    @Override public void onInterrupt() { }
}
