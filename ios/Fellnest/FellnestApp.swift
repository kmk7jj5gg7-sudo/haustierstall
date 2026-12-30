import SwiftUI
import WebKit

@main
struct FellnestApp: App {
    var body: some Scene {
        WindowGroup {
            Spielfenster().ignoresSafeArea()
        }
    }
}

// Liefert die Spieldateien aus der App selbst: pfotania://spiel/index.html -> assets/index.html
final class Spieldateien: NSObject, WKURLSchemeHandler {
    static let schema = "pfotania"
    static let ordner = Bundle.main.resourceURL!.appendingPathComponent("assets").standardizedFileURL
    private static let arten = ["html": "text/html", "js": "text/javascript", "png": "image/png", "webp": "image/webp",
                                "jpg": "image/jpeg", "json": "application/json", "css": "text/css", "svg": "image/svg+xml"]

    func webView(_ web: WKWebView, start auftrag: WKURLSchemeTask) {
        let url = auftrag.request.url!
        let pfad = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let datei = Self.ordner.appendingPathComponent(String(pfad.dropFirst())).standardizedFileURL
        let da = datei.path.hasPrefix(Self.ordner.path + "/") ? try? Data(contentsOf: datei) : nil
        let art = Self.arten[datei.pathExtension.lowercased()] ?? "application/octet-stream"
        let kopf = ["Content-Type": art.hasPrefix("text/") ? art + "; charset=utf-8" : art,
                    "Content-Length": String(da?.count ?? 0), "Access-Control-Allow-Origin": "*"]
        auftrag.didReceive(HTTPURLResponse(url: url, statusCode: da == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: kopf)!)
        auftrag.didReceive(da ?? Data())
        auftrag.didFinish()
    }

    func webView(_ web: WKWebView, stop auftrag: WKURLSchemeTask) {}
}

// Zeigt das Spiel. Es liegt fest in der App; nur Konten und Spielstaende kommen aus dem Netz.
struct Spielfenster: UIViewRepresentable {
    static let spiel = URL(string: "pfotania://spiel/index.html")!
    // Firebase sucht beim Start ein Google-Anmeldefenster, das wir nicht benutzen und das ausserhalb von https lange haengt
    static let ohneGoogleFenster = #"[{"trigger":{"url-filter":"^https://apis\\.google\\.com/"},"action":{"type":"block"}}]"#

    // Solange das Kaufen aus ist (KAUF_AN), steht in der iPhone-App nichts mit Geld-Preisen
    static let ohneGeld = """
    (function(){if(window.KAUF_AN)return;function weg(){var l=document.getElementById('lkauf');if(l)l.style.display='none';document.querySelectorAll('button[disabled]').forEach(function(b){
    if(b.textContent.indexOf('€')>-1){(b.closest('.card')||b).style.display='none'}});
    document.querySelectorAll('.card.mut').forEach(function(c){
    if(c.textContent.indexOf('Bezahlen mit Geld')>-1&&c.innerHTML.indexOf('Bezahlen mit Geld geht noch nicht.')>-1)
    c.innerHTML=c.innerHTML.replace('Bezahlen mit Geld geht noch nicht.','')})}
    new MutationObserver(weg).observe(document.documentElement,{childList:true,subtree:true});weg()})();
    """

    func makeCoordinator() -> Waechter { Waechter() }

