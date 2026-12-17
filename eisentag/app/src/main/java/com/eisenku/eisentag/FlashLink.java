package com.eisenku.eisentag;

import android.content.Context;
import android.graphics.ImageFormat;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.Image;
import android.media.ImageReader;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.SystemClock;
import android.util.Range;
import android.util.Size;
import android.view.Surface;
import android.view.TextureView;
import java.nio.ByteBuffer;
import java.util.Arrays;

/**
 * Enlace por luz: la linterna emite un código de pulsos (1 a 4 = id del jugador)
 * y la cámara busca esos destellos en la imagen. Un pulso largo es la confirmación de impacto.
 */
public class FlashLink {
    public interface Listener {
        void onShot(int shooterId);
        void onAck();
        void onStatus(boolean ready, String msg);
    }

    private final Context ctx;
    private final Listener lis;
    private HandlerThread th;
    private Handler h;
    private CameraDevice cam;
    private CameraCaptureSession sess;
    private CaptureRequest.Builder rb;
    private ImageReader reader;
    private int aeComp = 0;

    public volatile Size previewSize = new Size(1280, 720);
    public volatile boolean hasFlash = false;
    public volatile boolean ready = false;
    private volatile long muteUntil = 0;
    private volatile long lastTx = 0;

    // estado del receptor
    private boolean prev = false;
    private long rise = 0, lastFall = 0;
    private int pulses = 0;

    public FlashLink(Context c, Listener l) { ctx = c; lis = l; }

