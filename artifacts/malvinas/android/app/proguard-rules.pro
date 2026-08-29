# Keep useful crash-report metadata and Capacitor runtime annotations while
# allowing R8 to optimize and remove unused code.
-keepattributes SourceFile,LineNumberTable,*Annotation*

# Capacitor discovers custom plugins and their methods through annotations.
-keep @com.getcapacitor.annotation.CapacitorPlugin class ar.malvinas.distancia.ShareDirectPlugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class ar.malvinas.distancia.LocationSettingsPlugin { *; }
-keep class ar.malvinas.distancia.MainActivity { *; }

# Preserve any WebView bridge methods exposed to JavaScript.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
