// A small ray caster for a lidar landscape: max-mip height field, baked sun and sky light, one scale model (obelisk). Used by terrain.py.
// g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC terrain.cpp -o terrain.so
#include <cmath>
#include <cstdint>
#include <vector>
#include <algorithm>
#include <cstring>
using namespace std;
struct V { float x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, float s) { return {a.x * s, a.y * s, a.z * s}; }
static inline V mul(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V norm(V a) { return a * (1.f / sqrtf(dot(a, a))); }
static inline V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static inline V lerp(V a, V b, float t) { return a * (1 - t) + b * t; }
static inline float sat(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
struct Rng { uint32_t s; float f() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >> 8) * (1.f / 16777216.f); } };
struct Grid {                                    // rows go north (y up), cell c metres, corner x0 y0
    int w, h; float c, x0, y0; const float *z; vector<vector<float>> mip; vector<pair<int,int>> dim;
    void init(int W, int H, float C, float X, float Y, const float *Z) {
        w = W; h = H; c = C; x0 = X; y0 = Y; z = Z; mip.clear(); dim.clear(); int a = w - 1, b = h - 1; vector<float> m(a * b);
        for (int j = 0; j < b; j++) for (int i = 0; i < a; i++) m[j * a + i] = max(max(z[j * w + i], z[j * w + i + 1]), max(z[(j + 1) * w + i], z[(j + 1) * w + i + 1]));
        mip.push_back(m); dim.push_back({a, b});
        while (a > 1 || b > 1) { int a2 = (a + 1) / 2, b2 = (b + 1) / 2; vector<float> n(a2 * b2, -1e9f); auto &p = mip.back(); for (int j = 0; j < b; j++) for (int i = 0; i < a; i++) n[(j / 2) * a2 + i / 2] = max(n[(j / 2) * a2 + i / 2], p[j * a + i]); mip.push_back(n); dim.push_back({a2, b2}); a = a2; b = b2; }
    }
    bool in(float x, float y) const { return x > x0 && y > y0 && x < x0 + (w - 1) * c && y < y0 + (h - 1) * c; }
    float at(float x, float y) const { float u = (x - x0) / c, v = (y - y0) / c; int i = min(max((int)u, 0), w - 2), j = min(max((int)v, 0), h - 2); u -= i; v -= j; const float *p = z + j * w + i; return (p[0] * (1 - u) + p[1] * u) * (1 - v) + (p[w] * (1 - u) + p[w + 1] * u) * v; }
    V nor(float x, float y, float e) const { return norm({at(x - e, y) - at(x + e, y), at(x, y - e) - at(x, y + e), 2 * e}); }
    // first hit between t0 and t1, or -1
    float hit(V o, V d, float t0, float t1) const {
        float X1 = x0 + (w - 1) * c, Y1 = y0 + (h - 1) * c;
        for (int k = 0; k < 2; k++) { float oo = k ? o.y : o.x, dd = k ? d.y : d.x, a = k ? y0 : x0, b = k ? Y1 : X1; if (fabsf(dd) < 1e-9f) { if (oo < a || oo > b) return -1; continue; } float p = (a - oo) / dd, q = (b - oo) / dd; if (p > q) swap(p, q); t0 = max(t0, p); t1 = min(t1, q); }
        if (t0 >= t1) return -1; int L = min(6, (int)mip.size() - 1); float t = t0 + 1e-3f;
        for (int it = 0; it < 4000 && t < t1; it++) {
            float px = o.x + d.x * t, py = o.y + d.y * t; float s = c * (1 << L); int i = min(max((int)((px - x0) / s), 0), dim[L].first - 1), j = min(max((int)((py - y0) / s), 0), dim[L].second - 1);
            float ex = t1; if (d.x > 1e-9f) ex = min(ex, (x0 + (i + 1) * s - o.x) / d.x); else if (d.x < -1e-9f) ex = min(ex, (x0 + i * s - o.x) / d.x);
            if (d.y > 1e-9f) ex = min(ex, (y0 + (j + 1) * s - o.y) / d.y); else if (d.y < -1e-9f) ex = min(ex, (y0 + j * s - o.y) / d.y);
            ex = max(ex, t); float lo = min(o.z + d.z * t, o.z + d.z * ex);
            if (lo > mip[L][j * dim[L].first + i]) { t = ex + 1e-3f * max(1.f, t * 1e-3f); if (L < (int)mip.size() - 1 && L < 8) L++; continue; }
            if (L > 0) { L--; continue; }
            float ga = o.z + d.z * t - at(px, py); if (ga <= 0) return t; float ta = t;
            for (int k = 1; k <= 3; k++) { float tb = t + (ex - t) * k / 3; float gb = o.z + d.z * tb - at(o.x + d.x * tb, o.y + d.y * tb); if (gb <= 0) return ta + (tb - ta) * ga / (ga - gb + 1e-9f); ta = tb; ga = gb; }
            t = ex + 1e-3f * max(1.f, t * 1e-3f);
        }
        return -1;
    }
};
static Grid N, F;                                // near (lidar), far
static vector<float> S; static vector<V> A;      // sun share and sky light on the near grid
static const uint8_t *T1, *T2; static int t1w, t2w; static float t1s, t2s, t1x, t1y;    // photo textures: square, centre t1x t1y, size t1s; row 0 = north
static const float *SKY; static int skw, skh; static V SUN, SUNC; static float SUNR;
struct Par { float haze[3], hk, sat, val, tint[3], rise; } PR;

