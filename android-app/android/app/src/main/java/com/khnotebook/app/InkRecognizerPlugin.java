package com.khnotebook.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.vision.digitalink.DigitalInkRecognition;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModel;
import com.google.mlkit.vision.digitalink.DigitalInkRecognitionModelIdentifier;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizer;
import com.google.mlkit.vision.digitalink.DigitalInkRecognizerOptions;
import com.google.mlkit.vision.digitalink.Ink;
import com.google.mlkit.vision.digitalink.RecognitionCandidate;
import com.google.mlkit.vision.digitalink.RecognitionContext;
import com.google.mlkit.vision.digitalink.WritingArea;

import org.json.JSONArray;
import org.json.JSONException;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * On-device handwriting text recognition (Google ML Kit Digital Ink Recognition).
 * prepare({lang}) downloads the language model once; recognize({lang, strokes, width, height})
 * returns the top candidate texts. strokes is an array of strokes, each an array of [x, y, t].
 */
@CapacitorPlugin(name = "InkRecognizer")
public class InkRecognizerPlugin extends Plugin {
    /** True while the pen's side button is held (or its eraser end is used). Set by MainActivity. */
    static volatile boolean penEraser = false;
    /** True while the page is in handwriting mode. */
    static volatile boolean inking = false;

    /** Read synchronously by the page as KhPen.eraser(). */
    public static class PenState {
        @JavascriptInterface
        public boolean eraser() {
            return penEraser;
        }

        @JavascriptInterface
        public void setInking(boolean on) {
            inking = on;
        }
    }

    @Override
    public void load() {
        getBridge().getWebView().addJavascriptInterface(new PenState(), "KhPen");
    }

    private DigitalInkRecognizer recognizer;
    private String recognizerTag = "";

    private DigitalInkRecognitionModel modelFor(String tag) throws Exception {
        DigitalInkRecognitionModelIdentifier id = DigitalInkRecognitionModelIdentifier.fromLanguageTag(tag);
        if (id == null) throw new Exception("No ink model for " + tag);
        return DigitalInkRecognitionModel.builder(id).build();
    }

    private File pendingFile() {
        return new File(getContext().getCacheDir(), "pending-backup.json");
    }

    /** Opens the system "save as" screen and writes the text to the chosen file. */
    @PluginMethod
    public void saveText(PluginCall call) {
        String data = call.getString("data");
        if (data == null || data.isEmpty()) {
            call.reject("nothing to save");
            return;
        }
        try (OutputStream out = new FileOutputStream(pendingFile())) {
            out.write(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            call.reject("temp file: " + e.getMessage());
            return;
        }
        // The text can be megabytes; keep it out of the activity state, which has a small size limit.
        call.getData().remove("data");
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, call.getString("filename", "kh_notebook-backup.json"));
        try {
            startActivityForResult(call, intent, "saveTextResult");
        } catch (Exception e) {
            call.reject("save screen: " + e.getMessage());
        }
    }

    @ActivityCallback
    private void saveTextResult(PluginCall call, ActivityResult result) {
        File tmp = pendingFile();
        try {
            if (call == null) return;
            JSObject r = new JSObject();
            Intent intent = result.getData();
            Uri uri = intent == null ? null : intent.getData();
            if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
                r.put("saved", false);
                call.resolve(r);
                return;
            }
            try (InputStream in = new FileInputStream(tmp);
                 OutputStream out = getContext().getContentResolver().openOutputStream(uri, "w")) {
                if (out == null) throw new Exception("cannot open the file");
                byte[] buf = new byte[65536];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            }
            r.put("saved", true);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("write failed: " + e.getMessage());
        } finally {
            tmp.delete();
        }
    }

    @PluginMethod
    public void prepare(final PluginCall call) {
        final String tag = call.getString("lang", "ko-KR");
        try {
            final DigitalInkRecognitionModel model = modelFor(tag);
            final RemoteModelManager mgr = RemoteModelManager.getInstance();
            mgr.isModelDownloaded(model)
                .addOnSuccessListener(ok -> {
                    if (ok) {
                        JSObject r = new JSObject();
                        r.put("ready", true);
                        call.resolve(r);
                    } else {
                        mgr.download(model, new DownloadConditions.Builder().build())
                            .addOnSuccessListener(v -> {
                                JSObject r = new JSObject();
                                r.put("ready", true);
                                call.resolve(r);
                            })
                            .addOnFailureListener(e -> call.reject("download failed: " + e.getMessage()));
                    }
                })
                .addOnFailureListener(e -> call.reject("check failed: " + e.getMessage()));
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void recognize(final PluginCall call) {
        final String tag = call.getString("lang", "ko-KR");
        try {
            if (recognizer == null || !tag.equals(recognizerTag)) {
                if (recognizer != null) recognizer.close();
                recognizer = DigitalInkRecognition.getClient(DigitalInkRecognizerOptions.builder(modelFor(tag)).build());
                recognizerTag = tag;
            }
            JSArray strokes = call.getArray("strokes");
            Ink.Builder ib = Ink.builder();
            for (int i = 0; i < strokes.length(); i++) {
                JSONArray pts = strokes.getJSONArray(i);
                Ink.Stroke.Builder sb = Ink.Stroke.builder();
                for (int j = 0; j < pts.length(); j++) {
                    JSONArray p = pts.getJSONArray(j);
                    sb.addPoint(Ink.Point.create((float) p.getDouble(0), (float) p.getDouble(1), (long) p.optDouble(2, j * 10)));
                }
                ib.addStroke(sb.build());
            }
            RecognitionContext.Builder cb = RecognitionContext.builder().setPreContext(call.getString("pre", "")); // preContext is required by ML Kit
            float w = (float) call.getDouble("width", 0.0).doubleValue();
            float h = (float) call.getDouble("height", 0.0).doubleValue();
            if (w > 0 && h > 0) cb.setWritingArea(new WritingArea(w, h));
            recognizer.recognize(ib.build(), cb.build())
                .addOnSuccessListener(result -> {
                    JSArray out = new JSArray();
                    for (RecognitionCandidate c : result.getCandidates()) out.put(c.getText());
                    JSObject r = new JSObject();
                    r.put("candidates", out);
                    call.resolve(r);
                })
                .addOnFailureListener(e -> call.reject("recognize failed: " + e.getMessage()));
        } catch (JSONException e) {
            call.reject("bad strokes: " + e.getMessage());
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }
}
