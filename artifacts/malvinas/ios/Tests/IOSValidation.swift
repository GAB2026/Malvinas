import XCTest
import UIKit
import WebKit
import CoreLocation

/// Hosted in the real App. No replacement geocoder, React app or Capacitor bridge.
final class IOSValidation: XCTestCase {
    @MainActor private var root: UIViewController {
        UIApplication.shared.windows.first(where: { $0.isKeyWindow })!.rootViewController!
    }

    @MainActor private func findWebView(_ view: UIView) -> WKWebView? {
        if let webView = view as? WKWebView { return webView }
        return view.subviews.compactMap { findWebView($0) }.first
    }

    @MainActor private func js(_ body: String) async throws -> Any {
        let webView = try XCTUnwrap(findWebView(root.view))
        return try await withCheckedThrowingContinuation { continuation in
            webView.callAsyncJavaScript(body, arguments: [:], in: nil, in: .page) { result in
                continuation.resume(with: result)
            }
        }
    }

    @MainActor private func until(_ expression: String, seconds: Int = 30) async throws {
        for _ in 0..<(seconds * 5) {
            if (try? await js("return !!(\(expression))")) as? Bool == true { return }
            try await Task.sleep(nanoseconds: 200_000_000)
        }
        XCTFail("Timed out: \(expression)")
        throw NSError(domain: "IOSValidation", code: 1)
    }

    @MainActor private func ready() async throws {
        XCTAssertTrue(String(describing: type(of: root)).contains("LocalBridgeViewController"))
        try await until("document.querySelector('[data-testid=\"button-refresh\"]')")
        try await until("!document.querySelector('[data-testid=\"button-refresh\"]').disabled", seconds: 60)
        let registered = try await js("return window.Capacitor.isPluginAvailable('LocalGeocoder')")
        XCTAssertEqual(registered as? Bool, true)
    }

    @MainActor private func click(_ selector: String) async throws {
        _ = try await js("document.querySelector(\(quoted(selector))).click(); return true")
        try await Task.sleep(nanoseconds: 300_000_000)
    }

    private func quoted(_ text: String) -> String {
        let data = try! JSONSerialization.data(withJSONObject: [text])
        return String(data: data, encoding: .utf8)!.dropFirst().dropLast().description
    }

    @MainActor private func input(_ name: String, _ value: String) async throws {
        _ = try await js("""
        const el = document.querySelector('[data-testid="input-manual-\(name)"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, \(quoted(value)));
        el.dispatchEvent(new Event('input', {bubbles:true}));
        return true;
        """)
    }

    @MainActor private func manual() async throws {
        // Trigger the real GPS denied -> IP unavailable -> manual form fallback
        // without adding extra UI buttons to the app screen.
        _ = try await js("""
        if (!window.__origFetchForValidation) {
          window.__origFetchForValidation = window.fetch;
          window.fetch = (input, options) => String(input).includes('get.geojs.io')
            ? Promise.reject(new TypeError('Simulated IP network unavailable'))
            : window.__origFetchForValidation(input, options);
        }
        return true;
        """)
        let alreadyOpen = try await js("return !!document.querySelector('[data-testid=\"manual-form\"]')")
        if (alreadyOpen as? Bool) != true {
            try await click("[data-testid=\"button-refresh\"]")
        }
        try await until("document.querySelector('[data-testid=\"manual-form\"]')")
    }

    @MainActor func testGrantedGPS() async throws {
        try await ready()
        let result = try await js("""
        const p = await window.Capacitor.nativePromise('Geolocation','getCurrentPosition',
          {enableHighAccuracy:true, timeout:15000, maximumAge:0});
        return p.coords.latitude;
        """)
        XCTAssertEqual(try XCTUnwrap(result as? Double), -34.6037, accuracy: 0.01)
        let body = try await js("return document.body.textContent")
        XCTAssertFalse((body as? String ?? "").contains("GPS preciso"))
    }

