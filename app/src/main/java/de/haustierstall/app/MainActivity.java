package de.haustierstall.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.FrameLayout;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
    private Meldungen meldungen;

    @Override
    public void onRequestPermissionsResult(int nr, String[] rechte, int[] ergebnis) {
        super.onRequestPermissionsResult(nr, rechte, ergebnis);
        if (nr == Meldungen.FRAGE && meldungen != null) meldungen.antwort();
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        WebView w = new WebView(this);
        w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setDomStorageEnabled(true);
        meldungen = new Meldungen(this, w);
        w.addJavascriptInterface(meldungen, "PfotaniaApp");
        w.setWebViewClient(new WebViewClient() {
            // Fremde Seiten oeffnet der Browser, damit nur das Spiel selbst die Bruecke benutzen kann
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if ("appassets.androidplatform.net".equals(r.getUrl().getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { /* keine passende App */ }
                return true;
            }
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
        });
        // Ab Android 15 liegt die App unter Status- und Navigationsleiste: Rand freihalten
        FrameLayout rahmen = new FrameLayout(this);
        rahmen.setBackgroundColor(0xFFDFF1FB);
        rahmen.addView(w);
        setContentView(rahmen);
        if (Build.VERSION.SDK_INT >= 30) {
            rahmen.setOnApplyWindowInsetsListener((v, in) -> {
                Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
            int hell = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(hell, hell);
        }
        w.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }
}
