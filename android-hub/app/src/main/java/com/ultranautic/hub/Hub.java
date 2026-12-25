package com.ultranautic.hub;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.media.AudioAttributes;
import android.net.Uri;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;

// Starts Firebase (only for notifications) with the hub's project written here, so the app needs no google-services
// file, makes the notification channel with the black hole sound, and fetches this phone's notification address.
public class Hub extends Application {
    static final String CHANNEL = "hub_blackhole_louder"; // a channel's sound can't change later: a new sound needs a new id
    static volatile String token = "", tokenError = "";
    static volatile long asked = 0;

    // this phone's notification address; asks Google again (at most every 20 s) until it has one
    static void fetchToken() {
        if (!token.isEmpty() || System.currentTimeMillis() - asked < 20000) return;
        asked = System.currentTimeMillis();
        try {
            FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(t -> { token = t == null ? "" : t; tokenError = ""; })
                .addOnFailureListener(e -> tokenError = String.valueOf(e.getMessage()));
        } catch (Throwable e) { tokenError = String.valueOf(e.getMessage()); }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        try {
            if (FirebaseApp.getApps(this).isEmpty()) FirebaseApp.initializeApp(this, new FirebaseOptions.Builder()
                .setApplicationId("1:204998280679:android:9b253c00d518fe00722942")
                .setApiKey("AIzaSyBuf1ENHzXBgCPH1QkrFDiZ9bnhUbKifpg")
                .setProjectId("ultranautic-a5f48")
                .setGcmSenderId("204998280679")
                .build());
            fetchToken();
        } catch (Throwable e) { }
        channel(this);
    }

    static void channel(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        for (String old : new String[] { "hub_blackhole_loud" }) if (nm.getNotificationChannel(old) != null) nm.deleteNotificationChannel(old); // older, quieter sounds
        if (nm.getNotificationChannel(CHANNEL) != null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Friends and messages", NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription("Friend requests, messages and answers to your bug reports and ideas");
        ch.setSound(Uri.parse("android.resource://" + c.getPackageName() + "/" + R.raw.blackhole_louder),
            new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }
}