    @MainActor func testDeniedManualArrivalAndShare() async throws {
        try await ready()
        let denied = try await js("""
        try {
          await window.Capacitor.nativePromise('Geolocation','getCurrentPosition',{timeout:3000});
          return 'unexpected-success';
        } catch(e) { return String(e.code); }
        """)
        XCTAssertEqual(denied as? String, "OS-PLUG-GLOC-0003")

        // Actual JS -> registered Swift -> JS rejection, not a mocked implementation.
        for (method, options, code) in [
            ("reverse", "{lat:91,lon:0}", "invalid-coordinates"),
            ("search", "{query:' '}", "invalid-query")
        ] {
            let result = try await js("""
            try {
              await window.Capacitor.nativePromise('LocalGeocoder','\(method)',\(options));
              return 'unexpected-success';
            } catch(e) { return String(e.code); }
            """)
            XCTAssertEqual(result as? String, code)
        }

        try await manual()
        // Search in the real web UI, backed by Apple's network service.
        try await input("city", "Buenos Aires, Argentina")
        try await click("[data-testid=\"button-search-city\"]")
        try await until("!document.querySelector('[data-testid=\"manual-form\"]')", seconds: 30)
        let label = try await js("return document.body.textContent")
        XCTAssertTrue((label as? String ?? "").contains("Buenos Aires"))

        try await manual()
        try await Task.sleep(nanoseconds: 1_100_000_000)
        try await input("city", "zzqxxvvzznonexistentplace999999")
        try await click("[data-testid=\"button-search-city\"]")
        try await until("document.querySelector('[data-testid=\"manual-form-error\"]')", seconds: 30)
        let notFound = try await js("return document.querySelector('[data-testid=\"manual-form-error\"]').textContent")
        XCTAssertTrue((notFound as? String ?? "").contains("No se encontró"))

        for (lat, lon, place) in [
            ("-51,6938", "-57,86", true),  // Puerto Argentino
            ("-51.617", "-59.523", false), // Gran Malvina
            ("-52.916", "-59.2", false)    // Beauchêne
        ] {
            try await manual()
            _ = try await js("[...document.querySelectorAll('button')].find(b=>b.textContent==='Coordenadas').click(); return true")
            try await input("lat", "51abc")
            try await input("lon", lon)
            try await click("[data-testid=\"button-confirm-coords\"]")
            try await until("document.querySelector('[data-testid=\"manual-form-error\"]')")
            try await input("lat", lat)
            try await click("[data-testid=\"button-confirm-coords\"]")
            try await until("document.querySelector('[data-testid=\"arrival-recognition\"]')")
            let hasPlace = try await js("return !!document.querySelector('[data-testid=\"arrival-place\"]')")
            XCTAssertEqual(hasPlace as? Bool, place)
            if place {
                let text = try await js("return document.querySelector('[data-testid=\"arrival-place\"]').textContent")
                XCTAssertEqual(text as? String, "Lugar: Puerto Argentino")
            }
        }

        try await click("[data-testid=\"button-share\"]")
        try await until("document.querySelector('img[alt=\"Vista previa de la historia\"]')?.naturalWidth === 1080")
        let size = try await js("""
        const img = document.querySelector('img[alt="Vista previa de la historia"]');
        return img.naturalHeight;
        """)
        XCTAssertEqual(size as? Int, 1920)

        // Verify files made by the real React handlers and actual native share sheet.
        for (title, height) in [("Compartir historia", 1920), ("Compartir para Feed (4:5)", 1350)] {
            _ = try await js("[...document.querySelectorAll('button')].find(b=>b.textContent===\(quoted(title))).click(); return true")
            for _ in 0..<100 {
                if root.presentedViewController is UIActivityViewController { break }
                try await Task.sleep(nanoseconds: 200_000_000)
            }
            let sheet = try XCTUnwrap(root.presentedViewController as? UIActivityViewController)
            let cache = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
            let files = try FileManager.default.contentsOfDirectory(at: cache, includingPropertiesForKeys: nil)
                .filter { $0.lastPathComponent.hasPrefix("malvinas-") }
            let file = try XCTUnwrap(files.first)
            let image = try XCTUnwrap(UIImage(contentsOfFile: file.path))
            XCTAssertEqual(image.size.width, 1080)
            XCTAssertEqual(image.size.height, CGFloat(height))
            // Simulate the share controller's documented cancellation callback.
            sheet.completionWithItemsHandler?(nil, false, nil, nil)
            await withCheckedContinuation { continuation in
                sheet.dismiss(animated: false) { continuation.resume() }
            }
            try await until("[...document.querySelectorAll('button')].find(b=>b.textContent==='Compartir historia')?.disabled === false")
            XCTAssertFalse(FileManager.default.fileExists(atPath: file.path))
        }
        let webView = try XCTUnwrap(findWebView(root.view))
        let snapshot = try await webView.takeSnapshot(configuration: nil)
        let attachment = XCTAttachment(image: snapshot)
        attachment.lifetime = .keepAlways
        add(attachment)

        // Denied native GPS + unavailable IP: test the real fallback to manual input.
        // Only the IP network failure is injected, not GPS, geocoding or app logic.
        webView.configuration.userContentController.addUserScript(WKUserScript(source: """
        const originalFetch = window.fetch;
        window.fetch = (input, options) => String(input).includes('get.geojs.io')
          ? Promise.reject(new TypeError('Simulated IP network unavailable'))
          : originalFetch(input, options);
        """, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        webView.reload()
        try await ready()
        try await until("document.querySelector('[data-testid=\"manual-form\"]')")
    }
}
