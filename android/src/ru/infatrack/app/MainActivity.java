package ru.infatrack.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.Gravity;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Locale;
import java.util.Set;
import org.json.JSONObject;

public final class MainActivity extends Activity {
    private static final int SAVE_ATTACHMENT = 1;
    private static final int BACKGROUND = Color.rgb(249, 246, 252);

    private WebView web;
    private AssetSite site;
    private String attachment;
    private TextToSpeech speech;
    private Voice offlineVoice;
    private String speaking;

    @Override
    public void onCreate(Bundle saved) {
        super.onCreate(saved);
        site = new AssetSite(getAssets());
        attachment = saved == null ? null : saved.getString("attachment");
        web = new WebView(this);
        web.setBackgroundColor(BACKGROUND);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(BACKGROUND);
        frame.addView(web, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (bars != null) bars.setSystemBarsAppearance(light, light);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return site.respond(request);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                frame.removeView(view);
                if (web == view) web = null;
                view.destroy();
                showWebViewRetry(frame);
                return true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (AssetSite.isLocal(url)) return false;
                if (request.isForMainFrame() && request.hasGesture()
                    && ("https".equals(url.getScheme()) || "http".equals(url.getScheme()))) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException exception) {
                        message("На устройстве нет приложения для открытия ссылки.");
                    }
                }
                return true;
            }
        });
        web.addJavascriptInterface(new AppBridge(), "InfaAndroid");
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(AssetSite.START_PAGE);
        speech = new TextToSpeech(this, status -> runOnUiThread(() -> prepareSpeech(status)));
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putString("attachment", attachment);
        if (web != null) web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (speaking != null) stopSpeech(speaking);
    }

    @Override
    protected void onDestroy() {
        if (speech != null) speech.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private void showWebViewRetry(FrameLayout frame) {
        LinearLayout recovery = new LinearLayout(this);
        recovery.setOrientation(LinearLayout.VERTICAL);
        int padding = Math.round(20 * getResources().getDisplayMetrics().density);
        recovery.setPadding(padding, padding, padding, padding);
        TextView explanation = new TextView(this);
        explanation.setText("Android System WebView прервал загрузку. Попробуй открыть приложение снова.");
        explanation.setTextSize(16);
        recovery.addView(explanation);
        Button retry = new Button(this);
        retry.setText("Повторить");
        retry.setOnClickListener(button -> recreate());
        recovery.addView(retry);
        frame.addView(recovery, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
    }

    final class AppBridge {
        @JavascriptInterface
        public void saveAttachment(String name) {
            runOnUiThread(() -> chooseDestination(name));
        }

        @JavascriptInterface
        public void speak(String id, String text) {
            if (id != null && id.matches("[a-zA-Z0-9-]{1,80}")) runOnUiThread(() -> speakOffline(id, text));
        }

        @JavascriptInterface
        public void stop(String id) {
            if (id != null) runOnUiThread(() -> stopSpeech(id));
        }
    }

    private void chooseDestination(String name) {
        if (!AssetSite.isAttachment(name) || attachment != null) return;
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(AssetSite.mime(name)).putExtra(Intent.EXTRA_TITLE, name.substring(name.lastIndexOf('/') + 1));
        attachment = name;
        try {
            startActivityForResult(save, SAVE_ATTACHMENT);
        } catch (ActivityNotFoundException exception) {
            attachment = null;
            message("На устройстве нет приложения для сохранения файла.");
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != SAVE_ATTACHMENT) return;
        String name = attachment;
        attachment = null;
        if (result != RESULT_OK || data == null || data.getData() == null || !AssetSite.isAttachment(name)) return;

        try (InputStream input = site.open(name);
             OutputStream output = getContentResolver().openOutputStream(data.getData(), "w")) {
            if (output == null) throw new IOException("Cannot open destination");
            byte[] buffer = new byte[8192];
            for (int count; (count = input.read(buffer)) != -1;) output.write(buffer, 0, count);
            message("Вложение сохранено.");
        } catch (IOException | SecurityException exception) {
            message("Не удалось сохранить вложение.");
        }
    }

    private void prepareSpeech(int status) {
        if (status != TextToSpeech.SUCCESS || speech == null || isDestroyed()) return;
        Set<Voice> available = speech.getVoices();
        if (available != null) {
            for (Voice voice : available) {
                Set<String> features = voice.getFeatures();
                if (voice.isNetworkConnectionRequired() || !"ru".equals(voice.getLocale().getLanguage())
                    || (features != null && features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED))) continue;
                if (offlineVoice == null || voice.getLocale().equals(new Locale("ru", "RU"))) offlineVoice = voice;
            }
        }
        speech.setSpeechRate(.9f);
        speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { finishSpeech(id, "done"); }
            @Override public void onError(String id) { finishSpeech(id, "error"); }
        });
    }

    private void speakOffline(String id, String text) {
        if (speaking != null) stopSpeech(speaking);
        speaking = id;
        if (offlineVoice == null || text == null || text.length() > TextToSpeech.getMaxSpeechInputLength()
            || speech.setVoice(offlineVoice) != TextToSpeech.SUCCESS
            || speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            finishSpeech(id, "error");
        }
    }

    private void stopSpeech(String id) {
        if (!id.equals(speaking)) return;
        if (speech != null) speech.stop();
        finishSpeech(id, "done");
    }

    private void finishSpeech(String id, String status) {
        runOnUiThread(() -> {
            if (isDestroyed() || !id.equals(speaking)) return;
            speaking = null;
            if (web == null) return;
            web.evaluateJavascript("window.dispatchEvent(new CustomEvent('infa-android-speech',{detail:{id:"
                + JSONObject.quote(id) + ",status:" + JSONObject.quote(status) + "}}))", null);
        });
    }

    private void message(String text) {
        Toast.makeText(this, text, Toast.LENGTH_SHORT).show();
    }
}
