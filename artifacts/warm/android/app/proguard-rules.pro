# Keep useful line information in release crash reports while allowing R8 to
# remove and optimize unused code.
-keepattributes SourceFile,LineNumberTable,*Annotation*

# Capacitor discovers plugin methods from annotations at runtime.
-keep @com.getcapacitor.annotation.CapacitorPlugin class com.funapp.warm.ThermalPlugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class com.funapp.warm.NativeHeatPlugin { *; }
-keep class com.funapp.warm.MainActivity { *; }

# WarmBillingInterface is exposed to the WebView through @JavascriptInterface.
# Keep annotated bridge methods even if the inner class is otherwise optimized.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
