/* إبطاء الصوت دون تغيير طبقته (WSOLA) — متدفق، 16 كيلوهرتز */
(function () {
  function Stretch(f) { this.f = f; this.b = new Float32Array(0); this.p = 0; this.t = null; }
  var N = 480, H = 240, R = 120, W = new Float32Array(N); for (var i = 0; i < N; i++) W[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  Stretch.prototype.push = function (x) {
    var b = new Float32Array(this.b.length + x.length); b.set(this.b); b.set(x, this.b.length); var out = [], hop = H / this.f, i, k;
    while (true) {
      var c = Math.round(this.p); if (c + R + N + H > b.length) break; var best = c;
      if (this.t) { var mx = -1e9, T = this.t; for (k = Math.max(0, c - R); k <= c + R; k += 2) { var s = 0, e = 1e-6; for (i = 0; i < H; i += 2) { s += b[k + i] * T[i]; e += b[k + i] * b[k + i]; } s /= Math.sqrt(e); if (s > mx) { mx = s; best = k; } } }
      var y = new Float32Array(H); for (i = 0; i < H; i++) y[i] = b[best + i] * W[i] + (this.o ? this.o[i] : 0);
      this.o = new Float32Array(H); for (i = 0; i < H; i++) this.o[i] = b[best + H + i] * W[H + i]; this.t = b.slice(best + H, best + H + H); out.push(y); this.p += hop;
    }
    var d = Math.max(0, Math.floor(this.p) - R); this.b = b.slice(d); this.p -= d; var r = new Float32Array(out.length * H); for (i = 0; i < out.length; i++) r.set(out[i], i * H); return r;
  };
  window.__STRETCH = Stretch;
})();