static float LUT[256];
static V sky(V d) { float u = atan2f(d.x, d.y) / 6.2831853f + .5f, v = acosf(max(-1.f, min(1.f, max(d.z, .002f)))) / 3.14159265f; float x = u * skw - .5f, y = v * skh - .5f; int i = (int)floorf(x), j = min(max((int)y, 0), skh - 2); x -= i; y = sat(y - j); auto g = [&](int a, int b) { const float *p = SKY + 3 * (b * skw + ((a % skw) + skw) % skw); return V{p[0], p[1], p[2]}; }; return lerp(lerp(g(i, j), g(i + 1, j), x), lerp(g(i, j + 1), g(i + 1, j + 1), x), y); }
static V tex(const uint8_t *T, int n, float size, float cx, float cy, float x, float y) { if (!(fabsf(x) < 1e6f && fabsf(y) < 1e6f)) x = y = 0; float u = ((x - cx) / size + .5f) * n - .5f, v = (.5f - (y - cy) / size) * n - .5f; u = min(max(u, 0.f), n - 1.01f); v = min(max(v, 0.f), n - 1.01f); int i = u, j = v; u -= i; v -= j; auto g = [&](int a, int b) { const uint8_t *p = T + 3 * ((size_t)b * n + a); return V{LUT[p[0]], LUT[p[1]], LUT[p[2]]}; }; return lerp(lerp(g(i, j), g(i + 1, j), u), lerp(g(i, j + 1), g(i + 1, j + 1), u), v); }
static inline float hsh(int x, int y, int k) { uint32_t h = x * 374761393u + y * 668265263u + k * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777216.f; }
static float vn(float x, float y, int k) { float a = floorf(x), b = floorf(y); int i = a, j = b; x -= a; y -= b; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); return (hsh(i, j, k) * (1 - x) + hsh(i + 1, j, k) * x) * (1 - y) + (hsh(i, j + 1, k) * (1 - x) + hsh(i + 1, j + 1, k) * x) * y; }
// fractal grain; octaves finer than the pixel footprint fp are left out
static float grain(float x, float y, float fp) { float s = 0, a = .5f, l = 4.f; for (int k = 0; k < 6; k++) { float w = sat(l / fp * .6f - .6f); s += a * w * (vn(x / l, y / l, k) - .5f); x = x * .8f + y * .6f; y = y * .8f - x * .1f; a *= .68f; l *= .47f; } return s; }
extern "C" {
void setup(int nw, int nh, float nc, float nx, float ny, const float *nz, int fw, int fh, float fc, float fx, float fy, const float *fz, const uint8_t *a, int an, float as, const uint8_t *b, int bn, float bs, float tx, float ty, const float *sk, int sw, int sh, const float *sun, const float *par) {
    N.init(nw, nh, nc, nx, ny, nz); F.init(fw, fh, fc, fx, fy, fz); T1 = a; t1w = an; t1s = as; T2 = b; t2w = bn; t2s = bs; t1x = tx; t1y = ty; SKY = sk; skw = sw; skh = sh; SUN = {sun[0], sun[1], sun[2]}; SUNC = {sun[3], sun[4], sun[5]}; SUNR = sun[6]; memcpy(&PR, par, sizeof PR); for (int i = 0; i < 256; i++) { float c = i / 255.f; LUT[i] = c <= .04045f ? c / 12.92f : powf((c + .055f) / 1.055f, 2.4f); } }
static V albedo(float x, float y, float fp, float slope) {
    float r = max(fabsf(x - t1x), fabsf(y - t1y)), k = sat((r - .40f * t1s) / (.09f * t1s)), k2 = sat((r - .36f * t2s) / (.12f * t2s)); V c; if (k < 1) c = tex(T1, t1w, t1s, t1x, t1y, x, y); if (k > 0) { V d = tex(T2, t2w, t2s, t1x, t1y, x, y); d = lerp(d, {.23f, .165f, .12f}, k2); c = k < 1 ? lerp(c, d, k) : d; }
    float l = dot(c, {.3f, .59f, .11f}); c = lerp({l, l, l}, c, PR.sat) * PR.val; c = {max(c.x, 0.f) * PR.tint[0], max(c.y, 0.f) * PR.tint[1], max(c.z, 0.f) * PR.tint[2]}; return c; }
void bake(int rays, int seed) {                  // sun visibility and sky + one bounce, every grid point
    int W = N.w, H = N.h; S.assign((size_t)W * H, 1); A.assign((size_t)W * H, {0, 0, 0}); V t1 = norm(cross(SUN, {0, 0, 1})), t2 = cross(t1, SUN);
#pragma omp parallel for schedule(dynamic, 8)
    for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { Rng g{(uint32_t)(j * 7919 + i * 104729 + seed) | 1u}; for (int k = 0; k < 4; k++) g.f(); float x = N.x0 + i * N.c, y = N.y0 + j * N.c; x = min(max(x, N.x0 + 1.5f), N.x0 + (W - 3) * N.c); y = min(max(y, N.y0 + 1.5f), N.y0 + (H - 3) * N.c); V n = N.nor(x, y, 1.f), o = V{x, y, N.at(x, y)} + n * .15f; int ns = 8; float s = 0;
        if (dot(n, SUN) > -.1f) for (int k = 0; k < ns; k++) { float a = 6.2831853f * (k + g.f()) / ns, r = SUNR * sqrtf(g.f()); V d = norm(SUN + t1 * (r * cosf(a)) + t2 * (r * sinf(a))); s += N.hit(o, d, .3f, 3500) < 0; } S[(size_t)j * W + i] = s / ns;
        V ta = norm(cross(n, fabsf(n.x) > .5f ? V{0, 1, 0} : V{1, 0, 0})), tb = cross(n, ta), q{0, 0, 0}; for (int k = 0; k < rays; k++) { float a = 6.2831853f * ((k * .61803f) - floorf(k * .61803f) + g.f() * .3f), u = (k + g.f()) / rays, r = sqrtf(u); V d = norm(ta * (r * cosf(a)) + tb * (r * sinf(a)) + n * sqrtf(1 - u)); float t = N.hit(o, d, .3f, 1200); if (t < 0) q = q + (d.z > 0 ? sky(d) : V{.02f, .015f, .01f}); else { float hx = o.x + d.x * t, hy = o.y + d.y * t; V m = N.nor(hx, hy, 2); float c = max(0.f, dot(m, SUN)); if (c > 0 && t > 20 && N.hit(V{hx, hy, N.at(hx, hy) + .4f}, SUN, .5f, 3000) > 0) c = 0; q = q + mul(V{.27f, .19f, .13f}, SUNC * c + V{.25f, .28f, .34f} * .3f); } } A[(size_t)j * W + i] = q * (1.f / rays); } }
void light_io(float *s, float *a, int put) { size_t n = (size_t)N.w * N.h; if (put) { S.assign(s, s + n); A.resize(n); memcpy(A.data(), a, n * 12); } else { memcpy(s, S.data(), n * 4); memcpy(a, A.data(), n * 12); } }
}
// ---- the obelisk: planes n.p<=d; base at (0,0,oz), turned by OA
static float OZ, OA = .35f; static const float FT = .3048f;
static bool obel(V o, V d, float &t, V &n, float &hgt) {
    float ca = cosf(OA), sa = sinf(OA); V p{o.x * ca + o.y * sa, -o.x * sa + o.y * ca, o.z - OZ}, e{d.x * ca + d.y * sa, -d.x * sa + d.y * ca, d.z}; float b0 = 55.125f * FT / 2, b1 = 34.458f * FT / 2, h1 = 500 * FT, H = 555.427f * FT; float ta = 0, tb = 1e9; V m{0, 0, 0};
    for (int k = 0; k < 9; k++) { V q; float D; if (k == 8) { q = {0, 0, -1}; D = 30; } else { float a = (k & 3) * 1.5707963f, c = roundf(cosf(a)), s = roundf(sinf(a)); if (k < 4) { float g = (b0 - b1) / h1, l = 1 / sqrtf(1 + g * g); q = {c * l, s * l, g * l}; D = b0 * l; } else { float g = b1 / (H - h1), l = 1 / sqrtf(1 + g * g); q = {c * l, s * l, g * l}; D = H * g * l; } } float dn = dot(q, e), dd = D - dot(q, p); if (fabsf(dn) < 1e-9f) { if (dd < 0) return false; continue; } float x = dd / dn; if (dn < 0) { if (x > ta) { ta = x; m = q; } } else tb = min(tb, x); if (ta > tb) return false; }
    if (ta <= 0) return false; t = ta; n = {m.x * ca - m.y * sa, m.x * sa + m.y * ca, m.z}; hgt = p.z + e.z * ta; return true; }
