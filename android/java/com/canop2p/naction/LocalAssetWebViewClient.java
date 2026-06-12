package com.canop2p.naction;

import android.content.Context;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.io.InputStream;
import android.util.Log;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;

public class LocalAssetWebViewClient extends WebViewClient {
    private Context context;

    public LocalAssetWebViewClient(Context context) {
        this.context = context;

        ServiceWorkerController serviceWorkerController = ServiceWorkerController.getInstance();

        serviceWorkerController.setServiceWorkerClient(new ServiceWorkerClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                // Same logic as above — this catches Service Worker + many Web Worker fetch() calls
                String url = request.getUrl().toString();
                //Log.d("MCUI", "ServiceWorker request intercepted: " + url);

                if (url.startsWith("https://android_asset/")) {
                  String assetPath = url.replace("https://android_asset/", "");
                  try {
                      // Open the asset file
                      InputStream inputStream = context.getAssets().open(assetPath);                
                      
                      // Determine MIME type based on file extension
                      String mimeType = "text/html";
                      if (assetPath.endsWith(".js")) mimeType = "application/javascript";
                      else if (assetPath.endsWith(".css")) mimeType = "text/css";
                      
                      return new WebResourceResponse(mimeType, "UTF-8", inputStream);
                  } catch (IOException e) {
                      e.printStackTrace();
                  }
                }

                return super.shouldInterceptRequest(request);
            }
        });
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        String url = request.getUrl().toString();
        //Log.d("MCUI", url);

        // Assume local assets are requested via a specific path, e.g., "file:///android_asset/"
        if (url.startsWith("https://android_asset/")) {
            String assetPath = url.replace("https://android_asset/", "");
            try {
                // Open the asset file
                InputStream inputStream = context.getAssets().open(assetPath);                
                
                // Determine MIME type based on file extension
                String mimeType = "text/html";
                if (assetPath.endsWith(".js")) mimeType = "application/javascript";
                else if (assetPath.endsWith(".css")) mimeType = "text/css";
                
                return new WebResourceResponse(mimeType, "UTF-8", inputStream);
            } catch (IOException e) {
                e.printStackTrace();
            }
        }
        return super.shouldInterceptRequest(view, request);
    }
}
