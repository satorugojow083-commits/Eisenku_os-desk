package com.eisenku.eisentag;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.Random;

/** Todo el juego: realidad aumentada con sensores, bots, armas, power-ups y modo online por flash. */
public class GameView extends View implements SensorEventListener {
    public interface Host { void askName(); }

    static final int MENU = 0, PLAY = 1, PAUSE = 2, OVER = 3, STATS = 4;
    static final String[] WN = {"PISTOLA", "RÁFAGA", "ESCOPETA", "FRANCOTIRADOR"};
    static final float[] WD = {25, 11, 9, 95};
    static final float[] WC = {0.38f, 0.11f, 0.85f, 1.3f};
    static final int[] WM = {12, 36, 8, 5};
    static final float[] WR = {1.2f, 1.7f, 2.0f, 2.3f};
    static final float[] WS = {20, 36, 120, 5};
    static final int[] WP = {1, 1, 6, 1};
    static final String[] CN = {"ROSA EISENKU", "VERDE NEÓN", "CIAN", "ÁMBAR"};
    static final int[] CC = {0xFFFF5FB8, 0xFF39FF88, 0xFF35E0FF, 0xFFFFB63D};
    static final String[] ON = {"ESCUDO", "VIDA +40", "MUNICIÓN", "DAÑO x2"};
    static final int[] OC = {0xFF35E0FF, 0xFF39FF88, 0xFFFFD23D, 0xFFFF5FB8};

    static class Bot {
        float az0, az, el, amp, freq, phase, dist, hp, maxHp, fireT, hitT, deadT, t;
        boolean alive = true;
        int type;
    }
    static class Orb { float az, el, life = 14f; int kind; }
    static class Pop { String t; float x, y, life; int col; }
    static class Hurt { float az, life; }
    static class Btn { RectF r = new RectF(); String t; int id; int col; }
    static class Rec { String n; int s; }

    public Host host;
    public FlashLink link;
    public String name;
    final SharedPreferences sp;
    final Vibrator vib;
    final Sfx sfx = new Sfx();
    final float dp;
    final Random rnd = new Random();

    // pantalla / sensores
    float W, H;
    long lastNs = 0;
    final float[] R = {1, 0, 0, 0, 1, 0, 0, 0, 1};
    boolean haveSensor = false;
    float rx = 1, ry = 0, rz = 0, ux = 0, uy = 1, uz = 0;
    float dragYaw = 0, dragPitch = 0;
    final float fov = 64f;
    final float[] pr = new float[3];

    // estado de juego
    int state = MENU, mode = 0;
    int myId = 1, ci = 0;
    boolean teams = false;
    float hp = 100, maxHp = 100, shieldT, dmgT, cd, reloadT, muzzle, hitMark, hurtA, time, timeLeft, waveDelay = -1, respawnT, msgT;
    int wi = 0, score, kills, shots, hits, wave, ko;
    boolean dead, camReady, camChecked;
    String msg = "", camMsg = "";
    int[] ammo = WM.clone();
    final ArrayList<Bot> bots = new ArrayList<>();
    final ArrayList<Orb> orbs = new ArrayList<>();
    final ArrayList<Pop> pops = new ArrayList<>();
    final ArrayList<Hurt> hurts = new ArrayList<>();
    final ArrayList<Btn> btns = new ArrayList<>();
    boolean newRecord;

    // entrada
    boolean fireHeld;
    int firePtr = -1, dragPtr = -1;
    float lastX, lastY;
    final RectF fireR = new RectF(), wpnR = new RectF(), relR = new RectF(), pauseR = new RectF();

    // pinceles
    final Paint tp = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Paint fp = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Paint st = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Path path = new Path();

    public GameView(Context c) {
        super(c);
        dp = c.getResources().getDisplayMetrics().density;
        sp = c.getSharedPreferences("eisentag", 0);
        vib = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
        name = sp.getString("name", "EISEN");
        myId = sp.getInt("id", 1);
        teams = sp.getBoolean("teams", false);
        ci = sp.getInt("ci", 0);
        sfx.on = sp.getBoolean("snd", true);
        tp.setTypeface(Typeface.DEFAULT_BOLD);
        st.setStyle(Paint.Style.STROKE);
        st.setStrokeCap(Paint.Cap.ROUND);
    }

