package com.ultranautic.hub;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;

import com.google.androidbrowserhelper.trusted.DelegationService;

// Hub notifications arrive here from Chrome. They are posted on our own channel,
// which plays the black hole sound instead of the phone's default sound.
public class HubDelegationService extends DelegationService {
    static final String CHANNEL = "hub_alerts_blackhole";

    @Override
    public boolean onNotifyNotificationWithChannel(String tag, int id, Notification n, String channelName) {
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null || !nm.areNotificationsEnabled()) return false;
        Uri sound = Uri.parse("android.resource://" + getPackageName() + "/" + R.raw.blackhole);
        if (Build.VERSION.SDK_INT >= 26) {
            if (nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, getString(R.string.channel_name), NotificationManager.IMPORTANCE_HIGH);
                ch.setSound(sound, new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                ch.enableVibration(true);
                nm.createNotificationChannel(ch);
            }
            if (nm.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
            n = Notification.Builder.recoverBuilder(this, n).setChannelId(CHANNEL).build();
        } else {
            n = Notification.Builder.recoverBuilder(this, n).setSound(sound).build();
        }
        nm.notify(tag, id, n);
        return true;
    }
}
