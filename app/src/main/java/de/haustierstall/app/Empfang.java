package de.haustierstall.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** Ist das Spiel offen, zeigt Android die Meldung nicht von selbst. Dann machen wir es hier. */
public class Empfang extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(RemoteMessage m) {
        RemoteMessage.Notification n = m.getNotification();
        if (n == null) return;
        Meldungen.kanal(this);
        Intent i = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent p = PendingIntent.getActivity(this, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, Meldungen.KANAL) : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_notiz).setColor(0xFF1B75B9).setContentTitle(n.getTitle()).setContentText(n.getBody())
                .setStyle(new Notification.BigTextStyle().bigText(n.getBody())).setAutoCancel(true).setContentIntent(p);
        getSystemService(NotificationManager.class).notify(n.getTag(), 1, b.build());
    }
}
