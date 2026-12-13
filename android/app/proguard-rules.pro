-keepattributes *Annotation*
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class lat.boltmusic.app.MainActivity$LegacyBridge { *; }