    // ================= ciclo de vida =================
    public void start() {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        Sensor s = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR);
        if (s == null) s = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        haveSensor = s != null;
        if (s != null) sm.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME);
        lastNs = 0;
        invalidate();
    }

    public void stop() {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        sm.unregisterListener(this);
        if (state == PLAY) { state = PAUSE; fireHeld = false; }
        buildButtons();
    }

    @Override public void onSensorChanged(SensorEvent e) { SensorManager.getRotationMatrixFromVector(R, e.values); }
    @Override public void onAccuracyChanged(Sensor s, int a) { }

    public void camStatus(boolean ok, String m) {
        camReady = ok; camChecked = true; camMsg = ok ? "" : m;
        if (!ok && state == PLAY && mode == 2) msg("Cámara: " + m);
        else if (ok && m != null && !m.equals("ok")) msg(m);
    }

    public void setName(String n) {
        n = n.replace(":", "").replace(";", "").trim().toUpperCase();
        if (n.length() > 10) n = n.substring(0, 10);
        if (n.isEmpty()) n = "EISEN";
        name = n;
        sp.edit().putString("name", name).apply();
        buildButtons();
    }

    @Override protected void onSizeChanged(int w, int h, int ow, int oh) { W = w; H = h; buildButtons(); }

    // ================= utilidades =================
    static int al(int col, int a) { return (col & 0xFFFFFF) | (a << 24); }
    static float wrap(float a) {
        while (a > Math.PI) a -= 2 * Math.PI;
        while (a < -Math.PI) a += 2 * Math.PI;
        return a;
    }
    void msg(String s) { msg = s; msgT = 2.2f; }
    void buzz(long ms) {
        if (vib == null || !vib.hasVibrator()) return;
        try {
            if (Build.VERSION.SDK_INT >= 26) vib.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
            else vib.vibrate(ms);
        } catch (Throwable ignored) { }
    }
    void pop(String t, float x, float y, int col) {
        Pop p = new Pop(); p.t = t; p.x = x; p.y = y; p.life = 1.1f; p.col = col; pops.add(p);
    }
    float yaw() { return (float) Math.atan2(-R[2], -R[5]) + dragYaw; }

    /** Proyecta una dirección del mundo (azimut/elevación) a la pantalla. */
    boolean proj(float az, float el, float[] o) {
        float foc = (W * 0.5f) / (float) Math.tan(Math.toRadians(fov / 2));
        if (!haveSensor) {
            float rel = wrap(az - dragYaw), er = el - dragPitch;
            if (Math.abs(rel) > 1.3f) return false;
            o[0] = W / 2 + (float) Math.tan(rel) * foc;
            o[1] = H / 2 - (float) Math.tan(er) * foc;
            o[2] = 1;
            return true;
        }
        double ce = Math.cos(el);
        float wx = (float) (Math.sin(az) * ce), wy = (float) (Math.cos(az) * ce), wz = (float) Math.sin(el);
        float dx = R[0] * wx + R[3] * wy + R[6] * wz;
        float dy = R[1] * wx + R[4] * wy + R[7] * wz;
        float dz = R[2] * wx + R[5] * wy + R[8] * wz;
        float f = -dz;
        o[2] = f;
        if (f < 0.08f) return false;
        float sx = dx * rx + dy * ry + dz * rz;
        float sy = dx * ux + dy * uy + dz * uz;
        o[0] = W / 2 + sx / f * foc;
        o[1] = H / 2 - sy / f * foc;
        return true;
    }

    void updateAxes() {
        int rot = ((WindowManager) getContext().getSystemService(Context.WINDOW_SERVICE)).getDefaultDisplay().getRotation();
        switch (rot) {
            case 1: rx = 0; ry = 1; rz = 0; ux = -1; uy = 0; uz = 0; break;
            case 2: rx = -1; ry = 0; rz = 0; ux = 0; uy = -1; uz = 0; break;
            case 3: rx = 0; ry = -1; rz = 0; ux = 1; uy = 0; uz = 0; break;
            default: rx = 1; ry = 0; rz = 0; ux = 0; uy = 1; uz = 0;
        }
    }

    float botSize(Bot b) { return H * 0.30f / Math.max(0.8f, b.dist * 0.45f); }

    // ================= juego =================
    void startGame(int m) {
        mode = m; hp = maxHp = 100; score = kills = shots = hits = wave = ko = 0;
        ammo = WM.clone(); wi = 0; reloadT = cd = shieldT = dmgT = muzzle = hitMark = hurtA = time = 0;
        timeLeft = 120; waveDelay = -1; dead = false; newRecord = false;
        bots.clear(); orbs.clear(); pops.clear(); hurts.clear(); fireHeld = false; firePtr = -1;
        state = PLAY; lastNs = 0;
        if (m != 2) spawnWave();
        else if (!camReady) msg(camChecked ? "Cámara: " + camMsg : "Esperando cámara…");
        else msg("Apunta tu flash a la cámara rival");
        sfx.play(7);
    }

    void spawnWave() {
        wave++;
        int n = mode == 1 ? 4 : Math.min(2 + wave, 7);
        for (int i = 0; i < n; i++) bots.add(newBot(i, n));
        if (mode == 0) msg("OLEADA " + wave);
    }

    Bot newBot(int i, int n) {
        Bot b = new Bot();
        b.az0 = yaw() + (float) ((i - (n - 1) / 2f) * (2 * Math.PI / Math.max(n, 3))) * 0.8f + (rnd.nextFloat() - 0.5f) * 0.3f;
        b.el = -0.1f + rnd.nextFloat() * 0.4f;
        b.amp = 0.15f + rnd.nextFloat() * 0.35f;
        b.freq = 0.4f + rnd.nextFloat() * 0.6f;
        b.phase = rnd.nextFloat() * 6.28f;
        b.dist = 2.5f + rnd.nextFloat() * 4f;
        b.type = (wave >= 3 && rnd.nextFloat() < 0.3f) ? 1 : 0;
        b.maxHp = b.hp = (mode == 1 ? 60 : 40 + wave * 12) * (b.type == 1 ? 1.6f : 1f);
        b.fireT = 1.5f + rnd.nextFloat() * 2.5f;
        b.az = b.az0;
        return b;
    }

    void update(float dt) {
        if (msgT > 0) msgT -= dt;
        for (Iterator<Pop> it = pops.iterator(); it.hasNext(); ) {
            Pop p = it.next(); p.life -= dt; p.y -= 42 * dp * dt; if (p.life <= 0) it.remove();
        }
        for (Iterator<Hurt> it = hurts.iterator(); it.hasNext(); ) {
            Hurt h = it.next(); h.life -= dt; if (h.life <= 0) it.remove();
        }
        if (state != PLAY) return;
        time += dt;
        if (cd > 0) cd -= dt;
        if (muzzle > 0) muzzle -= dt;
        if (hitMark > 0) hitMark -= dt;
        if (hurtA > 0) hurtA -= dt * 1.6f;
        if (shieldT > 0) shieldT -= dt;
        if (dmgT > 0) dmgT -= dt;
        if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0) ammo[wi] = WM[wi]; }
        if (dead) {
            respawnT -= dt;
            if (respawnT <= 0) { dead = false; hp = maxHp; shieldT = 3; msg("¡De vuelta!"); }
            return;
        }
        if (fireHeld) fire();
        for (Iterator<Orb> it = orbs.iterator(); it.hasNext(); ) {
            Orb o = it.next(); o.life -= dt; if (o.life <= 0) it.remove();
        }
        if (mode != 2) updateBots(dt);
        if (mode == 1) { timeLeft -= dt; if (timeLeft <= 0) endGame(); }
    }

    void updateBots(float dt) {
        int alive = 0;
        for (Bot b : bots) {
            if (b.hitT > 0) b.hitT -= dt;
            if (!b.alive) {
                if (mode == 1) {
                    b.deadT -= dt;
                    if (b.deadT <= 0) { Bot n = newBot(rnd.nextInt(4), 4); n.maxHp = n.hp = 60; copy(n, b); }
                }
                continue;
            }
            alive++;
            b.t += dt;
            b.az = b.az0 + (float) Math.sin(b.t * b.freq + b.phase) * b.amp;
            b.fireT -= dt;
            if (b.fireT <= 0 && !dead) {
                b.fireT = Math.max(0.9f, 2.4f - Math.min(wave, 7) * 0.18f) + rnd.nextFloat() * 1.6f;
                if (rnd.nextFloat() < 0.55f) hurtPlayer((6 + wave * 1.3f) * (b.type == 1 ? 1.4f : 1f), b.az);
                else sfx.play(0);
            }
        }
        if (mode == 0 && alive == 0) {
            if (waveDelay < 0) waveDelay = 2f;
            else { waveDelay -= dt; if (waveDelay <= 0) { waveDelay = -1; bots.clear(); spawnWave(); } }
        }
    }

    void copy(Bot s, Bot d) {
        d.az0 = s.az0; d.az = s.az; d.el = s.el; d.amp = s.amp; d.freq = s.freq; d.phase = s.phase;
        d.dist = s.dist; d.hp = s.hp; d.maxHp = s.maxHp; d.fireT = s.fireT; d.hitT = 0; d.t = 0; d.alive = true; d.type = s.type;
    }

    void hurtPlayer(float dmg, float az) {
        if (shieldT > 0) { pop("ESCUDO", W / 2, H * 0.6f, OC[0]); return; }
        hp -= dmg; hurtA = 0.7f; buzz(60); sfx.play(2);
        Hurt h = new Hurt(); h.az = az; h.life = 1.1f; hurts.add(h);
        if (hp <= 0) { hp = 0; endGame(); }
    }

    void fire() {
        if (state != PLAY || dead || cd > 0 || reloadT > 0) return;
        if (ammo[wi] <= 0) { reload(); return; }
        ammo[wi]--; shots++; cd = WC[wi]; muzzle = 0.08f; sfx.play(0); buzz(14);
        if (mode == 2) {
            if (link != null) link.fire(myId);
        } else {
            float dmg = WD[wi] * (dmgT > 0 ? 2f : 1f);
            boolean any = false;
            for (int i = 0; i < WP[wi]; i++) {
                float a = rnd.nextFloat() * 6.2832f;
                float r = (float) Math.sqrt(rnd.nextFloat()) * WS[wi] * dp;
                if (shootAt(W / 2 + (float) Math.cos(a) * r, H / 2 + (float) Math.sin(a) * r, dmg)) any = true;
            }
            if (any) { hits++; hitMark = 0.25f; sfx.play(1); }
        }
        if (ammo[wi] == 0) reload();
    }

    void reload() {
        if (reloadT > 0 || ammo[wi] == WM[wi]) return;
        reloadT = WR[wi]; sfx.play(4); msg("RECARGANDO…");
    }

    void nextWeapon() { wi = (wi + 1) % 4; reloadT = 0; cd = 0.25f; msg(WN[wi]); sfx.play(4); }

    boolean shootAt(float tx, float ty, float dmg) {
        for (Iterator<Orb> it = orbs.iterator(); it.hasNext(); ) {
            Orb o = it.next();
            if (proj(o.az, o.el, pr) && Math.hypot(pr[0] - tx, pr[1] - ty) < 46 * dp) {
                pickOrb(o.kind); it.remove(); return true;
            }
        }
        Bot best = null; float bd = 1e9f, bx = 0, by = 0, bs = 0;
        for (Bot b : bots) {
            if (!b.alive || !proj(b.az, b.el, pr)) continue;
            float size = botSize(b);
            float cy = pr[1] + size * 0.05f;
            if (Math.hypot(tx - pr[0], ty - cy) < size * 0.42f && b.dist < bd) { best = b; bd = b.dist; bx = pr[0]; by = pr[1]; bs = size; }
        }
        if (best == null) return false;
        boolean head = ty < by - bs * 0.15f;
        float d = dmg * (head ? 1.6f : 1f);
        best.hp -= d; best.hitT = 0.15f;
        pop(head ? "CABEZA!" : String.valueOf((int) d), bx, by - bs * 0.4f, head ? 0xFFFFD23D : 0xFFFFFFFF);
        if (best.hp <= 0) killBot(best, bx, by);
        return true;
    }

    void killBot(Bot b, float x, float y) {
        b.alive = false; b.deadT = 1.6f; kills++;
        int pts = 100 + wave * 10; score += pts;
        pop("+" + pts, x, y, CC[ci]); sfx.play(5);
        if (rnd.nextFloat() < 0.38f) {
            Orb o = new Orb(); o.az = b.az; o.el = b.el; o.kind = rnd.nextInt(4); orbs.add(o);
        }
    }

    void pickOrb(int k) {
        sfx.play(3); score += 25;
        switch (k) {
            case 0: shieldT = 6; break;
            case 1: hp = Math.min(maxHp, hp + 40); break;
            case 2: ammo = WM.clone(); reloadT = 0; break;
            default: dmgT = 8;
        }
        pop(ON[k], W / 2, H * 0.55f, OC[k]);
    }

    // ----- modo online por flash
    public void onShotSeen(int id) {
        if (state != PLAY || mode != 2 || dead || id == myId) return;
        if (teams && ((id <= 2) == (myId <= 2))) return;
        if (link != null) link.ack();
        if (shieldT > 0) { pop("ESCUDO", W / 2, H * 0.6f, OC[0]); return; }
        hp -= 20; hurtA = 0.8f; buzz(120); sfx.play(2);
        pop("-20 · J" + id, W / 2, H * 0.62f, 0xFFFF3355);
        if (hp <= 0) { hp = 0; dead = true; respawnT = 5; ko++; sfx.play(6); msg("KO · vuelves en 5s"); }
    }

    public void onAck() {
        if (state != PLAY || mode != 2) return;
        hits++; score += 50; hitMark = 0.4f; sfx.play(1);
        pop("IMPACTO CONFIRMADO", W / 2, H * 0.45f, CC[ci]);
    }

    void endGame() {
        if (state != PLAY) return;
        state = OVER; fireHeld = false; sfx.play(6);
        int games = sp.getInt("games", 0) + 1;
        int best = sp.getInt("best", 0);
        newRecord = score > best && score > 0;
        SharedPreferences.Editor ed = sp.edit();
        ed.putInt("games", games).putInt("kills", sp.getInt("kills", 0) + kills)
          .putInt("shots", sp.getInt("shots", 0) + shots).putInt("hits", sp.getInt("hits", 0) + hits);
        if (newRecord) ed.putInt("best", score);
        ArrayList<Rec> list = loadRank();
        Rec r = new Rec(); r.n = name; r.s = score; list.add(r);
        Collections.sort(list, (a, b) -> b.s - a.s);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < Math.min(5, list.size()); i++) sb.append(list.get(i).n).append(':').append(list.get(i).s).append(';');
        ed.putString("rank", sb.toString()).apply();
        buildButtons();
    }

    ArrayList<Rec> loadRank() {
        ArrayList<Rec> l = new ArrayList<>();
        String s = sp.getString("rank", "");
        for (String part : s.split(";")) {
            String[] kv = part.split(":");
            if (kv.length == 2) {
                try { Rec r = new Rec(); r.n = kv[0]; r.s = Integer.parseInt(kv[1]); l.add(r); } catch (Exception ignored) { }
            }
        }
        return l;
    }

    // ================= menús / botones =================
    void add(int id, String t, float x, float y, float w, float h, int col) {
        Btn b = new Btn(); b.id = id; b.t = t; b.col = col; b.r.set(x, y, x + w, y + h); btns.add(b);
    }

    void buildButtons() {
        btns.clear();
        if (W <= 0) return;
        float g = 10 * dp;
        int acc = CC[ci];
        if (state == MENU) {
            float lx = W * 0.05f, top = H * 0.34f, bw = W * 0.42f, bh = H * 0.15f;
            add(1, "ENTRENAMIENTO · OLEADAS", lx, top, bw, bh, acc);
            add(2, "DUELO · 2:00", lx, top + (bh + g), bw, bh, acc);
            add(3, "LÁSER ONLINE · FLASH", lx, top + 2 * (bh + g), bw, bh, 0xFF39FF88);
            float sx = W * 0.54f, sw = W * 0.20f, sh = H * 0.12f, gx = 10 * dp;
            add(4, "JUGADOR " + myId, sx, top, sw, sh, 0xFFFFFFFF);
            add(5, teams ? "EQUIPOS" : "TODOS VS TODOS", sx + sw + gx, top, sw, sh, 0xFFFFFFFF);
            add(6, "COLOR: " + CN[ci], sx, top + sh + g, sw, sh, acc);
            add(7, "SONIDO: " + (sfx.on ? "SÍ" : "NO"), sx + sw + gx, top + sh + g, sw, sh, 0xFFFFFFFF);
            add(8, "NOMBRE: " + name, sx, top + 2 * (sh + g), sw, sh, 0xFFFFFFFF);
            add(9, "RÉCORDS", sx + sw + gx, top + 2 * (sh + g), sw, sh, 0xFFFFD23D);
        } else if (state == PAUSE) {
            float bw = W * 0.34f, bh = H * 0.15f, x = (W - bw) / 2;
            add(12, "CONTINUAR", x, H * 0.38f, bw, bh, acc);
            add(13, "SALIR AL MENÚ", x, H * 0.38f + bh + g, bw, bh, 0xFFFF3355);
        } else if (state == OVER) {
            float bw = W * 0.30f, bh = H * 0.15f;
            add(10, "REINTENTAR", W / 2 - bw - g / 2, H * 0.76f, bw, bh, acc);
            add(11, "MENÚ", W / 2 + g / 2, H * 0.76f, bw, bh, 0xFFFFFFFF);
        } else if (state == STATS) {
            float bw = W * 0.30f, bh = H * 0.14f;
            add(11, "VOLVER", (W - bw) / 2, H * 0.82f, bw, bh, acc);
        }
        float r = 56 * dp;
        fireR.set(W - 24 * dp - 2 * r, H - 24 * dp - 2 * r, W - 24 * dp, H - 24 * dp);
        float r2 = 30 * dp;
        wpnR.set(fireR.left - 18 * dp - 2 * r2, H - 30 * dp - 2 * r2, fireR.left - 18 * dp, H - 30 * dp);
        relR.set(W - 36 * dp - 2 * r2, fireR.top - 18 * dp - 2 * r2, W - 36 * dp, fireR.top - 18 * dp);
        pauseR.set(14 * dp, 14 * dp, 14 * dp + 48 * dp, 14 * dp + 48 * dp);
    }

    void act(int id) {
        SharedPreferences.Editor ed = sp.edit();
        switch (id) {
            case 1: startGame(0); break;
            case 2: startGame(1); break;
            case 3: startGame(2); break;
            case 4: myId = myId % 4 + 1; ed.putInt("id", myId).apply(); break;
            case 5: teams = !teams; ed.putBoolean("teams", teams).apply(); break;
            case 6: ci = (ci + 1) % CC.length; ed.putInt("ci", ci).apply(); break;
            case 7: sfx.on = !sfx.on; ed.putBoolean("snd", sfx.on).apply(); break;
            case 8: if (host != null) host.askName(); break;
            case 9: state = STATS; break;
            case 10: startGame(mode); break;
            case 11: state = MENU; break;
            case 12: state = PLAY; lastNs = 0; break;
            case 13: state = MENU; break;
        }
        buildButtons();
    }

    // ================= entrada =================
    @Override public boolean onTouchEvent(MotionEvent e) {
        int a = e.getActionMasked(), i = e.getActionIndex();
        switch (a) {
            case MotionEvent.ACTION_DOWN:
            case MotionEvent.ACTION_POINTER_DOWN:
                down(e.getPointerId(i), e.getX(i), e.getY(i)); break;
            case MotionEvent.ACTION_MOVE:
                if (dragPtr >= 0) {
                    int k = e.findPointerIndex(dragPtr);
                    if (k >= 0) {
                        dragYaw += (e.getX(k) - lastX) * 0.004f;
                        dragPitch -= (e.getY(k) - lastY) * 0.004f;
                        lastX = e.getX(k); lastY = e.getY(k);
                    }
                }
                break;
            case MotionEvent.ACTION_UP:
            case MotionEvent.ACTION_POINTER_UP:
            case MotionEvent.ACTION_CANCEL:
                int id = e.getPointerId(i);
                if (id == firePtr) { fireHeld = false; firePtr = -1; }
                if (id == dragPtr) dragPtr = -1;
                if (a == MotionEvent.ACTION_CANCEL) { fireHeld = false; firePtr = -1; dragPtr = -1; }
                break;
        }
        return true;
    }

    void down(int ptr, float x, float y) {
        if (state == PLAY) {
            if (pauseR.contains(x, y)) { state = PAUSE; fireHeld = false; firePtr = -1; buildButtons(); return; }
            if (wpnR.contains(x, y)) { nextWeapon(); return; }
            if (relR.contains(x, y)) { reload(); return; }
            if (fireR.contains(x, y) || haveSensor) { fireHeld = true; firePtr = ptr; fire(); return; }
            dragPtr = ptr; lastX = x; lastY = y;
            return;
        }
        for (Btn b : btns) if (b.r.contains(x, y)) { act(b.id); return; }
    }

    // ================= dibujo =================
    void txt(Canvas c, String s, float x, float y, float size, int col, Paint.Align al) {
        tp.setTextSize(size * dp); tp.setColor(col); tp.setTextAlign(al); c.drawText(s, x, y, tp);
    }

    void drawBtn(Canvas c, Btn b) {
        fp.setStyle(Paint.Style.FILL); fp.setColor(0xCC10101C);
        c.drawRoundRect(b.r, 14 * dp, 14 * dp, fp);
        st.setStrokeWidth(2.5f * dp); st.setColor(b.col);
        c.drawRoundRect(b.r, 14 * dp, 14 * dp, st);
        float size = 17;
        tp.setTextSize(size * dp);
        while (tp.measureText(b.t) > b.r.width() * 0.9f && size > 8) { size -= 1; tp.setTextSize(size * dp); }
        txt(c, b.t, b.r.centerX(), b.r.centerY() + size * dp * 0.35f, size, 0xFFFFFFFF, Paint.Align.CENTER);
    }

    @Override protected void onDraw(Canvas c) {
        long n = System.nanoTime();
        float dt = lastNs == 0 ? 0.016f : Math.min(0.05f, (n - lastNs) / 1e9f);
        lastNs = n;
        updateAxes();
        update(dt);
        if (W <= 0) { postInvalidateOnAnimation(); return; }
        int acc = CC[ci];

        if (state != MENU && state != STATS) drawWorld(c);
        if (state == PLAY || state == PAUSE || state == OVER) drawHud(c, acc);

        if (state == MENU) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(0xB0070711); c.drawRect(0, 0, W, H, fp);
            txt(c, "EISENTAG AR", W * 0.05f, H * 0.19f, 46, acc, Paint.Align.LEFT);
            txt(c, "Innova. Explora. Crea.  ·  Láser tag en realidad aumentada", W * 0.05f, H * 0.26f, 15, 0xFFB8B8D0, Paint.Align.LEFT);
            for (Btn b : btns) drawBtn(c, b);
            txt(c, "Mueve el teléfono para apuntar · toca para disparar · ONLINE: dos teléfonos frente a frente (flash → cámara)",
                W * 0.05f, H * 0.93f, 12.5f, 0xFF9A9AB8, Paint.Align.LEFT);
            if (!haveSensor) txt(c, "Sin giroscopio: arrastra el dedo para apuntar", W * 0.05f, H * 0.97f, 12, 0xFFFFD23D, Paint.Align.LEFT);
        } else if (state == PAUSE) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(0xAA070711); c.drawRect(0, 0, W, H, fp);
            txt(c, "PAUSA", W / 2, H * 0.30f, 40, acc, Paint.Align.CENTER);
            for (Btn b : btns) drawBtn(c, b);
        } else if (state == OVER) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(0xCC070711); c.drawRect(0, 0, W, H, fp);
            txt(c, mode == 1 ? "TIEMPO" : "FIN DE LA PARTIDA", W / 2, H * 0.20f, 36, acc, Paint.Align.CENTER);
            txt(c, "PUNTOS  " + score, W / 2, H * 0.36f, 34, 0xFFFFFFFF, Paint.Align.CENTER);
            int acr = shots > 0 ? hits * 100 / shots : 0;
            txt(c, "Bajas " + kills + "   ·   Disparos " + shots + "   ·   Precisión " + acr + "%", W / 2, H * 0.47f, 17, 0xFFB8B8D0, Paint.Align.CENTER);
            if (mode == 0) txt(c, "Oleada alcanzada: " + wave, W / 2, H * 0.55f, 17, 0xFFB8B8D0, Paint.Align.CENTER);
            if (newRecord) txt(c, "★ NUEVO RÉCORD ★", W / 2, H * 0.66f, 26, 0xFFFFD23D, Paint.Align.CENTER);
            for (Btn b : btns) drawBtn(c, b);
        } else if (state == STATS) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(0xDD070711); c.drawRect(0, 0, W, H, fp);
            txt(c, "RÉCORDS Y ESTADÍSTICAS", W / 2, H * 0.14f, 30, acc, Paint.Align.CENTER);
            ArrayList<Rec> l = loadRank();
            float y = H * 0.26f;
            if (l.isEmpty()) txt(c, "Aún no hay partidas. ¡Juega una!", W / 2, y, 18, 0xFFB8B8D0, Paint.Align.CENTER);
            for (int k = 0; k < l.size(); k++) {
                txt(c, (k + 1) + ".  " + l.get(k).n, W * 0.30f, y, 20, k == 0 ? 0xFFFFD23D : 0xFFFFFFFF, Paint.Align.LEFT);
                txt(c, String.valueOf(l.get(k).s), W * 0.70f, y, 20, k == 0 ? 0xFFFFD23D : 0xFFFFFFFF, Paint.Align.RIGHT);
                y += H * 0.075f;
            }
            int sh = sp.getInt("shots", 0), ht = sp.getInt("hits", 0);
            txt(c, "Partidas " + sp.getInt("games", 0) + "  ·  Bajas " + sp.getInt("kills", 0) + "  ·  Precisión global " + (sh > 0 ? ht * 100 / sh : 0) + "%",
                W / 2, H * 0.74f, 16, 0xFFB8B8D0, Paint.Align.CENTER);
            for (Btn b : btns) drawBtn(c, b);
        }
        postInvalidateOnAnimation();
    }

    void drawWorld(Canvas c) {
        for (Orb o : orbs) {
            if (!proj(o.az, o.el, pr)) continue;
            float pulse = 1f + 0.15f * (float) Math.sin(time * 6);
            fp.setStyle(Paint.Style.FILL); fp.setColor(al(OC[o.kind], 70)); c.drawCircle(pr[0], pr[1], 34 * dp * pulse, fp);
            fp.setColor(al(OC[o.kind], 230)); c.drawCircle(pr[0], pr[1], 18 * dp * pulse, fp);
            txt(c, ON[o.kind], pr[0], pr[1] - 40 * dp, 11, OC[o.kind], Paint.Align.CENTER);
        }
        for (Bot b : bots) {
            if (!b.alive || !proj(b.az, b.el, pr)) continue;
            drawBot(c, b, pr[0], pr[1]);
        }
    }

    void drawBot(Canvas c, Bot b, float x, float y) {
        float s = botSize(b);
        int col = b.type == 1 ? 0xFFFF9A3D : 0xFFFF3355;
        fp.setStyle(Paint.Style.FILL);
        RectF body = new RectF(x - s * 0.24f, y - s * 0.12f, x + s * 0.24f, y + s * 0.30f);
        fp.setColor(b.hitT > 0 ? 0xFFFFFFFF : 0xDD150A1A);
        c.drawRoundRect(body, s * 0.08f, s * 0.08f, fp);
        c.drawCircle(x, y - s * 0.26f, s * 0.15f, fp);
        st.setColor(al(col, 90)); st.setStrokeWidth(7 * dp);
        c.drawRoundRect(body, s * 0.08f, s * 0.08f, st);
        c.drawCircle(x, y - s * 0.26f, s * 0.15f, st);
        st.setColor(col); st.setStrokeWidth(2.5f * dp);
        c.drawRoundRect(body, s * 0.08f, s * 0.08f, st);
        c.drawCircle(x, y - s * 0.26f, s * 0.15f, st);
        c.drawLine(x - s * 0.12f, y + s * 0.30f, x - s * 0.14f, y + s * 0.5f, st);
        c.drawLine(x + s * 0.12f, y + s * 0.30f, x + s * 0.14f, y + s * 0.5f, st);
        fp.setColor(col);
        c.drawRect(x - s * 0.09f, y - s * 0.29f, x + s * 0.09f, y - s * 0.25f, fp);
        float bw = s * 0.55f, by = y - s * 0.52f;
        fp.setColor(0x99000000); c.drawRect(x - bw / 2, by, x + bw / 2, by + 5 * dp, fp);
        fp.setColor(col); c.drawRect(x - bw / 2, by, x - bw / 2 + bw * Math.max(0, b.hp) / b.maxHp, by + 5 * dp, fp);
    }

    void drawHud(Canvas c, int acc) {
        float cx = W / 2, cy = H / 2, yaw = yaw();
        // daño direccional
        for (Hurt h : hurts) {
            float rel = h.az - yaw, r = 120 * dp;
            float ax = cx + (float) Math.sin(rel) * r, ay = cy - (float) Math.cos(rel) * r;
            fp.setStyle(Paint.Style.FILL); fp.setColor(al(0xFFFF3355, (int) (Math.min(1f, h.life) * 230)));
            path.reset();
            float a = rel, s = 16 * dp;
            path.moveTo(ax + (float) Math.sin(a) * s, ay - (float) Math.cos(a) * s);
            path.lineTo(ax + (float) Math.sin(a + 2.5f) * s, ay - (float) Math.cos(a + 2.5f) * s);
            path.lineTo(ax + (float) Math.sin(a - 2.5f) * s, ay - (float) Math.cos(a - 2.5f) * s);
            path.close(); c.drawPath(path, fp);
        }
        if (hurtA > 0) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(al(0xFFFF0033, (int) (Math.min(0.5f, hurtA * 0.5f) * 255))); c.drawRect(0, 0, W, H, fp);
        }
        if (shieldT > 0) {
            st.setColor(al(OC[0], 140)); st.setStrokeWidth(8 * dp); c.drawRect(0, 0, W, H, st);
        }
        // mira
        float spread = Math.max(6 * dp, WS[wi] * dp * 0.55f);
        int mc = hitMark > 0 ? 0xFFFFFFFF : acc;
        st.setColor(mc); st.setStrokeWidth(2 * dp);
        c.drawCircle(cx, cy, spread, st);
        c.drawLine(cx - spread - 10 * dp, cy, cx - spread + 4 * dp, cy, st);
        c.drawLine(cx + spread - 4 * dp, cy, cx + spread + 10 * dp, cy, st);
        c.drawLine(cx, cy - spread - 10 * dp, cx, cy - spread + 4 * dp, st);
        c.drawLine(cx, cy + spread - 4 * dp, cx, cy + spread + 10 * dp, st);
        if (hitMark > 0) {
            float k = 14 * dp; st.setStrokeWidth(3 * dp);
            c.drawLine(cx - k, cy - k, cx - k / 2, cy - k / 2, st); c.drawLine(cx + k, cy - k, cx + k / 2, cy - k / 2, st);
            c.drawLine(cx - k, cy + k, cx - k / 2, cy + k / 2, st); c.drawLine(cx + k, cy + k, cx + k / 2, cy + k / 2, st);
        }
        if (muzzle > 0) { fp.setStyle(Paint.Style.FILL); fp.setColor(al(acc, 90)); c.drawCircle(cx, cy, 26 * dp, fp); }

        drawRadar(c, yaw, acc);

        // cabecera
        fp.setStyle(Paint.Style.FILL); fp.setColor(0x99070711); c.drawRoundRect(pauseR, 12 * dp, 12 * dp, fp);
        txt(c, "II", pauseR.centerX(), pauseR.centerY() + 7 * dp, 20, 0xFFFFFFFF, Paint.Align.CENTER);
        txt(c, name + "  ·  " + score + " pts", pauseR.right + 12 * dp, 40 * dp, 18, 0xFFFFFFFF, Paint.Align.LEFT);
        String top;
        if (mode == 0) top = "OLEADA " + wave;
        else if (mode == 1) { int t = (int) Math.max(0, timeLeft); top = String.format("%d:%02d", t / 60, t % 60); }
        else top = "ONLINE · J" + myId + (teams ? (myId <= 2 ? " · EQUIPO ROJO" : " · EQUIPO AZUL") : " · TODOS VS TODOS");
        txt(c, top, cx, 38 * dp, 20, acc, Paint.Align.CENTER);

        // vida
        float bx = 24 * dp, by = H - 40 * dp, bw = 220 * dp, bh = 16 * dp;
        fp.setColor(0x99000000); c.drawRoundRect(new RectF(bx, by, bx + bw, by + bh), 8 * dp, 8 * dp, fp);
        fp.setColor(hp > 35 ? 0xFF39FF88 : 0xFFFF3355);
        c.drawRoundRect(new RectF(bx, by, bx + bw * Math.max(0, hp) / maxHp, by + bh), 8 * dp, 8 * dp, fp);
        txt(c, "VIDA " + (int) hp, bx, by - 8 * dp, 14, 0xFFFFFFFF, Paint.Align.LEFT);
        txt(c, WN[wi] + "   " + (reloadT > 0 ? "recargando…" : ammo[wi] + " / " + WM[wi]), bx, by - 30 * dp, 17, acc, Paint.Align.LEFT);
        String buffs = (shieldT > 0 ? "ESCUDO " + (int) Math.ceil(shieldT) + "s  " : "") + (dmgT > 0 ? "DAÑO x2 " + (int) Math.ceil(dmgT) + "s" : "");
        if (!buffs.isEmpty()) txt(c, buffs, bx, by - 54 * dp, 14, 0xFFFFD23D, Paint.Align.LEFT);

        // botones
        circleBtn(c, fireR, "FUEGO", acc, fireHeld);
        circleBtn(c, wpnR, "ARMA", 0xFFFFFFFF, false);
        circleBtn(c, relR, "R", 0xFFFFD23D, false);

        for (Pop p : pops) txt(c, p.t, p.x, p.y, 20, al(p.col, (int) (Math.min(1f, p.life * 2) * 255)), Paint.Align.CENTER);
        if (msgT > 0) txt(c, msg, cx, H * 0.80f, 20, 0xFFFFFFFF, Paint.Align.CENTER);
        if (dead) {
            fp.setStyle(Paint.Style.FILL); fp.setColor(0x99000000); c.drawRect(0, 0, W, H, fp);
            txt(c, "KO", cx, cy - 10 * dp, 54, 0xFFFF3355, Paint.Align.CENTER);
            txt(c, "vuelves en " + (int) Math.ceil(Math.max(0, respawnT)) + "s", cx, cy + 28 * dp, 20, 0xFFFFFFFF, Paint.Align.CENTER);
        }
        if (mode == 2) {
            txt(c, "Impactos " + hits + "  ·  KO " + ko, cx, H - 20 * dp, 15, 0xFFB8B8D0, Paint.Align.CENTER);
        } else if (mode == 0 && waveDelay >= 0) {
            txt(c, "OLEADA SUPERADA", cx, H * 0.30f, 28, acc, Paint.Align.CENTER);
        }
    }

    void circleBtn(Canvas c, RectF r, String t, int col, boolean on) {
        fp.setStyle(Paint.Style.FILL); fp.setColor(on ? al(col, 170) : 0x99070711);
        c.drawCircle(r.centerX(), r.centerY(), r.width() / 2, fp);
        st.setColor(col); st.setStrokeWidth(3 * dp);
        c.drawCircle(r.centerX(), r.centerY(), r.width() / 2, st);
        txt(c, t, r.centerX(), r.centerY() + 6 * dp, r.width() > 80 * dp ? 18 : 13, 0xFFFFFFFF, Paint.Align.CENTER);
    }

    void drawRadar(Canvas c, float yaw, int acc) {
        float cx = W - 78 * dp, cy = 78 * dp, r = 58 * dp;
        fp.setStyle(Paint.Style.FILL); fp.setColor(0x99070711); c.drawCircle(cx, cy, r, fp);
        st.setColor(al(acc, 200)); st.setStrokeWidth(1.5f * dp); c.drawCircle(cx, cy, r, st);
        float half = (float) Math.toRadians(fov / 2);
        c.drawLine(cx, cy, cx + (float) Math.sin(-half) * r, cy - (float) Math.cos(-half) * r, st);
        c.drawLine(cx, cy, cx + (float) Math.sin(half) * r, cy - (float) Math.cos(half) * r, st);
        fp.setColor(0xFFFFFFFF); c.drawCircle(cx, cy, 3 * dp, fp);
        for (Bot b : bots) {
            if (!b.alive) continue;
            float rel = b.az - yaw, d = Math.max(0.3f, Math.min(0.95f, 0.3f + (b.dist - 2.5f) * 0.1f));
            fp.setColor(b.type == 1 ? 0xFFFF9A3D : 0xFFFF3355);
            c.drawCircle(cx + (float) Math.sin(rel) * r * d, cy - (float) Math.cos(rel) * r * d, 4 * dp, fp);
        }
        for (Orb o : orbs) {
            float rel = o.az - yaw;
            fp.setColor(OC[o.kind]);
            c.drawCircle(cx + (float) Math.sin(rel) * r * 0.6f, cy - (float) Math.cos(rel) * r * 0.6f, 3.5f * dp, fp);
        }
    }
}
