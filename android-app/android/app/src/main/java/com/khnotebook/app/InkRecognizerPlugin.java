package com.khnotebook.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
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

/**
 * On-device handwriting text recognition (Google ML Kit Digital Ink Recognition).
 * prepare({lang}) downloads the language model once; recognize({lang, strokes, width, height})
 * returns the top candidate texts. strokes is an array of strokes, each an array of [x, y, t].
 */
@CapacitorPlugin(name = "InkRecognizer")
public class InkRecognizerPlugin extends Plugin {
    private DigitalInkRecognizer recognizer;
    private String recognizerTag = "";

    private DigitalInkRecognitionModel modelFor(String tag) throws Exception {
        DigitalInkRecognitionModelIdentifier id = DigitalInkRecognitionModelIdentifier.fromLanguageTag(tag);
        if (id == null) throw new Exception("No ink model for " + tag);
        return DigitalInkRecognitionModel.builder(id).build();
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
            RecognitionContext.Builder cb = RecognitionContext.builder().setPreContext(""); // preContext is required by ML Kit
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