static float bil(const float *p, float x, float y) { float u = (x - N.x0) / N.c, v = (y - N.y0) / N.c; int i = min(max((int)u, 0), N.w - 2), j = min(max((int)v, 0), N.h - 2); u = sat(u - i); v = sat(v - j); p += (size_t)j * N.w + i; return (p[0] * (1 - u) + p[1] * u) * (1 - v) + (p[N.w] * (1 - u) + p[N.w + 1] * u) * v; }
static V bil(const V *p, float x, float y) { float u = (x - N.x0) / N.c, v = (y - N.y0) / N.c; int i = min(max((int)u, 0), N.w - 2), j = min(max((int)v, 0), N.h - 2); u = sat(u - i); v = sat(v - j); p += (size_t)j * N.w + i; return lerp(lerp(p[0], p[1], u), lerp(p[N.w], p[N.w + 1], u), v); }
// thin high cloud, modelled (not a real sky of a real day)
static V skyc(V d) { V c = sky(d); if (d.z < .015f) return c; float k = 1.f / (d.z + .10f), x = d.x * k, y = d.y * k; float a = x * .82f + y * .57f, b = -x * .57f + y * .82f; float w = vn(a * 1.1f + 7, b * 1.1f + 3, 11) * 1.2f; float s = 0, m = .5f, u = a * 1.1f + w, v = b * 4.2f + w * 1.6f; for (int i = 0; i < 6; i++) { s += m * vn(u, v, 20 + i); u = u * 2.03f + 1.7f; v = v * 2.11f + 9.2f; m *= .55f; } float al = sat((s - .47f) * 3.2f) * .55f * sat((d.z - .015f) * 9) * sat(vn(a * .8f + 3, b * .8f, 5) * 2.2f - .5f); float g = powf(max(0.f, dot(d, SUN)), 4); return lerp(c, V{.62f, .50f, .42f} * (1.f + 1.2f * g), al); }
extern "C" void frame(int W, int H, int spp, const float *cams, int seed, float *out) {
    // cams: two cameras (shutter open, close), each pos3 right3 up3 fwd3 tan(fov/2 vertical) obeliskz
#pragma omp parallel for schedule(dynamic, 4)
    for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { Rng g{(uint32_t)(j * 7919 + i * 104729 + seed * 15485863) | 1u}; for (int k = 0; k < 5; k++) g.f(); V sum{0, 0, 0};
        for (int s = 0; s < spp; s++) { float sh = (s + g.f()) / spp, c[14]; for (int k = 0; k < 14; k++) c[k] = cams[k] * (1 - sh) + cams[14 + k] * sh; 
            static const float R2x = .7548776662f, R2y = .5698402910f; float jx = s * R2x + g.f() * .35f, jy = s * R2y + g.f() * .35f; jx -= floorf(jx); jy -= floorf(jy);
            float x = (2 * (i + jx) / W - 1) * c[12] * W / H, y = (1 - 2 * (j + jy) / H) * c[12]; V o{c[0], c[1], c[2]}, d = norm(V{c[9], c[10], c[11]} + V{c[3], c[4], c[5]} * x + V{c[6], c[7], c[8]} * y); V col;
            float t = N.in(o.x, o.y) || 1 ? N.hit(o, d, 0, 1e6) : -1; bool nr = t > 0; if (!nr) t = F.hit(o, d, 0, 2e5); if (!nr && t > 0 && N.in(o.x + d.x * t, o.y + d.y * t)) { V o2 = o + d * (t + 200); float q = F.hit(o2, d, 0, 2e5); t = q > 0 ? q + t + 200 : -1; }
            float to, hg; V no; bool ob = obel(o, d, to, no, hg) && (t < 0 || to < t);
            V hz{PR.haze[0], PR.haze[1], PR.haze[2]};
            if (ob) { V p = o + d * to; float cs = max(0.f, dot(no, SUN)); if (cs > 0 && N.hit(p + no * .3f, SUN, .5f, 3500) > 0) cs = 0; V am = lerp(V{.20f, .17f, .14f}, sky(norm(no + V{0, 0, .6f})), .55f) * .62f; float fp = to * 2 * c[12] / H; float jn = fmodf(hg + 100, .61f) < .03f ? .82f : 1.f; jn = 1 - (1 - jn) * sat(.12f / fp); float bl = vn(hg / .61f, floorf(hg / .61f), 3) * .10f + .95f; V al = hg < 152 * FT ? V{.70f, .67f, .61f} : V{.66f, .62f, .555f}; col = mul(al * (jn * bl), SUNC * cs + am); float f = 1 - expf(-to / PR.hk); col = lerp(col, hz, f); }
            else if (t > 0) { V p = o + d * t; float fp = t * 2 * c[12] / H; V n; float vis; V am; if (nr) { n = N.nor(p.x, p.y, max(1.f, fp)); vis = bil(S.data(), p.x, p.y); am = bil(A.data(), p.x, p.y); } else { n = F.nor(p.x, p.y, 60); vis = 1; am = {.10f, .115f, .15f}; }
                float gr = 0; if (fp < 6) { float e = max(.25f, fp); gr = grain(p.x, p.y, fp); float gx = grain(p.x + e, p.y, fp) - gr, gy = grain(p.x, p.y + e, fp) - gr; n = norm(n + V{-gx, -gy, 0} * (.38f / e)); }
                V al = albedo(p.x, p.y, fp, n.z) * (1 + .9f * gr); float cs = max(0.f, dot(n, SUN)); float q, qq; V qn; if (vis > 0 && cs > 0 && fabsf(p.x) < 1500 && obel(p, SUN, q, qn, qq)) vis = 0; col = mul(al, SUNC * (cs * vis) + am); V h2 = hz; float f = 1 - expf(-t / PR.hk); float fs = powf(max(0.f, dot(d, SUN)), 6) * .5f; h2 = hz + SUNC * (.035f * fs); col = lerp(col, h2, f); }
            else col = skyc(d);
            sum = sum + V{min(col.x, 6.f), min(col.y, 6.f), min(col.z, 6.f)}; }
        float *q = out + 3 * ((size_t)j * W + i); q[0] = sum.x / spp; q[1] = sum.y / spp; q[2] = sum.z / spp; } }
extern "C" void obz(float z) { OZ = z; }
