package com.eisenku.eisentag;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.DialogInterface;
import android.content.pm.PackageManager;
import android.graphics.Matrix;
import android.graphics.RectF;
import android.graphics.SurfaceTexture;
import android.hardware.display.DisplayManager;
import android.os.Bundle;
import android.text.InputType;
import android.util.Size;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;

public class MainActivity extends Activity implements GameView.Host, TextureView.SurfaceTextureListener, FlashLink.Listener {
    private TextureView tv;
    private GameView gv;
    private FlashLink link;
    private DisplayManager dm;
    private final DisplayManager.DisplayListener dl = new DisplayManager.DisplayListener() {
        @Override public void onDisplayAdded(int id) { }
        @Override public void onDisplayRemoved(int id) { }
        @Override public void onDisplayChanged(int id) { configureTransform(); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF05050A);
        tv = new TextureView(this);
        tv.setSurfaceTextureListener(this);
        gv = new GameView(this);
        gv.host = this;
        link = new FlashLink(this, this);
        gv.link = link;
        root.addView(tv, new FrameLayout.LayoutParams(-1, -1));
        root.addView(gv, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        dm = (DisplayManager) getSystemService(Context.DISPLAY_SERVICE);
        if (checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.CAMERA}, 7);
        }
    }

    @Override protected void onResume() {
        super.onResume();
        dm.registerDisplayListener(dl, null);
        gv.start();
        openCameraIfPossible();
    }

    @Override protected void onPause() {
        super.onPause();
        dm.unregisterDisplayListener(dl);
        gv.stop();
        link.close();
    }

    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
        super.onRequestPermissionsResult(code, p, r);
        if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) openCameraIfPossible();
        else onStatus(false, "Sin permiso de cámara");
    }

    private void openCameraIfPossible() {
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED && tv.isAvailable()) {
            link.open(tv);
        }
    }

    // ---- TextureView
    @Override public void onSurfaceTextureAvailable(SurfaceTexture s, int w, int h) { openCameraIfPossible(); }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture s, int w, int h) { configureTransform(); }
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture s) { return true; }
    @Override public void onSurfaceTextureUpdated(SurfaceTexture s) { }

    private void configureTransform() {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                int vw = tv.getWidth(), vh = tv.getHeight();
                if (vw == 0 || vh == 0) return;
                int rot = getWindowManager().getDefaultDisplay().getRotation();
                Size ps = link.previewSize;
                Matrix m = new Matrix();
                RectF vr = new RectF(0, 0, vw, vh);
                RectF br = new RectF(0, 0, ps.getHeight(), ps.getWidth());
                float cx = vr.centerX(), cy = vr.centerY();
                if (rot == Surface.ROTATION_90 || rot == Surface.ROTATION_270) {
                    br.offset(cx - br.centerX(), cy - br.centerY());
                    m.setRectToRect(vr, br, Matrix.ScaleToFit.FILL);
                    float s = Math.max((float) vh / ps.getHeight(), (float) vw / ps.getWidth());
                    m.postScale(s, s, cx, cy);
                    m.postRotate(90 * (rot - 2), cx, cy);
                } else if (rot == Surface.ROTATION_180) {
                    m.postRotate(180, cx, cy);
                }
                tv.setTransform(m);
            }
        });
    }

    // ---- FlashLink.Listener (hilo de cámara)
    @Override public void onShot(final int id) { gv.post(new Runnable() { @Override public void run() { gv.onShotSeen(id); } }); }
    @Override public void onAck() { gv.post(new Runnable() { @Override public void run() { gv.onAck(); } }); }
    @Override public void onStatus(final boolean ready, final String msg) {
        runOnUiThread(new Runnable() {
            @Override public void run() {
                if (ready) configureTransform();
                gv.camStatus(ready, msg);
            }
        });
    }

    // ---- GameView.Host
    @Override public void askName() {
        final EditText et = new EditText(this);
        et.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        et.setText(gv.name);
        new AlertDialog.Builder(this)
            .setTitle("Tu nombre de jugador")
            .setView(et)
            .setPositiveButton("Guardar", new DialogInterface.OnClickListener() {
                @Override public void onClick(DialogInterface d, int w) { gv.setName(et.getText().toString()); }
            })
            .setNegativeButton("Cancelar", null)
            .show();
    }
}
