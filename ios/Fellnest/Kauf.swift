import CryptoKit
import StoreKit
import WebKit

// Bruecke zwischen Spiel (kaufen.js) und dem App Store. Solange das Spiel start() nicht aufruft, passiert hier gar nichts.
// Gutgeschrieben wird nie hier, sondern erst nach der Pruefung auf dem Server. Das Spiel ruft danach fertig() auf.
@MainActor
final class Kauf: NSObject, WKScriptMessageHandler {
    static let waren = ["lk50", "lk200", "lk400", "lk800"]
    static let name = "pfotaniaKauf"
    // Gleiche Aufrufe wie bei Android (Kauf.java)
    static let bruecke = """
    window.PfotaniaKauf=(function(){var f=function(a){return function(x,y,z){
    window.webkit.messageHandlers.pfotaniaKauf.postMessage({art:a,x:String(x||''),y:String(y||''),z:String(z||'')})}};
    return{start:f('start'),kaufen:f('kaufen'),fertig:f('fertig'),erstattung:f('erstattung')}})();
    """

    weak var web: WKWebView?
    private var spieler = ""
    private var angebote: [String: Product] = [:]
    private var wache: Task<Void, Never>?
    private var laeuft = false

    deinit { wache?.cancel() }

    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let d = m.body as? [String: String], let art = d["art"] else { return }
        let x = d["x"] ?? ""
        Task { @MainActor in
            switch art {
            case "start": await start(x)
            case "kaufen": spieler = d["z"] ?? ""; await kaufen(x)
            case "fertig": await fertig(x)
            case "erstattung": await erstattung(x)
            default: break
            }
        }
    }

    // Apple bekommt statt der Konto-Kennung nur eine daraus errechnete UUID (dieselbe Rechnung wie in kaufen.js und worker.js)
    static func kennung(_ uid: String) -> String {
        let h = SHA.hex("pfotania:" + uid)
        func t(_ a: Int, _ b: Int) -> String { String(h[h.index(h.startIndex, offsetBy: a)..<h.index(h.startIndex, offsetBy: b)]) }
        return "\(t(0, 8))-\(t(8, 12))-5\(t(13, 16))-a\(t(17, 20))-\(t(20, 32))"
    }

    private func start(_ uid: String) async {
        spieler = Self.kennung(uid)
        if wache == nil {
            // Kaeufe, die spaeter bestaetigt werden (zum Beispiel von den Eltern)
            wache = Task { [weak self] in for await r in StoreKit.Transaction.updates { await self?.gekauft(r) } }
        }
        await preise()
        for await r in StoreKit.Transaction.unfinished { gekauft(r) }
    }

    private func preise() async {
        guard let l = try? await Product.products(for: Self.waren), !l.isEmpty else { return }
        for p in l { angebote[p.id] = p }
        rufe("kaufPreise", Dictionary(uniqueKeysWithValues: l.map { ($0.id, $0.displayPrice) }))
    }

    private func kaufen(_ ware: String) async {
        guard !laeuft, let konto = UUID(uuidString: spieler) else { melde("fehler"); return }
        laeuft = true
        defer { laeuft = false }
        if angebote[ware] == nil { await preise() }
        guard let p = angebote[ware] else { melde("fehler"); return }
        do {
            switch try await p.purchase(options: [.appAccountToken(konto)]) {
            case .success(let r): gekauft(r)
            case .userCancelled: melde("abbruch")
            case .pending: melde("ausstehend")
            @unknown default: melde("fehler")
            }
        } catch { melde("fehler") }
    }

    private func gekauft(_ r: VerificationResult<StoreKit.Transaction>) {
        guard case .verified(let t) = r, t.revocationDate == nil, Self.waren.contains(t.productID) else { return }
        guard t.appAccountToken?.uuidString.lowercased() == spieler.lowercased() else { return } // Kauf eines anderen Kontos auf diesem iPhone
        melde("ok", id: String(t.id))
    }

    private func fertig(_ id: String) async {
        for await r in StoreKit.Transaction.unfinished {
            if case .verified(let t) = r, String(t.id) == id { await t.finish() }
        }
    }

    private func erstattung(_ id: String) async {
        let szene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState == .foregroundActive }
        if let n = UInt64(id), let szene, (try? await StoreKit.Transaction.beginRefundRequest(for: n, in: szene)) != nil { return }
        if let u = URL(string: "https://reportaproblem.apple.com") { await UIApplication.shared.open(u) }
    }

    private func melde(_ art: String, id: String? = nil) {
        var o = ["art": art, "store": "apple"]
        if let id { o["id"] = id }
        rufe("kaufMeldung", o)
    }

    private func rufe(_ was: String, _ wert: [String: String]) {
        guard let d = try? JSONSerialization.data(withJSONObject: wert), let s = String(data: d, encoding: .utf8) else { return }
        web?.evaluateJavaScript("window.\(was)&&\(was)(\(s))")
    }
}

enum SHA {
    static func hex(_ s: String) -> String { SHA256.hash(data: Data(s.utf8)).map { String(format: "%02x", $0) }.joined() }
}
