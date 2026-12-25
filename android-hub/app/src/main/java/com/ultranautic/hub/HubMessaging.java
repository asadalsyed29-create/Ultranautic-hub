package com.ultranautic.hub;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.graphics.BitmapFactory;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

// A notification from the hub's server (worker/social.js fcmSend): shown with the black hole sound and the
// UltraNautic Notifications ball; tapping it opens the right chat, profile or tab in the app.
public class HubMessaging extends FirebaseMessagingService {
    @Override
    public void onNewToken(String t) { Hub.token = t == null ? "" : t; }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        String title = d.containsKey("title") ? d.get("title") : "UltraNautic Hub";
        String body = d.containsKey("body") ? d.get("body") : "You have something new.";
        String tag = d.containsKey("tag") ? d.get("tag") : "hub";
        Hub.channel(this);
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        open.putExtra("hubGo", d.containsKey("go") ? d.get("go") : "friends");
        open.putExtra("who", d.containsKey("who") ? d.get("who") : "");
        PendingIntent pi = PendingIntent.getActivity(this, tag.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(this, Hub.CHANNEL)
            .setSmallIcon(R.drawable.ic_notify)
            .setLargeIcon(BitmapFactory.decodeResource(getResources(), R.drawable.notify_ball))
            .setColor(0xff3fd6c0)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setCategory(Notification.CATEGORY_MESSAGE)
            .setContentIntent(pi)
            .build();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm != null) try { nm.notify(tag, 1, n); } catch (SecurityException e) { }
    }
}
