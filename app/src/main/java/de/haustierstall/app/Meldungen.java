package de.haustierstall.app;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONObject;

/** Bruecke zwischen Spiel (push-app.js) und den Benachrichtigungen von Android. */
public class Meldungen {
    static final String KANAL = "pfotania";
    static final int FRAGE = 71;
    private final Activity app;
    private final WebView web;

    Meldungen(Activity app, WebView web) {
        this.app = app;
        this.web = web;
        kanal(app);
    }

    static void kanal(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationChannel k = new NotificationChannel(KANAL, "Neues aus deinem Stall", NotificationManager.IMPORTANCE_DEFAULT);
        k.setDescription("Geburt, Hunger, Turniere, Nachrichten und Angebote");
        c.getSystemService(NotificationManager.class).createNotificationChannel(k);
    }

    /** Ohne die Firebase-Angaben (res/values/firebase.xml) bleibt alles aus. */
    @JavascriptInterface
    public boolean bereit() { return !FirebaseApp.getApps(app).isEmpty(); }

    /** granted, denied oder default (noch nicht gefragt) */
    @JavascriptInterface
    public String recht() {
        if (Build.VERSION.SDK_INT >= 33 && app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            return app.getPreferences(Context.MODE_PRIVATE).getBoolean("gefragt", false) ? "denied" : "default";
        NotificationManager m = app.getSystemService(NotificationManager.class);
        return Build.VERSION.SDK_INT < 24 || m.areNotificationsEnabled() ? "granted" : "denied";
    }

    @JavascriptInterface
    public void fragen() {
        app.runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= 33 && !"granted".equals(recht()))
                app.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, FRAGE);
            else antwort();
        });
    }

    void antwort() {
        app.getPreferences(Context.MODE_PRIVATE).edit().putBoolean("gefragt", true).apply();
        rufe("antwort", recht());
    }

    @JavascriptInterface
    public void adresse() {
        if (!bereit()) { rufe("adresse", ""); return; }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> rufe("adresse", t.isSuccessful() ? t.getResult() : ""));
    }

    @JavascriptInterface
    public void aus() { if (bereit()) FirebaseMessaging.getInstance().deleteToken(); }

    @JavascriptInterface
    public void einstellungen() {
        Intent i = Build.VERSION.SDK_INT >= 26
                ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, app.getPackageName())
                : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + app.getPackageName()));
        app.startActivity(i);
    }

    void rufe(String was, String wert) {
        app.runOnUiThread(() -> web.evaluateJavascript("window.appMeldung&&appMeldung(" + JSONObject.quote(was) + "," + JSONObject.quote(wert == null ? "" : wert) + ")", null));
    }
}
