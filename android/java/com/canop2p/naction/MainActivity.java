package com.canop2p.naction;

import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebSettings;
import android.webkit.WebViewClient;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.content.Context;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

import java.util.Base64;
import java.util.List;
import java.util.Map;

public class MainActivity extends Activity {

    private static final int AMBER_LOGIN_REQUEST_CODE = 71263;
    private static final int AMBER_SIGNEVENT_REQUEST_CODE = 47136;
    
    private WebView webView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        webView = findViewById(R.id.main_webview);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebContentsDebuggingEnabled(true);

        WebSettings webSettings = webView.getSettings();
        webSettings.setJavaScriptEnabled(true);

        //webSettings.setDatabaseEnabled(true);
        //webSettings.setAppCacheEnabled(true);
        //webView.setFocusableInTouchMode(false);
        //webView.setFocusable(false);
        //webSettings.setAllowFileAccessFromFileURLs(true);
        //webSettings.setAllowFileAccess(false); 

        webSettings.setDomStorageEnabled(true);        
        webSettings.setJavaScriptEnabled(true);
        webSettings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        webView.setWebChromeClient(new WebChromeClient() {
          @Override
          public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
            Log.d("com.canop2p.naction:web", consoleMessage.message() + " -- From line "
                + consoleMessage.lineNumber() + " of "
                + consoleMessage.sourceId());
            return true;
          }
        });

        webView.addJavascriptInterface(new JsInterface(this), "AndroidBridge");

        webView.setWebViewClient(new LocalAssetWebViewClient(this));

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl("https://android_asset/index.html");
        }        
    }

    @Override
    protected void onResume() {
        // 1. Always call the superclass method first
        super.onResume(); 
        if (webView != null) {
            webView.invalidate();
        }
    }

    public class JsInterface {
        private MainActivity mContext;

        public JsInterface(MainActivity ctx) {
            this.mContext = ctx;
        }

        @JavascriptInterface
        public void getPublicKeyFromAmber() {
          Intent intent = new Intent(Intent.ACTION_VIEW);
          intent.setData(Uri.parse("nostrsigner:"));
          intent.putExtra("type", "get_public_key");
          
          // Use the framework method directly instead of result launchers
          this.mContext.startActivityForResult(intent, AMBER_LOGIN_REQUEST_CODE);
        }

        @JavascriptInterface
        public void signEvent(String evt, String pubkey, String pkgName) {
          
          //Log.d("com.canop2p.naction:web", "signEvent " + evt + " " + pubkey + " " + pkgName);
          
          Intent intent = new Intent(Intent.ACTION_VIEW);
          intent.setData(Uri.parse("nostrsigner:" + evt));
          intent.setPackage(pkgName);
          intent.putExtra("type", "sign_event");
          intent.putExtra("current_user", pubkey);
          
          startActivityForResult(intent, AMBER_SIGNEVENT_REQUEST_CODE);
        }
    }


    @Override
    protected void onActivityResult(int requestCode, int resultCode, android.content.Intent data) {
      super.onActivityResult(requestCode, resultCode, data);

      // Filter incoming intent results to only handle our specific Amber request
      if (requestCode == AMBER_LOGIN_REQUEST_CODE) {
          if (resultCode == RESULT_OK && data != null) {
              String pubkey = data.getStringExtra("result");
              String pkgName = data.getStringExtra("package");
              //Log.d("com.canop2p.naction:web", pubkey + " " + pkgName);

              webView.evaluateJavascript("javascript:amberPublicKey('" + pubkey + "','" + pkgName + "')", null);
              
          } else if (resultCode == RESULT_CANCELED) {
              // Handle scenario where user dismissed the signature request inside Amber
          }
      }
      if (requestCode == AMBER_SIGNEVENT_REQUEST_CODE) {
        Log.d("com.canop2p.naction:web", "got signevent request code");
          if (resultCode == RESULT_OK && data != null) {
              //Log.d("com.canop2p.naction:web", "is valid");
              String evt = data.getStringExtra("event");
              //Log.d("com.canop2p.naction:web", " - about to call amberSignedEvent in webview");
              
              webView.evaluateJavascript("javascript:amberSignedEvent('" + evt + "')", null);
          } else if (resultCode == RESULT_CANCELED) {
              // Handle scenario where user dismissed the signature request inside Amber
          }
      }
  }
}
