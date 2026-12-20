/* ============================================================
   Tile Merge — browser engine
   Rules mirror the watch build: one engine for 4x4, 5x5 and 6x6,
   a 4 spawns 10% of the time, 2048 is the target, and a game
   ends when the board is full with no legal move.
   ============================================================ */
(function (global) {
  'use strict';

  var TARGET = 2048;
  var FOUR_SPAWN = 0.1;
  var UNDO_LIMIT = 5;
  var DIRS = { left: 0, right: 1, up: 2, down: 3 };

  function uid(g) { g._seq = (g._seq || 0) + 1; return 't' + g._seq; }

  function TileMergeGame(opts) {
    this.root = opts.root;
    this.size = opts.size || 4;
    this.gap = opts.gap || 9;
    this.tileFs = opts.tileFs || 'clamp(26px,7vw,40px)';
    this.radius = opts.radius || 13;
    this.storageKey = opts.storageKey || null;
    this.onChange = opts.onChange || function () {};
    this.onOver = opts.onOver || function () {};
    this.onWin = opts.onWin || function () {};

    this.tiles = {};        // id -> {id, v, r, c, el}
    this.grid = [];
    this.score = 0;
    this.history = [];
    this.over = false;
    this.reached = false;
    this._seq = 0;

    this._build();
    this.newGame();
  }

  /* ---------- board chrome ---------- */
  TileMergeGame.prototype._build = function () {
    this.root.style.setProperty('--cols', this.size);
    this.root.style.setProperty('--gap', this.gap + 'px');
    this.root.style.setProperty('--tile-fs', this.tileFs);
    this.root.style.setProperty('--radius', this.radius + 'px');

    this.bgEl = this.root.querySelector('.board-bg');
    if (!this.bgEl) {
      this.bgEl = document.createElement('div');
      this.bgEl.className = 'board-bg';
      this.root.appendChild(this.bgEl);
    }
    this.tilesEl = this.root.querySelector('.board-tiles');
    if (!this.tilesEl) {
      this.tilesEl = document.createElement('div');
      this.tilesEl.className = 'board-tiles';
      this.root.appendChild(this.tilesEl);
    }

    this.bgEl.innerHTML = '';
    for (var i = 0; i < this.size * this.size; i++) {
      var c = document.createElement('div');
      c.className = 'cell';
      this.bgEl.appendChild(c);
    }
  };

  TileMergeGame.prototype.setSize = function (size) {
    if (size === this.size) return;
    this.size = size;
    this._build();
    this.newGame();
  };

  /* ---------- lifecycle ---------- */
  TileMergeGame.prototype.newGame = function () {
    this.tiles = {};
    this.grid = this._emptyGrid();
    this.score = 0;
    this.history = [];
    this.over = false;
    this.reached = false;
    this.tilesEl.innerHTML = '';
    this._spawn();
    this._spawn();
    this._changed();
  };

  TileMergeGame.prototype._emptyGrid = function () {
    var n = this.size, g = [];
    for (var r = 0; r < n; r++) { g.push([]); for (var c = 0; c < n; c++) g[r].push(null); }
    return g;
  };

  TileMergeGame.prototype._spawn = function () {
    var free = [];
    for (var r = 0; r < this.size; r++)
      for (var c = 0; c < this.size; c++)
        if (!this.grid[r][c]) free.push([r, c]);
    if (!free.length) return null;
    var p = free[Math.floor(Math.random() * free.length)];
    var v = Math.random() < FOUR_SPAWN ? 4 : 2;
    var id = uid(this);
    var tile = { id: id, v: v, r: p[0], c: p[1] };
    this.grid[p[0]][p[1]] = tile;
    this.tiles[id] = tile;
    tile.el = this._makeTile(tile, true);
    this.tilesEl.appendChild(tile.el);
    return tile;
  };

  /* ---------- rendering ---------- */
  TileMergeGame.prototype._makeTile = function (tile, isNew) {
    var el = document.createElement('div');
    el.className = 'tile' + this._sizeClass(tile.v) + (isNew ? ' new' : '');
    el.textContent = tile.v;
    el.style.setProperty('--c', tile.c);
    el.style.setProperty('--r', tile.r);
    return el;
  };

  TileMergeGame.prototype._sizeClass = function (v) {
    var cls = '';
    if (v >= 1024) cls = ' tiny';
    else if (v >= 128) cls = ' small';
    var known = { 2: 1, 4: 1, 8: 1, 16: 1, 32: 1, 64: 1, 128: 1, 256: 1, 512: 1, 1024: 1, 2048: 1 };
    return cls + (known[v] ? ' t' + v : ' tbig');
  };

  TileMergeGame.prototype._changed = function () {
    this._recordBest();
    this.onChange(this.score, this.best());
  };

  /* ---------- rules ---------- */
  // Pure: computes the result of a move without touching state.
  TileMergeGame.prototype.computeMove = function (dir) {
    var n = this.size, newGrid = this._emptyGrid();
    var merges = [], gained = 0, moved = false;
    var i, r, c, line, k;

    for (i = 0; i < n; i++) {
      line = [];
      if (dir === 'left') { for (c = 0; c < n; c++) line.push([i, c]); }
      else if (dir === 'right') { for (c = n - 1; c >= 0; c--) line.push([i, c]); }
      else if (dir === 'up') { for (r = 0; r < n; r++) line.push([r, i]); }
      else { for (r = n - 1; r >= 0; r--) line.push([r, i]); }

      var packed = [];
      var lineMerges = [];
      var idx = 0;
      while (idx < line.length) {
        var t = this.grid[line[idx][0]][line[idx][1]];
        if (!t) { idx++; continue; }
        var nx = null;
        if (idx + 1 < line.length) {
          var np = line[idx + 1];
          nx = this.grid[np[0]][np[1]];
        }
        if (nx && nx.v === t.v) {
          packed.push({ id: t.id, v: t.v * 2 });
          lineMerges.push({ keepId: t.id, killId: nx.id, v: t.v * 2 });
          gained += t.v * 2;
          idx += 2;
        } else {
          packed.push({ id: t.id, v: t.v });
          idx += 1;
        }
      }

      for (k = 0; k < packed.length; k++) {
        var pos = line[k];
        newGrid[pos[0]][pos[1]] = packed[k];
        if (lineMerges[k]) {
          lineMerges[k].r = pos[0];
          lineMerges[k].c = pos[1];
          merges.push(lineMerges[k]);
        }
      }
    }

    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        var o = this.grid[r][c], nn = newGrid[r][c];
        if (!o && !nn) continue;
        if (!o || !nn || o.id !== nn.id || o.v !== nn.v) { moved = true; break; }
      }
      if (moved) break;
    }

    return { grid: newGrid, merges: merges, gained: gained, moved: moved };
  };

  TileMergeGame.prototype.move = function (dir) {
    if (this.over) return false;
    if (!(dir in DIRS)) return false;

    var res = this.computeMove(dir);
    if (!res.moved) {
      // a board with no legal move left is the end of the game
      if (this._isOver()) {
        this.over = true;
        this.onOver(this.score);
      }
      return false;
    }

    this.history.push({
      grid: this.grid.map(function (row) { return row.map(function (t) { return t ? { id: t.id, v: t.v } : null; }); }),
      score: this.score
    });
    if (this.history.length > UNDO_LIMIT) this.history.shift();

    var self = this;

    // merged tile takes the new value; the absorbed tile slides in and fades
    res.merges.forEach(function (m) {
      var keep = self.tiles[m.keepId];
      var kill = self.tiles[m.killId];
      if (keep) {
        keep.v = m.v;
        keep.el.textContent = m.v;
        keep.el.className = 'tile' + self._sizeClass(m.v);
        keep.el.style.setProperty('--c', m.c);
        keep.el.style.setProperty('--r', m.r);
        void keep.el.offsetWidth;
        keep.el.classList.add('pop');
      }
      if (kill) {
        kill.r = m.r; kill.c = m.c;
        kill.el.style.setProperty('--c', m.c);
        kill.el.style.setProperty('--r', m.r);
        kill.el.classList.add('absorbed');
        kill.dead = true;
      }
    });

    // slide everything else
    var n = this.size;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var t = res.grid[r][c];
        if (!t) continue;
        var live = this.tiles[t.id];
        if (!live || live.dead) continue;
        live.r = r; live.c = c;
        live.el.style.setProperty('--c', c);
        live.el.style.setProperty('--r', r);
      }
    }

    this.grid = res.grid;
    this.score += res.gained;
    this._spawn();

    // drop the absorbed tiles once the animation has played
    window.setTimeout(function () {
      res.merges.forEach(function (m) {
        var kill = self.tiles[m.killId];
        if (kill && kill.el) { kill.el.remove(); delete self.tiles[m.killId]; }
      });
    }, 340);

    if (!this.reached && this._has(TARGET)) {
      this.reached = true;
      this.onWin(this.score);
    }

    this._changed();
    if (this._isOver()) {
      this.over = true;
      this.onOver(this.score);
    }
    return true;
  };

  TileMergeGame.prototype._has = function (value) {
    for (var r = 0; r < this.size; r++)
      for (var c = 0; c < this.size; c++)
        if (this.grid[r][c] && this.grid[r][c].v === value) return true;
    return false;
  };

  TileMergeGame.prototype._isOver = function () {
    var n = this.size, r, c;
    // any empty cell means there is still room to play
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        if (!this.grid[r][c]) return false;
      }
    }
    // the board is full: a legal move exists only if two neighbours match
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        if (c + 1 < n && this.grid[r][c].v === this.grid[r][c + 1].v) return false;
        if (r + 1 < n && this.grid[r][c].v === this.grid[r + 1][c].v) return false;
      }
    }
    return true;
  };

  TileMergeGame.prototype.undo = function () {
    var snap = this.history.pop();
    if (!snap) return false;
    var self = this;
    this.tilesEl.innerHTML = '';
    this.tiles = {};
    this.grid = this._emptyGrid();
    for (var r = 0; r < this.size; r++) {
      for (var c = 0; c < this.size; c++) {
        var s = snap.grid[r][c];
        if (!s) continue;
        var tile = { id: s.id, v: s.v, r: r, c: c };
        this.grid[r][c] = tile;
        this.tiles[tile.id] = tile;
        tile.el = this._makeTile(tile, false);
        this.tilesEl.appendChild(tile.el);
      }
    }
    this.score = snap.score;
    this.over = false;
    this._changed();
    return true;
  };

  /* ---------- records ---------- */
  TileMergeGame.prototype.best = function () {
    if (!this.storageKey) return this._best || 0;
    try { return parseInt(localStorage.getItem(this.storageKey) || '0', 10) || 0; }
    catch (e) { return this._best || 0; }
  };

  TileMergeGame.prototype._recordBest = function () {
    if (!this.storageKey) {
      this._best = Math.max(this._best || 0, this.score);
      return;
    }
    if (this.score > this.best()) {
      try { localStorage.setItem(this.storageKey, String(this.score)); } catch (e) {}
    }
  };

  /* ---------- simple opponent for the watch demo ---------- */
  function heuristic(grid) {
    var n = grid.length, flat = [], empty = 0, score = 0, i, r, c;
    for (r = 0; r < n; r++)
      for (c = 0; c < n; c++) {
        var t = grid[r][c];
        if (t) flat.push(t.v); else { flat.push(0); empty++; }
      }
    score += empty * 14;
    for (r = 0; r < n; r++)
      for (c = 0; c < n - 1; c++) {
        var a = flat[r * n + c], b = flat[r * n + c + 1];
        if (a > b) score += Math.min(a - b, 40);
      }
    for (c = 0; c < n; c++)
      for (r = 0; r < n - 1; r++) {
        var x = flat[r * n + c], y = flat[(r + 1) * n + c];
        if (x > y) score += Math.min(x - y, 40);
      }
    var max = 0, mi = 0;
    for (i = 0; i < flat.length; i++) if (flat[i] > max) { max = flat[i]; mi = i; }
    var mr = Math.floor(mi / n), mc = mi % n;
    if ((mr === 0 || mr === n - 1) && (mc === 0 || mc === n - 1)) score += 70; else score -= 12;
    return score;
  }

  TileMergeGame.prototype.bestMove = function () {
    var order = ['left', 'up', 'right', 'down'];
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < order.length; i++) {
      var res = this.computeMove(order[i]);
      if (!res.moved) continue;
      var s = heuristic(res.grid);
      if (s > bestScore) { bestScore = s; best = order[i]; }
    }
    return best;
  };

  global.TileMergeGame = TileMergeGame;
  global.TILE_MERGE_TARGET = TARGET;
})(window);
