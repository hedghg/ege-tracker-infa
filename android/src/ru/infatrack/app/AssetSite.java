package ru.infatrack.app;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

final class AssetSite {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String PREFIX = "/site/";
    static final String START_PAGE = "https://" + HOST + PREFIX + "index.html";

    private final AssetManager assets;

    AssetSite(AssetManager assets) {
        this.assets = assets;
    }

    static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
            && uri.getUserInfo() == null && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    private static boolean validPath(String path) {
        if (path == null || !path.matches("[a-zA-Z0-9][a-zA-Z0-9_./-]*")) return false;
        for (String segment : path.split("/", -1)) {
            if (segment.isEmpty() || segment.equals(".") || segment.equals("..")) return false;
        }
        return true;
    }

    static boolean isAttachment(String path) {
        return validPath(path) && path.startsWith("attachments/");
    }

    InputStream open(String path) throws IOException {
        if (!validPath(path)) throw new IOException("Invalid asset path");
        return assets.open("site/" + path, AssetManager.ACCESS_STREAMING);
    }

    WebResourceResponse respond(WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (!isLocal(uri) || !"GET".equals(request.getMethod())) return error(403, "Forbidden");
        String path = uri.getPath();
        if (path == null || !path.startsWith(PREFIX)) return error(404, "Not Found");

        String name = path.substring(PREFIX.length());
        String type = mime(name);
        try {
            String encoding = type.startsWith("text/") || type.equals("application/javascript") ? "UTF-8" : null;
            return new WebResourceResponse(type, encoding, 200, "OK",
                Collections.singletonMap("Cache-Control", "no-store"), open(name));
        } catch (IOException exception) {
            return error(404, "Not Found");
        }
    }

    private static WebResourceResponse error(int code, String message) {
        return new WebResourceResponse("text/plain", "UTF-8", code, message,
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    static String mime(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".js")) return "application/javascript";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".txt")) return "text/plain";
        if (lower.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
        return "application/octet-stream";
    }
}
