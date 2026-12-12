import Capacitor
import CoreLocation
import UIKit

/// Register app-local plugins explicitly; package plugin discovery does not find them.
@objc(LocalBridgeViewController)
class LocalBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(LocalGeocoderPlugin())
    }
}

/// CLGeocoder also supports iOS 15–25. It remains available (deprecated) on iOS 26.
@objc(LocalGeocoderPlugin)
class LocalGeocoderPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "LocalGeocoderPlugin"
    let jsName = "LocalGeocoder"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "reverse", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "search", returnType: CAPPluginReturnPromise)
    ]

    private let geocoder = CLGeocoder()
    private var activeRequest: UUID?
    private var lastRequestAt = Date.distantPast
    private var cachedPlaces: [String: JSObject] = [:]

    @objc func reverse(_ call: CAPPluginCall) {
        guard let lat = call.getDouble("lat"), let lon = call.getDouble("lon"),
              lat.isFinite, lon.isFinite, abs(lat) <= 90, abs(lon) <= 180 else {
            call.reject("Coordenadas inválidas", "invalid-coordinates")
            return
        }
        let key = "reverse:\(lat),\(lon)"
        perform(call, key: key) { completion in
            self.geocoder.reverseGeocodeLocation(
                CLLocation(latitude: lat, longitude: lon),
                preferredLocale: Locale(identifier: "es_AR"),
                completionHandler: completion
            )
        }
    }

    @objc func search(_ call: CAPPluginCall) {
        let query = (call.getString("query") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty, query.count <= 300 else {
            call.reject("Ingresá una localidad", "invalid-query")
            return
        }
        perform(call, key: "search:\(query.lowercased())") { completion in
            self.geocoder.geocodeAddressString(
                query, in: nil, preferredLocale: Locale(identifier: "es_AR"),
                completionHandler: completion
            )
        }
    }

    private func perform(
        _ call: CAPPluginCall, key: String,
        start: @escaping (@escaping CLGeocodeCompletionHandler) -> Void
    ) {
        DispatchQueue.main.async {
            guard UIApplication.shared.applicationState == .active else {
                call.reject("La app debe estar en primer plano", "inactive")
                return
            }
            if let cached = self.cachedPlaces[key] {
                call.resolve(cached)
                return
            }
            guard self.activeRequest == nil, Date().timeIntervalSince(self.lastRequestAt) >= 1 else {
                call.reject("Esperá un momento antes de volver a buscar", "busy")
                return
            }
            let request = UUID()
            self.activeRequest = request
            self.lastRequestAt = Date()
            let timeout = DispatchWorkItem {
                guard self.activeRequest == request else { return }
                self.activeRequest = nil
                self.geocoder.cancelGeocode()
                call.reject("La búsqueda tardó demasiado. Podés ingresar las coordenadas.", "timeout")
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 18, execute: timeout)
            start { placemarks, error in
                DispatchQueue.main.async {
                    guard self.activeRequest == request else { return }
                    self.activeRequest = nil
                    timeout.cancel()
                    if let error = error {
                        let noResult = (error as? CLError)?.code == .geocodeFoundNoResult
                        call.reject(
                            noResult ? "No se encontró esa localidad" : "No se pudo buscar la ubicación",
                            noResult ? "not-found" : "geocode-failed", error
                        )
                        return
                    }
                    guard let place = placemarks?.first, let location = place.location else {
                        call.reject("No se encontró esa localidad", "not-found")
                        return
                    }
                    // Do not expose street addresses, placemark names or postal codes.
                    let address: JSObject = [
                        "town": place.subLocality ?? "",
                        "city": place.locality ?? "",
                        "county": place.subAdministrativeArea ?? "",
                        "state": place.administrativeArea ?? "",
                        "country": place.country ?? "",
                        "country_code": place.isoCountryCode?.lowercased() ?? ""
                    ]
                    let result: JSObject = [
                        "lat": location.coordinate.latitude,
                        "lon": location.coordinate.longitude,
                        "address": address
                    ]
                    // Small, in-memory cache only. It disappears when the process ends.
                    if self.cachedPlaces.count >= 20 { self.cachedPlaces.removeAll() }
                    self.cachedPlaces[key] = result
                    call.resolve(result)
                }
            }
        }
    }
}
