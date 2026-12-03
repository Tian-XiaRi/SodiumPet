# WebView JS 接口在 release 下也需要保留
-keepclassmembers class lab.elcross.sodiumpet.PetBridge {
    public *;
}
-keepattributes JavascriptInterface
