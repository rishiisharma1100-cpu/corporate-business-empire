package com.rishisharma.rishicorporate;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            web = new WebView(this);
            web.setBackgroundColor(Color.parseColor("#060d09"));

            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setAllowFileAccess(true);
            s.setAllowContentAccess(true);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            s.setSupportZoom(false);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setCacheMode(WebSettings.LOAD_DEFAULT);

            web.setWebViewClient(new WebViewClient());
            web.setOverScrollMode(View.OVER_SCROLL_NEVER);

            setContentView(web);

            // Load from memory with a stable https origin: works even on devices
            // where the WebView blocks file:// access, and localStorage persists.
            String html = readAsset("Rishi-Corporate.html");
            web.loadDataWithBaseURL("https://appassets.local/", html, "text/html", "UTF-8", null);
        } catch (Throwable t) {
            TextView tv = new TextView(this);
            tv.setBackgroundColor(Color.parseColor("#060d09"));
            tv.setTextColor(Color.parseColor("#e9f5ec"));
            tv.setPadding(48, 96, 48, 48);
            tv.setText("Rishi Corporate could not start on this device.\n\n" + t
                + "\n\nAap browser wala version bhi khel sakte ho:\nhttps://rishiisharma1100-cpu.github.io/corporate-business-empire/");
            setContentView(tv);
        }
    }

    private String readAsset(String name) throws IOException {
        InputStream is = getAssets().open(name);
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = is.read(buf)) > 0) out.write(buf, 0, n);
            return out.toString("UTF-8");
        } finally {
            is.close();
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }
}
