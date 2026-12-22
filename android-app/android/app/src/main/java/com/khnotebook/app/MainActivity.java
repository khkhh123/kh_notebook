package com.khnotebook.app;

import android.os.Bundle;
import android.view.MotionEvent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Samsung sends these instead of DOWN / UP / MOVE / CANCEL while the S Pen button is held.
    private static final int SPEN_DOWN = 211;
    private static final int SPEN_CANCEL = 214;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(InkRecognizerPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        int action = ev.getAction();
        boolean spen = action >= SPEN_DOWN && action <= SPEN_CANCEL;
        int tool = ev.getToolType(0);
        if (spen || tool == MotionEvent.TOOL_TYPE_STYLUS || tool == MotionEvent.TOOL_TYPE_ERASER) {
            int side = MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_STYLUS_SECONDARY | MotionEvent.BUTTON_SECONDARY;
            InkRecognizerPlugin.penEraser =
                spen || tool == MotionEvent.TOOL_TYPE_ERASER || (ev.getButtonState() & side) != 0;
        }
        if (!spen) return super.dispatchTouchEvent(ev);
        MotionEvent plain = MotionEvent.obtain(ev);
        plain.setAction(action - SPEN_DOWN); // DOWN = 0, UP = 1, MOVE = 2, CANCEL = 3
        try {
            return super.dispatchTouchEvent(plain);
        } finally {
            plain.recycle();
        }
    }
}
