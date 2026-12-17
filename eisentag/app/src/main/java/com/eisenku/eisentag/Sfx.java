package com.eisenku.eisentag;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Efectos de sonido sintetizados (sin archivos de audio). */
public class Sfx {
    static final int RATE = 22050;
    public volatile boolean on = true;
    private final ExecutorService ex = Executors.newCachedThreadPool();
    private final short[][] cache = new short[8][];

    /** 0 disparo, 1 impacto, 2 daño, 3 power-up, 4 recarga, 5 baja, 6 fin, 7 inicio */
    public void play(final int kind) {
        if (!on) return;
        ex.execute(new Runnable() {
            @Override public void run() {
                try {
                    short[] s = get(kind);
                    AudioTrack t = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                        .setAudioFormat(new AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(RATE)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(s.length * 2)
                        .setTransferMode(AudioTrack.MODE_STATIC).build();
                    t.write(s, 0, s.length);
                    t.play();
                    Thread.sleep(s.length * 1000L / RATE + 80);
                    t.release();
                } catch (Throwable ignored) { }
            }
        });
    }

    private synchronized short[] get(int k) {
        if (cache[k] == null) cache[k] = make(k);
        return cache[k];
    }

    private static short[] make(int k) {
        switch (k) {
            case 0: return tone(1500, 260, 0.13f, 0.55f, false);
            case 1: return tone(900, 1300, 0.07f, 0.5f, true);
            case 2: return tone(200, 90, 0.22f, 0.7f, true);
            case 3: return cat(tone(600, 600, 0.07f, 0.5f, false), tone(800, 800, 0.07f, 0.5f, false), tone(1100, 1100, 0.12f, 0.5f, false));
            case 4: return cat(tone(400, 300, 0.05f, 0.5f, true), new short[1500], tone(500, 700, 0.07f, 0.5f, true));
            case 5: return cat(tone(500, 1200, 0.14f, 0.6f, false), tone(1200, 1500, 0.10f, 0.5f, false));
            case 6: return cat(tone(700, 500, 0.18f, 0.6f, false), tone(500, 300, 0.18f, 0.6f, false), tone(300, 120, 0.3f, 0.6f, false));
            default: return cat(tone(500, 900, 0.1f, 0.5f, false), tone(900, 1400, 0.14f, 0.5f, false));
        }
    }

    private static short[] tone(float f0, float f1, float dur, float vol, boolean square) {
        int n = (int) (RATE * dur);
        short[] s = new short[n];
        double ph = 0;
        for (int i = 0; i < n; i++) {
            float p = i / (float) n;
            float f = f0 + (f1 - f0) * p;
            ph += 2 * Math.PI * f / RATE;
            double v = Math.sin(ph);
            if (square) v = v >= 0 ? 0.8 : -0.8;
            float env = (1f - p) * Math.min(1f, i / 80f);
            s[i] = (short) (v * env * vol * Short.MAX_VALUE);
        }
        return s;
    }

    private static short[] cat(short[]... parts) {
        int n = 0;
        for (short[] p : parts) n += p.length;
        short[] r = new short[n];
        int o = 0;
        for (short[] p : parts) { System.arraycopy(p, 0, r, o, p.length); o += p.length; }
        return r;
    }
}