    func makeUIView(context: Context) -> WKWebView {
        let einstellungen = WKWebViewConfiguration()
        einstellungen.userContentController.addUserScript(
            WKUserScript(source: Self.ohneGeld, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        let kauf = context.coordinator.kauf
        einstellungen.userContentController.addUserScript(
            WKUserScript(source: Kauf.bruecke, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        einstellungen.userContentController.add(kauf, name: Kauf.name)
        einstellungen.setURLSchemeHandler(Spieldateien(), forURLScheme: Spieldateien.schema)
        let web = WKWebView(frame: .zero, configuration: einstellungen)
        kauf.web = web
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.scrollView.contentInsetAdjustmentBehavior = .never
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "ohneGoogleFenster",
                                                                encodedContentRuleList: Self.ohneGoogleFenster) { regel, _ in
            if let regel { web.configuration.userContentController.add(regel) }
            web.load(URLRequest(url: Self.spiel))
            #if DEBUG
            Probe.starte(web)
            #endif
        }
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}
}

@MainActor
final class Waechter: NSObject, WKNavigationDelegate, WKUIDelegate {
    let kauf = Kauf()

    // Fremde Links oeffnen in Safari bzw. Mail
    func webView(_ web: WKWebView, decidePolicyFor aktion: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = aktion.request.url, aktion.navigationType == .linkActivated,
           url.host != Spielfenster.spiel.host {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ web: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError error: Error) {
        let seite = """
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <body style="font:18px -apple-system;text-align:center;padding:40vh 24px;color:#17384d">
        <p>Das Spiel konnte nicht starten.</p>
        <a href="\(Spielfenster.spiel.absoluteString)" style="font-size:20px">Nochmal versuchen</a></body>
        """
        web.loadHTMLString(seite, baseURL: nil)
    }

    func webViewWebContentProcessDidTerminate(_ web: WKWebView) { web.load(URLRequest(url: Spielfenster.spiel)) }

    private func zeige(_ fenster: UIAlertController) -> Bool {
        let szene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        guard var oben = szene?.windows.first(where: { $0.isKeyWindow })?.rootViewController else { return false }
        while let weiter = oben.presentedViewController { oben = weiter }
        oben.present(fenster, animated: true)
        return true
    }

    func webView(_ web: WKWebView, runJavaScriptAlertPanelWithMessage text: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        if !zeige(a) { completionHandler() }
    }

    func webView(_ web: WKWebView, runJavaScriptConfirmPanelWithMessage text: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        if !zeige(a) { completionHandler(false) }
    }

    func webView(_ web: WKWebView, runJavaScriptTextInputPanelWithPrompt text: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        if !zeige(a) { completionHandler(nil) }
    }
}

#if DEBUG
// Nur fuer den Test im Simulator (PROBE=1): Startseite, Bilder und ein Gastkonto, das gleich wieder geloescht wird
enum Probe {
    static func starte(_ web: WKWebView, _ versuch: Int = 0) {
        guard ProcessInfo.processInfo.environment["PROBE"] == "1" else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 20) {
            web.callAsyncJavaScript("""
            const t0 = Date.now(); while (Date.now() - t0 < 120000 && (typeof IMG === 'undefined' || document.readyState !== 'complete')) await new Promise(r => setTimeout(r, 500));
            if (typeof IMG === 'undefined') return JSON.stringify({ nichtGeladen: location.href, stand: document.readyState, html: document.documentElement.outerHTML.slice(0, 300) });
            await new Promise(r => setTimeout(r, 4000));
            const o = { geladenNach: Date.now() - t0, titel: document.title, ort: location.href, sicher: isSecureContext, version: window.FN_VERSION,
              login: !!document.querySelector('#login'), firebase: typeof firebase, netz: await fetch('https://www.gstatic.com/generate_204', { mode: 'no-cors' }).then(() => 'ok', e => String(e)), teilen: !!navigator.share };
            const bild = await new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 4;
              const x = c.getContext('2d'); x.drawImage(i, 0, 0, 4, 4); x.getImageData(0, 0, 1, 1); r('ok ' + i.width) } catch (e) { r('canvas ' + e.name) } }; i.onerror = () => r('fehlt'); i.src = IMG.falt });
            o.bild = bild;
            try { localStorage.setItem('probe', '1'); o.speicher = localStorage.getItem('probe'); localStorage.removeItem('probe') } catch (e) { o.speicher = e.name }
            const zeit = (p, n) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error('zu langsam ' + n)), 20000))]);
            try { const P = firebase.initializeApp(FIREBASE_CONFIG, 'probe' + Date.now()); const t = performance.now(); const u = (await zeit(P.auth().signInAnonymously(), 'Anmeldung')).user; o.anmeldung = Math.round(performance.now() - t) + ' ms';
              try { const s = await zeit(P.firestore().doc('data/users/' + u.uid + '/probe').get(), 'Datenbank'); o.datenbank = 'ok ' + s.exists } catch (e) { o.datenbank = e.code || e.message }
              await zeit(u.delete(), 'Loeschen'); o.geloescht = true } catch (e) { o.fehler = e.code || e.message }
            return JSON.stringify(o)
            """, arguments: [:], in: nil, in: .page) { r in
                let text: String
                switch r { case .success(let v): text = v as? String ?? "leer"; case .failure(let e):
                    if versuch < 5 { starte(web, versuch + 1); return }
                    text = "FEHLER " + String(describing: e) }
                try? text.write(to: FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("probe.txt"), atomically: true, encoding: .utf8)
            }
        }
    }
}
#endif
