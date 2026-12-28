package de.haustierstall.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.android.billingclient.api.AccountIdentifiers;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Bruecke zwischen Spiel (kaufen.js) und Google Play. Solange das Spiel start() nicht aufruft, passiert hier gar nichts.
 * Gutgeschrieben wird nie hier, sondern erst nach der Pruefung auf dem Server. Das Spiel ruft danach fertig() auf.
 */
public class Kauf {
    private static final String[] WAREN = {"lk50", "lk200", "lk400", "lk800"};
    private final Activity app;
    private final WebView web;
    private final Map<String, ProductDetails> waren = new HashMap<>();
    private BillingClient play;
    private String spieler = "";

    Kauf(Activity app, WebView web) { this.app = app; this.web = web; }

    /** Verbinden, Preise holen und noch nicht abgeschlossene Kaeufe dieses Spielers melden. */
    @JavascriptInterface
    public void start(String uid) {
        app.runOnUiThread(() -> { spieler = uid; verbunden(() -> { preise(null); offene(); }, () -> { }); });
    }

    /** kennung braucht nur Apple */
    @JavascriptInterface
    public void kaufen(String ware, String uid, String kennung) {
        app.runOnUiThread(() -> {
            spieler = uid;
            verbunden(() -> { if (waren.containsKey(ware)) oeffnen(ware); else preise(ware); }, () -> melde("fehler", null));
        });
    }

    /** Der Server hat gutgeschrieben: verbrauchen, damit man das Paket wieder kaufen kann (macht sonst schon der Server). */
    @JavascriptInterface
    public void fertig(String token) {
        app.runOnUiThread(() -> verbunden(() -> play.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (r, t) -> { }), () -> { }));
    }

    /** Rueckgabe laeuft bei Google ueber "Vertrag widerrufen" im Spiel. Das hier oeffnet nur die Bestellungen bei Google Play. */
    @JavascriptInterface
    public void erstattung(String bestellung) {
        app.runOnUiThread(() -> {
            try { app.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/orderhistory"))); }
            catch (ActivityNotFoundException e) { /* kein Browser */ }
        });
    }

    /** Zurueck in der App: Kaeufe melden, die inzwischen bezahlt wurden */
    void wiederDa() { if (play != null && play.isReady() && !spieler.isEmpty()) offene(); }

    void ende() { if (play != null) play.endConnection(); play = null; }

    private void verbunden(Runnable dann, Runnable sonst) {
        if (play == null) play = BillingClient.newBuilder(app)
                .setListener((r, l) -> app.runOnUiThread(() -> ergebnis(r, l)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection().build();
        if (play.isReady()) { dann.run(); return; }
        final boolean[] erledigt = {false};
        play.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                app.runOnUiThread(() -> { if (erledigt[0]) return; erledigt[0] = true; if (r.getResponseCode() == BillingResponseCode.OK) dann.run(); else sonst.run(); });
            }
            @Override public void onBillingServiceDisconnected() { /* verbindet sich beim naechsten Aufruf neu */ }
        });
    }

    /** Preise holen und dem Spiel zeigen. Mit ware: danach gleich das Kauf-Fenster oeffnen. */
    private void preise(String ware) {
        List<QueryProductDetailsParams.Product> l = new ArrayList<>();
        for (String w : WAREN) l.add(QueryProductDetailsParams.Product.newBuilder().setProductId(w).setProductType(ProductType.INAPP).build());
        play.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(l).build(), (r, e) -> app.runOnUiThread(() -> {
            JSONObject o = new JSONObject();
            if (r.getResponseCode() == BillingResponseCode.OK) for (ProductDetails d : e.getProductDetailsList()) {
                if (d.getOneTimePurchaseOfferDetails() == null) continue;
                waren.put(d.getProductId(), d);
                try { o.put(d.getProductId(), d.getOneTimePurchaseOfferDetails().getFormattedPrice()); } catch (JSONException x) { /* kann nicht passieren */ }
            }
            if (o.length() > 0) rufe("kaufPreise", o);
            if (ware == null) return;
            if (waren.containsKey(ware)) oeffnen(ware); else melde("fehler", null);
        }));
    }

    private void oeffnen(String ware) {
        ProductDetails d = waren.get(ware);
        BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        ProductDetails.OneTimePurchaseOfferDetails a = d.getOneTimePurchaseOfferDetails();
        if (a != null && a.getOfferToken() != null && !a.getOfferToken().isEmpty()) p.setOfferToken(a.getOfferToken());
        List<BillingFlowParams.ProductDetailsParams> l = new ArrayList<>();
        l.add(p.build());
        BillingResult r = play.launchBillingFlow(app, BillingFlowParams.newBuilder().setProductDetailsParamsList(l).setObfuscatedAccountId(spieler).build());
        if (r.getResponseCode() != BillingResponseCode.OK) ergebnis(r, null);
    }

    private void ergebnis(BillingResult r, List<Purchase> l) {
        int c = r.getResponseCode();
        if (c == BillingResponseCode.OK) { if (l != null) for (Purchase k : l) gekauft(k, true); }
        else if (c == BillingResponseCode.USER_CANCELED) melde("abbruch", null);
        else if (c == BillingResponseCode.ITEM_ALREADY_OWNED) offene(); // der letzte Kauf ist noch nicht gutgeschrieben
        else melde("fehler", null);
    }

    private void offene() {
        play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(),
                (r, l) -> app.runOnUiThread(() -> { if (r.getResponseCode() == BillingResponseCode.OK) for (Purchase k : l) gekauft(k, false); }));
    }

    private void gekauft(Purchase k, boolean neu) {
        AccountIdentifiers a = k.getAccountIdentifiers();
        if (a != null && a.getObfuscatedAccountId() != null && !a.getObfuscatedAccountId().equals(spieler)) return; // Kauf eines anderen Kontos auf diesem Handy
        if (k.getPurchaseState() == Purchase.PurchaseState.PURCHASED) melde("ok", k.getPurchaseToken());
        else if (neu) melde("ausstehend", null);
    }

    private void melde(String art, String token) {
        JSONObject o = new JSONObject();
        try { o.put("art", art); o.put("store", "google"); if (token != null) o.put("token", token); } catch (JSONException e) { /* kann nicht passieren */ }
        rufe("kaufMeldung", o);
    }

    private void rufe(String was, JSONObject wert) { web.evaluateJavascript("window." + was + "&&" + was + "(" + wert + ")", null); }
}
