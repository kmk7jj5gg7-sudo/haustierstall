import StoreKit
import StoreKitTest
import WebKit
import XCTest
@testable import Fellnest

// Nachgestellter App Store: ganzer Weg vom Aufruf im Spiel bis zum Abschluss des Kaufs
@MainActor
final class KaufTests: XCTestCase {
    func warte(_ web: WKWebView, _ js: String, _ sek: Double = 40) async throws -> Bool {
        let bis = Date().addingTimeInterval(sek)
        while Date() < bis { if try await web.evaluateJavaScript(js) as? Bool == true { return true }; try await Task.sleep(nanoseconds: 300_000_000) }
        return false
    }

    func testKennung() { XCTAssertEqual(Kauf.kennung("TestUid123"), "3d89f4ba-933b-5f22-ab6b-63044917d35c") }

    func testKauf() async throws {
        let s = try SKTestSession(configurationFileNamed: "Kauf")
        s.resetToDefaultState(); s.disableDialogs = true; s.clearTransactions()
        let e = WKWebViewConfiguration(), kauf = Kauf()
        e.userContentController.addUserScript(WKUserScript(source: Kauf.bruecke, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        e.userContentController.add(kauf, name: Kauf.name)
        let web = WKWebView(frame: .zero, configuration: e); kauf.web = web
        web.loadHTMLString("<script>var M=[],PR=null;function kaufMeldung(m){M.push(m)}function kaufPreise(p){PR=p}</script>", baseURL: nil)
        let da = try await warte(web, "typeof M!=='undefined'&&!!window.PfotaniaKauf"); XCTAssertTrue(da, "Seite")
        _ = try await web.evaluateJavaScript("PfotaniaKauf.start('TestUid123');1")
        let pr = try await warte(web, "!!PR&&/3,49/.test(PR.lk200)"); XCTAssertTrue(pr, "Preise")
        _ = try await web.evaluateJavaScript("PfotaniaKauf.kaufen('lk200','TestUid123','3d89f4ba-933b-5f22-ab6b-63044917d35c');1")
        let ok = try await warte(web, "M.some(function(m){return m.art==='ok'&&m.store==='apple'&&/^[0-9]+$/.test(m.id)})"); XCTAssertTrue(ok, "gekauft")
        var offen = 0; for await _ in StoreKit.Transaction.unfinished { offen += 1 }
        XCTAssertEqual(offen, 1, "vor der Gutschrift noch offen")
        // Neustart: der offene Kauf wird noch einmal gemeldet, bei einem anderen Konto nicht
        _ = try await web.evaluateJavaScript("ID=M[0].id;M=[];PfotaniaKauf.start('AnderesKonto1');1")
        try await Task.sleep(nanoseconds: 3_000_000_000)
        let fremd = try await web.evaluateJavaScript("M.length") as? Int; XCTAssertEqual(fremd, 0, "anderes Konto")
        _ = try await web.evaluateJavaScript("PfotaniaKauf.start('TestUid123');1")
        let wieder = try await warte(web, "M.some(function(m){return m.id===ID})"); XCTAssertTrue(wieder, "noch einmal gemeldet")
        _ = try await web.evaluateJavaScript("PfotaniaKauf.fertig(ID);1"); try await Task.sleep(nanoseconds: 2_000_000_000)
        offen = 0; for await _ in StoreKit.Transaction.unfinished { offen += 1 }
        XCTAssertEqual(offen, 0, "abgeschlossen")
        _ = try await web.evaluateJavaScript("M=[];PfotaniaKauf.kaufen('gibtsnicht','TestUid123','3d89f4ba-933b-5f22-ab6b-63044917d35c');1")
        let f = try await warte(web, "M.some(function(m){return m.art==='fehler'})"); XCTAssertTrue(f, "unbekannte Ware")
    }
}
