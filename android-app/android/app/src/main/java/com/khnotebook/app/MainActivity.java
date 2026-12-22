package com.khnotebook.app;

import android.os.Bundle;
import android.view.MotionEvent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Some Samsung devices send these instead of DOWN / UP / MOVE / CANCEL while the S Pen button is held.
    private static final int SPEN_DOWN = 211;
    private static final int SPEN_CANCEL = 214;
    private static final int SIDE_BUTTONS =
        MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_STYLUS_SECONDARY | MotionEvent.BUTTON_SECONDARY;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(InkRecognizerPlugin.class);
        super.onCreate(savedInstanceState);
    }

    private static boolean isSpenAction(MotionEvent ev) {
        return ev.getAction() >= SPEN_DOWN && ev.getAction() <= SPEN_CANCEL;
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        boolean spen = isSpenAction(ev);
        int tool = ev.getToolType(0);
        boolean pen = spen || tool == MotionEvent.TOOL_TYPE_STYLUS || tool == MotionEvent.TOOL_TYPE_ERASER;
        if (!pen) return super.dispatchTouchEvent(ev);

        int action = spen ? ev.getAction() - SPEN_DOWN : ev.getAction(); // DOWN = 0, UP = 1, MOVE = 2, CANCEL = 3
        boolean button = (ev.getButtonState() & SIDE_BUTTONS) != 0;
        // The page reads the flag a moment later, so an UP must not clear it.
        if (action == MotionEvent.ACTION_DOWN || action == MotionEvent.ACTION_MOVE) {
            InkRecognizerPlugin.penEraser = spen || button || tool == MotionEvent.TOOL_TYPE_ERASER;
        }
        if (!spen && !(InkRecognizerPlugin.inking && ev.getButtonState() != 0)) return super.dispatchTouchEvent(ev);

        // Chromium takes a pen touch with the button held as text selection and never shows it to the page
        // (StylusTextSelector), so in handwriting mode pass it on without the button.
        MotionEvent plain = copy(ev, action, InkRecognizerPlugin.inking ? 0 : ev.getButtonState());
        try {
            return super.dispatchTouchEvent(plain);
        } finally {
            plain.recycle();
        }
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent ev) {
        if (isSpenAction(ev)) return dispatchTouchEvent(ev);
        return super.dispatchGenericMotionEvent(ev);
    }

    private static MotionEvent copy(MotionEvent ev, int action, int buttons) {
        int n = ev.getPointerCount();
        int h = ev.getHistorySize();
        MotionEvent.PointerProperties[] props = new MotionEvent.PointerProperties[n];
        MotionEvent.PointerCoords[] at = new MotionEvent.PointerCoords[n];
        for (int i = 0; i < n; i++) {
            props[i] = new MotionEvent.PointerProperties();
            ev.getPointerProperties(i, props[i]);
            at[i] = new MotionEvent.PointerCoords();
            if (h > 0) ev.getHistoricalPointerCoords(i, 0, at[i]);
            else ev.getPointerCoords(i, at[i]);
        }
        MotionEvent out = MotionEvent.obtain(ev.getDownTime(), h > 0 ? ev.getHistoricalEventTime(0) : ev.getEventTime(),
            action, n, props, at, ev.getMetaState(), buttons, ev.getXPrecision(), ev.getYPrecision(),
            ev.getDeviceId(), ev.getEdgeFlags(), ev.getSource(), ev.getFlags());
        for (int k = 1; k <= h; k++) {
            for (int i = 0; i < n; i++) {
                at[i] = new MotionEvent.PointerCoords();
                if (k < h) ev.getHistoricalPointerCoords(i, k, at[i]);
                else ev.getPointerCoords(i, at[i]);
            }
            out.addBatch(k < h ? ev.getHistoricalEventTime(k) : ev.getEventTime(), at, ev.getMetaState());
        }
        return out;
    }
}
