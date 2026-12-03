package com.michiclip.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

public class MainActivity extends Activity {

    private static final int REQ_FILE = 11;
    private static final int REQ_PERM = 12;
    private static final int REQ_MIC = 13;

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;

    /** Archivos que llegan por pedazos desde la página. */
    private static class Pending {
        File file;
        OutputStream out;
        String name;
        String mime;
    }

    private final Map<String, Pending> pending = new HashMap<>();
    private Pending waitingForPermission;
    private PermissionRequest micRequest;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        applyImmersive();

        web = new WebView(this);
        web.setBackgroundColor(0xFF9B6FE3);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);

        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pushInsets();
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    String[] acc = params.getAcceptTypes();
                    java.util.ArrayList<String> types = new java.util.ArrayList<>();
                    if (acc != null) for (String a : acc) if (a != null && a.trim().length() > 0 && a.indexOf('/') > 0) types.add(a.trim());
                    if (types.size() == 1) {
                        i.setType(types.get(0));
                    } else {
                        i.setType("*/*");
                        if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
                    }
                    startActivityForResult(Intent.createChooser(i, "Elegir archivo"), REQ_FILE);
                } catch (Exception e) {
                    filePathCallback = null;
                    cb.onReceiveValue(null);
                    return false;
                }
                return true;
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean mic = false;
                    for (String r : request.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) mic = true;
                    if (!mic) { request.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                    } else {
                        if (micRequest != null) micRequest.deny();
                        micRequest = request;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_MIC);
                    }
                });
            }
        });

        web.setOnApplyWindowInsetsListener((v, insets) -> {
            pushInsets();
            return v.onApplyWindowInsets(insets);
        });

        web.loadUrl("file:///android_asset/index.html");
    }

    /** Pantalla completa: las barras del sistema aparecen deslizando desde el borde. */
    private void applyImmersive() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersive();
            pushInsets();
        }
    }

    /** Avisa a la página cuánto espacio ocupan las barras y la muesca (en px CSS). */
    private void pushInsets() {
        if (web == null) return;
        float d = getResources().getDisplayMetrics().density;
        int t = 0, r = 0, b = 0, l = 0;
        WindowInsets ins = web.getRootWindowInsets();
        if (ins != null) {
            t = ins.getSystemWindowInsetTop();
            b = ins.getSystemWindowInsetBottom();
            l = ins.getSystemWindowInsetLeft();
            r = ins.getSystemWindowInsetRight();
            if (Build.VERSION.SDK_INT >= 28 && ins.getDisplayCutout() != null) {
                t = Math.max(t, ins.getDisplayCutout().getSafeInsetTop());
                l = Math.max(l, ins.getDisplayCutout().getSafeInsetLeft());
                r = Math.max(r, ins.getDisplayCutout().getSafeInsetRight());
                b = Math.max(b, ins.getDisplayCutout().getSafeInsetBottom());
            }
        }
        final String js = String.format(Locale.US,
                "if(window.__setInsets)__setInsets(%.1f,%.1f,%.1f,%.1f);",
                t / d, r / d, b / d, l / d);
        web.post(() -> web.evaluateJavascript(js, null));
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){return window.michiBack?window.michiBack():false})()", value -> {
            if (!"true".equals(value)) {
                moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) {
            // guarda el dibujo en curso antes de que Android pueda cerrar la app
            web.evaluateJavascript("if(window.michiFlush)michiFlush();", null);
            web.onPause();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        pushInsets();
    }

    @Override
    protected void onDestroy() {
        for (Pending p : pending.values()) {
            try { if (p.out != null) p.out.close(); } catch (IOException ignored) { }
            if (p.file != null) //noinspection ResultOfMethodCallIgnored
                p.file.delete();
        }
        pending.clear();
        if (web != null) {
            web.removeJavascriptInterface("Android");
            web.destroy();
        }
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE) {
            if (filePathCallback != null) {
                Uri[] res = null;
                if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                    res = new Uri[]{data.getData()};
                }
                filePathCallback.onReceiveValue(res);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == REQ_MIC) {
            PermissionRequest r = micRequest;
            micRequest = null;
            if (r != null) {
                if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    r.deny();
                }
            }
            return;
        }
        if (requestCode == REQ_PERM) {
            Pending p = waitingForPermission;
            waitingForPermission = null;
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED && p != null) {
                // la página ya avisó: el usuario vuelve a tocar «Guardar»
                runOnUiThread(() -> Toast.makeText(this, "Listo, vuelve a tocar «Guardar»", Toast.LENGTH_SHORT).show());
            }
            if (p != null && p.file != null) {
                //noinspection ResultOfMethodCallIgnored
                p.file.delete(); // la página vuelve a enviarlo al tocar «Guardar»
            }
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    /* ---------- puente con la página ---------- */

    private class Bridge {

        @JavascriptInterface
        public String beginFile(String name, String mime) {
            try {
                File dir = new File(getCacheDir(), "out");
                if (!dir.exists() && !dir.mkdirs()) return "";
                // limpia restos de archivos anteriores
                File[] old = dir.listFiles();
                if (old != null) {
                    long now = System.currentTimeMillis();
                    for (File f : old) if (now - f.lastModified() > 10 * 60 * 1000L) //noinspection ResultOfMethodCallIgnored
                        f.delete();
                }
                Pending p = new Pending();
                p.name = clean(name);
                p.mime = (mime == null || mime.isEmpty()) ? "application/octet-stream" : mime;
                p.file = new File(dir, UUID.randomUUID().toString().substring(0, 8) + "_" + p.name);
                p.out = new FileOutputStream(p.file);
                String id = UUID.randomUUID().toString();
                synchronized (pending) { pending.put(id, p); }
                return id;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean appendChunk(String id, String b64) {
            Pending p;
            synchronized (pending) { p = pending.get(id); }
            if (p == null || p.out == null) return false;
            try {
                p.out.write(Base64.decode(b64, Base64.DEFAULT));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String finishFile(String id, String action) {
            final Pending p;
            synchronized (pending) { p = pending.remove(id); }
            if (p == null) return "error: archivo desconocido";
            try {
                p.out.close();
                p.out = null;
            } catch (IOException e) {
                return "error: " + e.getMessage();
            }
            if ("share".equals(action)) {
                return share(p);
            }
            return save(p);
        }
    }

    private static String clean(String n) {
        if (n == null || n.isEmpty()) return "archivo";
        n = n.replaceAll("[\\\\/:*?\"<>|]", "_");
        return n.length() > 80 ? n.substring(n.length() - 80) : n;
    }

    private String share(Pending p) {
        try {
            Uri uri = ShareProvider.uriFor(p.file);
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(p.mime);
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, "Compartir " + p.name)));
            return "ok-share";
        } catch (Exception e) {
            return "error: " + e.getMessage();
        }
    }

    private String save(Pending p) {
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, p.name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, p.mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/MichiClip");
                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) return "error: no se pudo crear el archivo";
                try (OutputStream o = getContentResolver().openOutputStream(uri);
                     java.io.InputStream in = new java.io.FileInputStream(p.file)) {
                    if (o == null) return "error: sin acceso";
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                }
            } else {
                if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    waitingForPermission = p;
                    runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_PERM));
                    return "perm";
                }
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "MichiClip");
                if (!dir.exists() && !dir.mkdirs()) return "error: no se pudo crear la carpeta";
                File dst = new File(dir, p.name);
                try (java.io.InputStream in = new java.io.FileInputStream(p.file);
                     OutputStream o = new FileOutputStream(dst)) {
                    byte[] buf = new byte[64 * 1024];
                    int n;
                    while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
                }
            }
            //noinspection ResultOfMethodCallIgnored
            p.file.delete();
            return "ok-save";
        } catch (Exception e) {
            return "error: " + e.getMessage();
        }
    }
}
