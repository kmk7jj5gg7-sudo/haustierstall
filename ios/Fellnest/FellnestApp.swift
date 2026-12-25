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

// Zeigt das Spiel. Es wird aus dem Netz geladen: Aenderungen kommen ohne neue App-Version an.
struct Spielfenster: UIViewRepresentable {
    static let spiel = URL(string: "https://kmk7jj5gg7-sudo.github.io/haustierstall/")!

    // In der iPhone-App darf nichts mit Geld-Preisen stehen (Apple erlaubt nur eigene In-App-Kaeufe)
    static let ohneGeld = """
    (function(){function weg(){document.querySelectorAll('button[disabled]').forEach(function(b){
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
        let web = WKWebView(frame: .zero, configuration: einstellungen)
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.load(URLRequest(url: Self.spiel))
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {}
}

final class Waechter: NSObject, WKNavigationDelegate, WKUIDelegate {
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
        <p>Keine Verbindung. Fellnest braucht Internet.</p>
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