    public void open(final TextureView tv) {
        close();
        th = new HandlerThread("flashlink");
        th.start();
        h = new Handler(th.getLooper());
        try {
            CameraManager m = (CameraManager) ctx.getSystemService(Context.CAMERA_SERVICE);
            String id = null;
            CameraCharacteristics cc = null;
            for (String s : m.getCameraIdList()) {
                CameraCharacteristics c = m.getCameraCharacteristics(s);
                Integer f = c.get(CameraCharacteristics.LENS_FACING);
                if (f != null && f == CameraCharacteristics.LENS_FACING_BACK) { id = s; cc = c; break; }
            }
            if (id == null) { lis.onStatus(false, "Sin cámara trasera"); return; }
            Boolean fl = cc.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
            hasFlash = fl != null && fl;
            StreamConfigurationMap map = cc.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            previewSize = pick(map.getOutputSizes(SurfaceTexture.class), 1280, 720);
            Size rs = pick(map.getOutputSizes(ImageFormat.YUV_420_888), 640, 480);
            Range<Integer> ae = cc.get(CameraCharacteristics.CONTROL_AE_COMPENSATION_RANGE);
            aeComp = ae == null ? 0 : ae.getLower() / 2;
            reader = ImageReader.newInstance(rs.getWidth(), rs.getHeight(), ImageFormat.YUV_420_888, 2);
            reader.setOnImageAvailableListener(new ImageReader.OnImageAvailableListener() {
                @Override public void onImageAvailable(ImageReader r) {
                    Image im = null;
                    try {
                        im = r.acquireLatestImage();
                        if (im != null) analyze(im);
                    } catch (Throwable ignored) {
                    } finally {
                        if (im != null) im.close();
                    }
                }
            }, h);
            m.openCamera(id, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice c) { cam = c; startSession(tv); }
                @Override public void onDisconnected(CameraDevice c) { c.close(); cam = null; ready = false; }
                @Override public void onError(CameraDevice c, int e) {
                    c.close(); cam = null; ready = false;
                    lis.onStatus(false, "Error de cámara (" + e + ")");
                }
            }, h);
        } catch (CameraAccessException | SecurityException e) {
            lis.onStatus(false, "No se pudo abrir la cámara");
        }
    }

    private void startSession(TextureView tv) {
        try {
            SurfaceTexture st = tv.getSurfaceTexture();
            if (st == null || cam == null) return;
            st.setDefaultBufferSize(previewSize.getWidth(), previewSize.getHeight());
            final Surface ps = new Surface(st);
            rb = cam.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
            rb.addTarget(ps);
            rb.addTarget(reader.getSurface());
            rb.set(CaptureRequest.CONTROL_AE_EXPOSURE_COMPENSATION, aeComp);
            cam.createCaptureSession(Arrays.asList(ps, reader.getSurface()),
                new CameraCaptureSession.StateCallback() {
                    @Override public void onConfigured(CameraCaptureSession s) {
                        sess = s;
                        try {
                            s.setRepeatingRequest(rb.build(), null, h);
                            ready = true;
                            lis.onStatus(true, hasFlash ? "ok" : "Sin linterna: solo recibes disparos");
                        } catch (Exception e) { lis.onStatus(false, "Cámara no disponible"); }
                    }
                    @Override public void onConfigureFailed(CameraCaptureSession s) {
                        lis.onStatus(false, "No se pudo configurar la cámara");
                    }
                }, h);
        } catch (Exception e) {
            lis.onStatus(false, "No se pudo iniciar la vista de cámara");
        }
    }

    private void setTorch(boolean on) {
        if (!hasFlash || sess == null || rb == null) return;
        try {
            rb.set(CaptureRequest.FLASH_MODE, on ? CaptureRequest.FLASH_MODE_TORCH : CaptureRequest.FLASH_MODE_OFF);
            sess.setRepeatingRequest(rb.build(), null, h);
        } catch (Exception ignored) { }
    }

    /** Dispara: id pulsos cortos de linterna. */
    public void fire(final int id) {
        if (h == null || !ready || !hasFlash) return;
        long now = SystemClock.uptimeMillis();
        muteUntil = now + id * 200L + 300;
        lastTx = now;
        for (int i = 0; i < id; i++) {
            h.postDelayed(new Runnable() { @Override public void run() { setTorch(true); } }, i * 200L);
            h.postDelayed(new Runnable() { @Override public void run() { setTorch(false); } }, i * 200L + 100L);
        }
    }

    /** Confirma un impacto: un pulso largo. */
    public void ack() {
        if (h == null || !ready || !hasFlash) return;
        muteUntil = SystemClock.uptimeMillis() + 900;
        h.postDelayed(new Runnable() { @Override public void run() { setTorch(true); } }, 120);
        h.postDelayed(new Runnable() { @Override public void run() { setTorch(false); } }, 520);
    }

    private void analyze(Image im) {
        Image.Plane p = im.getPlanes()[0];
        ByteBuffer b = p.getBuffer();
        int rs = p.getRowStride(), w = im.getWidth(), hh = im.getHeight();
        int cnt = 0;
        for (int y = 0; y < hh; y += 3) {
            int base = y * rs;
            for (int x = 0; x < w; x += 3) {
                if ((b.get(base + x) & 0xFF) >= 250) cnt++;
            }
        }
        long now = SystemClock.uptimeMillis();
        if (now < muteUntil) { prev = false; pulses = 0; return; }
        boolean bright = cnt >= 2 && cnt <= (w * hh) / 108;
        if (bright && !prev) {
            prev = true; rise = now;
        } else if (!bright && prev) {
            prev = false;
            long wd = now - rise;
            if (wd >= 50 && wd <= 260) { pulses++; lastFall = now; }
            else if (wd >= 300 && wd <= 800 && now - lastTx < 2500) lis.onAck();
        }
        if (pulses > 0 && !bright && !prev && now - lastFall > 450) {
            int n = pulses;
            pulses = 0;
            if (n >= 1 && n <= 4) lis.onShot(n);
        }
    }

    private static Size pick(Size[] a, int mw, int mh) {
        if (a == null || a.length == 0) return new Size(mw, mh);
        Size best = null;
        long bd = Long.MAX_VALUE;
        for (Size s : a) {
            if (s.getWidth() > mw || s.getHeight() > mh) continue;
            long d = Math.abs(mw - s.getWidth()) + Math.abs(mh - s.getHeight());
            if (d < bd) { bd = d; best = s; }
        }
        if (best == null) {
            best = a[0];
            for (Size s : a) if ((long) s.getWidth() * s.getHeight() < (long) best.getWidth() * best.getHeight()) best = s;
        }
        return best;
    }

    public void close() {
        ready = false;
        try { if (sess != null) { setTorch(false); sess.close(); } } catch (Throwable ignored) { }
        try { if (cam != null) cam.close(); } catch (Throwable ignored) { }
        try { if (reader != null) reader.close(); } catch (Throwable ignored) { }
        sess = null; cam = null; reader = null;
        if (th != null) { th.quitSafely(); th = null; }
        prev = false; pulses = 0;
    }
}
