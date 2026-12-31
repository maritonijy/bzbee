package com.bzbee.app

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.webkit.WebViewAssetLoader

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private var fileCallback: android.webkit.ValueCallback<Array<Uri>>? = null

    companion object {
        private const val FILE_PICKER_REQUEST = 4101
        private const val NOTIFICATION_REQUEST = 4102
        private const val APP_URL = "https://localhost/assets/bzbee/app.html?android=1"
    }

    private fun authCallbackUrl(intent: Intent?): String? {
        val uri = intent?.data ?: return null
        if (uri.scheme != "com.bzbee.app" || uri.host != "auth-callback") return null
        return buildString {
            append(APP_URL)
            uri.encodedQuery?.let { append("&").append(it) }
            uri.encodedFragment?.let { append("#").append(it) }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain("localhost")
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
           useWideViewPort = true
           loadWithOverviewMode = true
           setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString BZBEE-Android"
        }

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) =
                assetLoader.shouldInterceptRequest(request.url)

           override fun onPageFinished(view: WebView, url: String) {
               super.onPageFinished(view, url)
               // Ensure the bundled page uses the phone viewport even when its
               // HTML is missing a viewport tag or contains a fixed-width root.
               view.evaluateJavascript("""
                   (function() {
                       var meta = document.querySelector('meta[name="viewport"]');
                       if (!meta) {
                           meta = document.createElement('meta');
                           meta.name = 'viewport';
                           document.head.appendChild(meta);
                       }
                       meta.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

                       var style = document.getElementById('bzbee-responsive-fallback');
                       if (!style) {
                           style = document.createElement('style');
                           style.id = 'bzbee-responsive-fallback';
                           style.textContent = `
                               html, body {
                                   width: 100% !important;
                                   max-width: 100% !important;
                                   min-width: 0 !important;
                                   margin: 0 !important;
                                   overflow-x: hidden !important;
                               }
                               *, *::before, *::after {
                                   box-sizing: border-box !important;
                                   max-width: 100vw !important;
                               }
                               img, svg, video, canvas {
                                   height: auto !important;
                               }
                           `;
                           document.head.appendChild(style);
                       }
                   })();
               """.trimIndent(), null)
           }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                if (uri.host == "localhost" || uri.host == "appassets.androidplatform.net") return false
                if (uri.scheme == "http" || uri.scheme == "https") {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    return true
                }
                return false
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: android.webkit.ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback = callback
                return try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    startActivityForResult(intent, FILE_PICKER_REQUEST)
                    true
                } catch (_: Exception) {
                    fileCallback = null
                    false
                }
            }
        }
        webView.loadUrl(authCallbackUrl(intent) ?: APP_URL)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        authCallbackUrl(intent)?.let { webView.loadUrl(it) }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == FILE_PICKER_REQUEST) {
            val result = if (resultCode == RESULT_OK && data?.data != null) arrayOf(data.data!!) else null
            fileCallback?.onReceiveValue(result)
            fileCallback = null
        }
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) webView.goBack() else super.onBackPressed()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {`r`n        super.onRequestPermissionsResult(requestCode, permissions, grantResults)`r`n        if (requestCode == NOTIFICATION_REQUEST) {`r`n            val granted = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED`r`n            webView.evaluateJavascript("window.bzbeeAndroidNotificationPermission?.($granted)", null)`r`n        }`r`n    }`r`n`r`n    override fun onDestroy() {
        webView.removeJavascriptInterface("AndroidBridge")
        webView.destroy()
        super.onDestroy()
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun requestNotificationPermission() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), NOTIFICATION_REQUEST)
            }
        }

        @JavascriptInterface
        fun notificationPermissionGranted(): Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED`r`n`r`n        fun toast(message: String) {
            runOnUiThread { Toast.makeText(this@MainActivity, message, Toast.LENGTH_SHORT).show() }
        }
    }
}
