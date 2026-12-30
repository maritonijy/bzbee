# BZBEE uses a WebView bridge. Keep the bridge methods available to JavaScript.
-keepclassmembers class com.bzbee.app.MainActivity$AndroidBridge {
    public <methods>;
}
