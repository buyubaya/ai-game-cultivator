// See drawMapCanvas.README.md for API contracts, data interfaces, and rendering flow.
(function (globalScope) {
  'use strict';

  var PALETTE = {

    paperLight: '#E1DAC8',
    paperMid: '#D6CEB9',
    paperDark: '#C4B9A0',
    borderInk: 'rgba(84, 76, 61, 0.28)',

    deepWater: [108, 139, 148],
    midWater: [128, 157, 162],
    shallowWater: [158, 182, 180],
    shoreFoam: [218, 212, 194],
    waterInk: '#4A5D60',
    riverMid: '#7D9AA2',
    riverDeep: '#66848D',
    riverRim: 'rgba(92, 86, 69, 0.26)',
    riverHighlight: 'rgba(229, 232, 222, 0.42)',

    lowlandGreen: [148, 162, 118],
    midGreen: [164, 171, 130],
    plateauGold: [211, 193, 145],
    dryOchre: [196, 173, 122],
    highlandStone: [173, 163, 140],
    ridgePale: [193, 187, 173],

    mountainLight: '#CFC7B2',
    mountainGreenLight: '#B1BA8C',
    mountainSnow: '#EEEAE0',
    mountainDark: '#645F50',
    mountainGreenDark: '#596348',
    mountainInk: '#3A362E',
    hillLight: '#AAB386',
    hillDark: '#687352',

    pineDark: '#414E35',
    pineMid: '#556446',
    leafDark: '#4F5D3D',
    leafMid: '#687851',
    leafLight: '#7D8C63',
    trunk: '#4E4132',

    roadShadow: 'rgba(72, 65, 50, 0.24)',
    roadBase: 'rgba(232, 222, 194, 0.62)',
    roadDash: '#F0E6CC',
    bridgeDeck: '#987E5C',
    bridgeDark: '#5B4834',
    bridgeInk: '#372E23',

    roofDark: '#3E3A34',
    roofMid: '#565047',
    roofTrim: '#8A7050',
    wallLight: '#C9BEA5',
    wallMid: '#A69A80',
    wallDark: '#6E6451',
    archInk: '#2B2721',
    accentWarm: '#9E5E48',
  };

  function createRNG(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function mixColor(c1, c2, t) {
    var k = clamp(t, 0, 1);
    return [
      c1[0] + (c2[0] - c1[0]) * k,
      c1[1] + (c2[1] - c1[1]) * k,
      c1[2] + (c2[2] - c1[2]) * k,
    ];
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function createNoise2D(rng) {
    var SIZE = 256;
    var perm = new Uint8Array(SIZE * 2);
    var values = new Float32Array(SIZE);
    for (var i = 0; i < SIZE; i++) {
      values[i] = rng();
      perm[i] = i;
    }
    for (var j = SIZE - 1; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = perm[j];
      perm[j] = perm[k];
      perm[k] = tmp;
    }
    for (var m = 0; m < SIZE; m++) {
      perm[m + SIZE] = perm[m];
    }

    function valueAt(x, y) {
      var xi = Math.floor(x) & 255;
      var yi = Math.floor(y) & 255;
      var xf = x - Math.floor(x);
      var yf = y - Math.floor(y);
      var u = smoothstep(xf);
      var v = smoothstep(yf);

      var aa = values[perm[perm[xi] + yi]];
      var ab = values[perm[perm[xi] + yi + 1]];
      var ba = values[perm[perm[xi + 1] + yi]];
      var bb = values[perm[perm[xi + 1] + yi + 1]];

      return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
    }

    function fbm(x, y, octaves, lacunarity, gain) {
      var sum = 0;
      var amp = 0.5;
      var freq = 1;
      var norm = 0;
      var oct = octaves || 4;
      var lac = lacunarity || 2.0;
      var g = gain || 0.5;
      for (var o = 0; o < oct; o++) {
        sum += valueAt(x * freq, y * freq) * amp;
        norm += amp;
        freq *= lac;
        amp *= g;
      }
      return sum / norm;
    }

    return { valueAt: valueAt, fbm: fbm };
  }

  function createCanvas(width, height) {
    var c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }

  function buildTerrainGrids(width, height, rng, noise, initialSettlements, hasSeaOpt) {
    var scale = 4;
    var gw = Math.ceil(width / scale) + 1;
    var gh = Math.ceil(height / scale) + 1;
    var elevation = new Float32Array(gw * gh);
    var moisture = new Float32Array(gw * gh);
    var coldness = new Float32Array(gw * gh);

    var seaThreshold = 0.30 + rng() * 0.04;
    var shiftX = rng() * 100;
    var shiftY = rng() * 100;

    var archetype;
    if (hasSeaOpt === true) {
      var coastalOnly = ['coast', 'coast', 'corner', 'island', 'inland_bay'];
      archetype = coastalOnly[Math.floor(rng() * coastalOnly.length)];
    } else {
      archetype = 'landlocked';
    }
    var seaAngle = rng() * Math.PI * 2;
    var seaDirX = Math.cos(seaAngle);
    var seaDirY = Math.sin(seaAngle);
    var seaLinePos = 0.24 + rng() * 0.22;

    var centerBiasX = 0.34 + rng() * 0.32;
    var centerBiasY = 0.34 + rng() * 0.32;
    var bayRx = 0.20 + rng() * 0.14;
    var bayRy = 0.18 + rng() * 0.14;

    var moistAngle = rng() * Math.PI * 2;
    var moistDirX = Math.cos(moistAngle);
    var moistDirY = Math.sin(moistAngle);
    var coldAngle = rng() * Math.PI * 2;
    var coldDirX = Math.cos(coldAngle);
    var coldDirY = Math.sin(coldAngle);

    var mountainSpines = [];
    var spineCount = 2 + (rng() > 0.45 ? 1 : 0);
    for (var sp = 0; sp < spineCount; sp++) {

      var ax = clamp(0.12 + rng() * 0.76 - seaDirX * 0.12, 0.08, 0.92);
      var ay = clamp(0.12 + rng() * 0.76 - seaDirY * 0.12, 0.08, 0.92);
      var spanAngle = rng() * Math.PI * 2;
      var halfSpan = 0.18 + rng() * 0.22;
      var curveAmp = (rng() - 0.5) * 0.26;

      var x1 = clamp(ax - Math.cos(spanAngle) * halfSpan, 0.05, 0.95);
      var y1 = clamp(ay - Math.sin(spanAngle) * halfSpan, 0.06, 0.94);
      var x2 = clamp(ax + Math.cos(spanAngle) * halfSpan, 0.05, 0.95);
      var y2 = clamp(ay + Math.sin(spanAngle) * halfSpan, 0.06, 0.94);
      var cx = clamp(ax - Math.sin(spanAngle) * curveAmp, 0.06, 0.94);
      var cy = clamp(ay + Math.cos(spanAngle) * curveAmp, 0.08, 0.92);

      var samples = [];
      var sCount = 14;
      for (var ss = 0; ss <= sCount; ss++) {
        var t = ss / sCount;
        var mt = 1 - t;
        samples.push({
          x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
          y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
        });
      }

      mountainSpines.push({
        samples: samples,
        width: 0.08 + rng() * 0.05,
        strength: 0.24 + rng() * 0.12,
      });
    }

    function computeSeaDrop(nx, ny, wx, wy) {
      if (archetype === 'landlocked') return 0;
      var dx = nx - 0.5;
      var dy = ny - 0.5;
      if (archetype === 'coast') {
        var proj = dx * seaDirX + dy * seaDirY + (wx * seaDirY - wy * seaDirX) * 0.16;
        return Math.max(0, (proj - (0.5 - seaLinePos - 0.18)) / 0.34) * 0.62;
      }
      if (archetype === 'corner') {
        var p1 = dx * seaDirX + dy * seaDirY + wx * 0.14;
        var p2 = dx * (-seaDirY) + dy * seaDirX + wy * 0.14;
        var d1 = Math.max(0, (p1 - 0.14) / 0.30) * 0.55;
        var d2 = Math.max(0, (p2 - 0.16) / 0.30) * 0.50;
        return Math.max(d1, d2);
      }
      if (archetype === 'island') {
        var rDist = Math.hypot((nx - centerBiasX) * 1.05 + wx * 0.22, (ny - centerBiasY) * 1.15 + wy * 0.22);
        return Math.max(0, (rDist - 0.30) / 0.24) * 0.68;
      }

      var bayDist = Math.hypot((nx - centerBiasX) / bayRx + wx * 0.35, (ny - centerBiasY) / bayRy + wy * 0.35);
      var innerBay = Math.max(0, 1 - bayDist) * 0.66;
      var edgeProj = dx * seaDirX + dy * seaDirY;
      var outerSea = Math.max(0, (edgeProj - 0.24) / 0.26) * 0.44;
      return Math.max(innerBay, outerSea);
    }

    for (var gy = 0; gy < gh; gy++) {
      var ny = gy / (gh - 1);
      for (var gx = 0; gx < gw; gx++) {
        var nx = gx / (gw - 1);

        var wx = noise.fbm(nx * 2.8 + shiftX, ny * 2.8 + shiftY, 3) - 0.5;
        var wy = noise.fbm(nx * 2.8 + shiftX + 11.4, ny * 2.8 + shiftY + 7.2, 3) - 0.5;
        var nBase = noise.fbm(nx * 4.0 + wx * 0.85 + shiftX, ny * 4.0 + wy * 0.85 + shiftY, 5);
        var nRidge = 1 - Math.abs(noise.fbm(nx * 5.0 + shiftX + 23, ny * 5.0 + shiftY + 19, 3) * 2 - 1);

        var h = 0.47 + (nBase - 0.5) * 0.44 + (nRidge - 0.5) * 0.14;

        var ridgeLift = 0;
        for (var si = 0; si < mountainSpines.length; si++) {
          var spine = mountainSpines[si];
          var bestD = 999;
          for (var spIdx = 0; spIdx < spine.samples.length; spIdx++) {
            var spPt = spine.samples[spIdx];
            var sd = dist(nx, ny, spPt.x, spPt.y);
            if (sd < bestD) bestD = sd;
          }
          if (bestD < spine.width * 1.4) {
            var fall = smoothstep(Math.max(0, 1 - bestD / (spine.width * 1.4)));
            ridgeLift = Math.max(ridgeLift, fall * spine.strength);
          }
        }
        h += ridgeLift;

        if (archetype === 'landlocked') {
          h = Math.max(h, seaThreshold + 0.055);
        } else {
          h -= computeSeaDrop(nx, ny, wx, wy);
        }

        var idx = gy * gw + gx;
        elevation[idx] = clamp(h, 0, 1);

        var mNoise = noise.fbm(nx * 3.4 + shiftX + 51, ny * 3.4 + shiftY + 37, 4);
        var mProj = (nx - 0.5) * moistDirX + (ny - 0.5) * moistDirY;
        moisture[idx] = clamp(mNoise * 0.72 + mProj * 0.48 + 0.16, 0, 1);

        var cNoise = noise.fbm(nx * 3.0 + shiftX + 83, ny * 3.0 + shiftY + 61, 3);
        var cProj = (nx - 0.5) * coldDirX + (ny - 0.5) * coldDirY;
        coldness[idx] = clamp(cNoise * 0.42 + cProj * 0.65 + 0.42, 0, 1);
      }
    }

    var islands = [];
    if (archetype !== 'landlocked') {
      var islandCount = 2 + Math.floor(rng() * 3);
      for (var ic = 0; ic < 160 && islands.length < islandCount; ic++) {
        var ix = 0.08 + rng() * 0.84;
        var iy = 0.09 + rng() * 0.82;
        var igx = Math.floor(ix * (gw - 1));
        var igy = Math.floor(iy * (gh - 1));
        if (elevation[igy * gw + igx] > seaThreshold - 0.06) continue;
        islands.push({
          x: ix,
          y: iy,
          r: 0.032 + rng() * 0.044,
          amp: 0.28 + rng() * 0.14,
        });
      }
    }

    if (islands.length > 0 || (initialSettlements && initialSettlements.length)) {
      for (var gy2 = 0; gy2 < gh; gy2++) {
        var ny2 = gy2 / (gh - 1);
        for (var gx2 = 0; gx2 < gw; gx2++) {
          var nx2 = gx2 / (gw - 1);
          var idx2 = gy2 * gw + gx2;
          var h2 = elevation[idx2];

          for (var ii = 0; ii < islands.length; ii++) {
            var isl = islands[ii];
            var dIsl = dist(nx2, ny2, isl.x, isl.y);
            if (dIsl < isl.r * 1.45) {
              var fIsl = Math.max(0, 1 - dIsl / (isl.r * 1.45));
              h2 += fIsl * fIsl * isl.amp;
            }
          }

          if (initialSettlements && initialSettlements.length) {
            var px = nx2 * width;
            var py = ny2 * height;
            for (var stIdx = 0; stIdx < initialSettlements.length; stIdx++) {
              var st = initialSettlements[stIdx];
              var ds = dist(px, py, st.x, st.y);
              var safeR = st.radius * 2.2;
              if (ds < safeR) {
                var factor = smoothstep(1 - ds / safeR);
                var targetLand = clamp(seaThreshold + 0.16, 0.42, 0.52);
                h2 = lerp(h2, targetLand, factor * 0.85);
              }
            }
          }

          elevation[idx2] = clamp(h2, 0, 1);
        }
      }
    }

    function sampleGrid(grid, x, y) {
      var fx = clamp(x / scale, 0, gw - 1.001);
      var fy = clamp(y / scale, 0, gh - 1.001);
      var x0 = Math.floor(fx);
      var y0 = Math.floor(fy);
      var tx = fx - x0;
      var ty = fy - y0;
      var i00 = y0 * gw + x0;
      var v00 = grid[i00];
      var v10 = grid[i00 + 1];
      var v01 = grid[i00 + gw];
      var v11 = grid[i00 + gw + 1];
      return lerp(lerp(v00, v10, tx), lerp(v01, v11, tx), ty);
    }

    return {
      scale: scale,
      gw: gw,
      gh: gh,
      elevation: elevation,
      moisture: moisture,
      coldness: coldness,
      mountainSpines: mountainSpines,
      seaArchetype: archetype,
      seaThreshold: seaThreshold,
      sampleElevation: function (x, y) {
        return sampleGrid(elevation, x, y);
      },
      sampleMoisture: function (x, y) {
        return sampleGrid(moisture, x, y);
      },
      sampleColdness: function (x, y) {
        return sampleGrid(coldness, x, y);
      },
      isWater: function (x, y) {
        return sampleGrid(elevation, x, y) < seaThreshold;
      },
    };
  }

  function generateLakes(width, height, terrain, rng, noise, avoidPoints) {
    var lakes = [];
    var isLandlocked = terrain.seaArchetype === 'landlocked';
    var targetLakes = isLandlocked ? 2 + (rng() > 0.4 ? 1 : 0) : 1 + (rng() > 0.45 ? 1 : 0);
    var attempts = 0;

    while (lakes.length < targetLakes && attempts < 160) {
      attempts++;
      var lx = width * (isLandlocked ? 0.16 + rng() * 0.68 : 0.24 + rng() * 0.46);
      var ly = height * (isLandlocked ? 0.18 + rng() * 0.64 : 0.26 + rng() * 0.46);
      var elev = terrain.sampleElevation(lx, ly);
      if (elev < terrain.seaThreshold + 0.07 || elev > 0.62) continue;

      var tooClose = false;
      for (var i = 0; i < lakes.length; i++) {
        if (dist(lx, ly, lakes[i].x, lakes[i].y) < width * 0.22) tooClose = true;
      }
      if (avoidPoints) {
        for (var j = 0; j < avoidPoints.length; j++) {
          if (dist(lx, ly, avoidPoints[j].x, avoidPoints[j].y) < avoidPoints[j].radius * 2.4) {
            tooClose = true;
          }
        }
      }
      if (tooClose) continue;

      var rx = 28 + rng() * 34;
      var ry = 18 + rng() * 24;
      var pts = [];
      var steps = 28;
      var seedA = rng() * 20;
      for (var s = 0; s < steps; s++) {
        var ang = (s / steps) * Math.PI * 2;
        var warp = 0.72 + noise.fbm(Math.cos(ang) * 1.4 + seedA, Math.sin(ang) * 1.4 + seedA, 3) * 0.65;
        pts.push({
          x: lx + Math.cos(ang) * rx * warp,
          y: ly + Math.sin(ang) * ry * warp,
        });
      }
      lakes.push({ x: lx, y: ly, rx: rx, ry: ry, points: pts });
    }
    return lakes;
  }

  function isPointInLake(x, y, lakes, pad) {
    var margin = pad || 0;
    for (var i = 0; i < lakes.length; i++) {
      var l = lakes[i];
      var dx = (x - l.x) / (l.rx + margin);
      var dy = (y - l.y) / (l.ry + margin);
      if (dx * dx + dy * dy < 0.92) return true;
    }
    return false;
  }

  function generateRivers(width, height, terrain, lakes, rng, noise, avoidPoints) {
    var rivers = [];
    var mainCount = 2 + Math.floor(rng() * 3);
    var sources = [];

    for (var attempt = 0; attempt < 260 && sources.length < mainCount; attempt++) {
      var sx = width * (0.10 + rng() * 0.80);
      var sy = height * (0.10 + rng() * 0.80);
      var el = terrain.sampleElevation(sx, sy);
      if (el < 0.54 || el > 0.86) continue;

      var spaced = true;
      for (var k = 0; k < sources.length; k++) {
        if (dist(sx, sy, sources[k].x, sources[k].y) < width * 0.16) {
          spaced = false;
          break;
        }
      }
      if (spaced) sources.push({ x: sx, y: sy });
    }

    function findNearestWaterDir(sx, sy) {
      var bestD = Infinity;
      var targetX = width * 0.5;
      var targetY = height * 0.5;
      var found = false;

      if (terrain.seaArchetype !== 'landlocked') {
        for (var gy = 2; gy < terrain.gh - 2; gy += 6) {
          for (var gx = 2; gx < terrain.gw - 2; gx += 6) {
            if (terrain.elevation[gy * terrain.gw + gx] < terrain.seaThreshold) {
              var wx = gx * terrain.scale;
              var wy = gy * terrain.scale;
              var d = dist(sx, sy, wx, wy);
              if (d < bestD) {
                bestD = d;
                targetX = wx;
                targetY = wy;
                found = true;
              }
            }
          }
        }
      }

      if (!found && lakes && lakes.length > 0) {
        for (var li = 0; li < lakes.length; li++) {
          var dl = dist(sx, sy, lakes[li].x, lakes[li].y);
          if (dl < bestD) {
            bestD = dl;
            targetX = lakes[li].x;
            targetY = lakes[li].y;
            found = true;
          }
        }
      }

      if (!found) {
        var rAng = rng() * Math.PI * 2;
        return { x: Math.cos(rAng), y: Math.sin(rAng) };
      }

      var dx = targetX - sx;
      var dy = targetY - sy;
      var len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    }

    function traceStream(startX, startY, startWidth, maxSteps, isTributary, parentRiver) {
      var pts = [];
      var x = startX;
      var y = startY;
      var stepLen = 11;

      var seaDir = findNearestWaterDir(startX, startY);
      var dirX = seaDir.x + (rng() - 0.5) * 0.45;
      var dirY = seaDir.y + (rng() - 0.5) * 0.45;
      var len = Math.hypot(dirX, dirY) || 1;
      dirX /= len;
      dirY /= len;
      var nSeed = rng() * 50;

      for (var s = 0; s < maxSteps; s++) {
        var progress = s / maxSteps;
        var w = isTributary
          ? startWidth + progress * 2.4
          : startWidth + Math.pow(progress, 1.15) * 7.8;

        pts.push({ x: x, y: y, w: w });

        if (s > 8 && terrain.isWater(x, y)) {
          pts.push({ x: x + dirX * 14, y: y + dirY * 14, w: w * 1.15 });
          break;
        }

        if (s > 10 && isPointInLake(x, y, lakes, -4)) {
          break;
        }

        if (isTributary && parentRiver && s > 6) {
          var hitParent = false;
          for (var p = 0; p < parentRiver.points.length; p += 2) {
            var pp = parentRiver.points[p];
            if (dist(x, y, pp.x, pp.y) < 12) {
              pts.push({ x: pp.x, y: pp.y, w: Math.min(w, pp.w * 0.72) });
              hitParent = true;
              break;
            }
          }
          if (hitParent) break;
        }

        if (x < 24 || x > width - 24 || y < 24 || y > height - 24) break;

        var eps = 16;
        var gx = terrain.sampleElevation(x - eps, y) - terrain.sampleElevation(x + eps, y);
        var gy = terrain.sampleElevation(x, y - eps) - terrain.sampleElevation(x, y + eps);

        var pullX = 0;
        var pullY = 0;
        if (isTributary && parentRiver && parentRiver.points.length > 20) {
          var targetPt = parentRiver.points[Math.floor(parentRiver.points.length * 0.55)];
          var pd = dist(x, y, targetPt.x, targetPt.y) || 1;
          pullX = (targetPt.x - x) / pd;
          pullY = (targetPt.y - y) / pd;
        }

        var meander = (noise.fbm(s * 0.14 + nSeed, nSeed * 0.3, 2) - 0.5) * 1.45;
        var perpX = -dirY;
        var perpY = dirX;

        var avoidX = 0;
        var avoidY = 0;
        if (avoidPoints) {
          for (var a = 0; a < avoidPoints.length; a++) {
            var ap = avoidPoints[a];
            var da = dist(x, y, ap.x, ap.y);
            var ar = ap.radius * 1.85;
            if (da < ar && da > 0.1) {
              var force = (1 - da / ar) * 0.85;
              avoidX += ((x - ap.x) / da) * force;
              avoidY += ((y - ap.y) / da) * force;
            }
          }
        }

        dirX = dirX * 0.68 + gx * 2.1 + perpX * meander * 0.55 + pullX * 0.38 + avoidX;
        dirY = dirY * 0.68 + gy * 2.1 + perpY * meander * 0.55 + pullY * 0.38 + avoidY;
        var dLen = Math.hypot(dirX, dirY) || 1;
        dirX /= dLen;
        dirY /= dLen;

        x += dirX * stepLen;
        y += dirY * stepLen;
      }

      return pts.length > 14 ? { points: pts, isTributary: !!isTributary } : null;
    }

    for (var i = 0; i < sources.length; i++) {
      var r = traceStream(sources[i].x, sources[i].y, 1.6, 120, false, null);
      if (r) {
        rivers.push(r);

        if (r.points.length > 36 && rng() > 0.3) {
          var mid = r.points[Math.floor(r.points.length * (0.4 + rng() * 0.25))];
          var angle = Math.atan2(mid.y - r.points[0].y, mid.x - r.points[0].x);
          var side = rng() > 0.5 ? 1 : -1;
          var tx = mid.x + Math.cos(angle + side * 1.35) * (95 + rng() * 75);
          var ty = mid.y + Math.sin(angle + side * 1.35) * (95 + rng() * 75);
          if (tx > 70 && tx < width - 70 && ty > 70 && ty < height - 70 && !terrain.isWater(tx, ty)) {
            var trib = traceStream(tx, ty, 1.1, 45, true, r);
            if (trib) rivers.push(trib);
          }
        }
      }
    }

    return rivers;
  }

  function minDistanceToRivers(x, y, rivers) {
    var best = Infinity;
    for (var i = 0; i < rivers.length; i++) {
      var pts = rivers[i].points;
      for (var j = 0; j < pts.length; j += 2) {
        var d = dist(x, y, pts[j].x, pts[j].y) - pts[j].w * 0.5;
        if (d < best) best = d;
      }
    }
    return best;
  }

  function defaultRadiusForType(type) {
    if (type === 'capital') return 36;
    if (type === 'sect') return 31;
    return 23;
  }

  function normalizeSettlements(rawList, width, height, normalizedCoords, rng) {
    var validTypes = ['capital', 'sect', 'town'];
    return rawList
      .filter(function (s) {
        return s && typeof s.x === 'number' && typeof s.y === 'number';
      })
      .map(function (s, idx) {
        var x = normalizedCoords ? s.x * width : s.x;
        var y = normalizedCoords ? s.y * height : s.y;
        var type = validTypes.indexOf(s.type) !== -1
          ? s.type
          : idx === 0
          ? 'capital'
          : idx % 3 === 1
          ? 'sect'
          : 'town';
        return {
          x: clamp(x, 36, width - 36),
          y: clamp(y, 36, height - 36),
          type: type,
          radius: typeof s.radius === 'number' ? s.radius : defaultRadiusForType(type),
        };
      });
  }

  function autoGenerateSettlements(width, height, terrain, rivers, lakes, mountains, rng, requestedCount, paperRect) {
    var count = requestedCount || 8 + Math.floor(rng() * 3);
    var results = [];
    var pr = paperRect || { x: 0, y: 0, width: width, height: height };
    var minGap = Math.min(pr.width, pr.height) * 0.165;
    var insetX = Math.max(36, pr.width * 0.10);
    var insetY = Math.max(36, pr.height * 0.12);
    var minX = pr.x + insetX;
    var maxX = pr.x + pr.width - insetX;
    var minY = pr.y + insetY;
    var maxY = pr.y + pr.height - insetY;

    for (var pass = 0; pass < 3 && results.length < count; pass++) {
      var gap = minGap * (1 - pass * 0.18);
      for (var tries = 0; tries < 240 && results.length < count; tries++) {
        var x = minX + rng() * Math.max(20, maxX - minX);
        var y = minY + rng() * Math.max(20, maxY - minY);
        var el = terrain.sampleElevation(x, y);

        if (el < terrain.seaThreshold + 0.055 || el > 0.68) continue;
        if (isPointInLake(x, y, lakes, 22)) continue;
        if (minDistanceToRivers(x, y, rivers) < 18) continue;

        var onMountain = false;
        if (mountains) {
          for (var m = 0; m < mountains.length; m++) {
            var mt = mountains[m];
            if (mt.kind === 'mountain' && Math.abs(x - mt.x) < mt.w * 0.45 && y < mt.y + 12 && y > mt.y - mt.h * 0.92) {
              onMountain = true;
              break;
            }
          }
        }
        if (onMountain) continue;

        var ok = true;
        for (var i = 0; i < results.length; i++) {
          if (dist(x, y, results[i].x, results[i].y) < gap) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        var idx = results.length;
        var type = idx === 0 ? 'capital' : idx < 4 ? 'sect' : rng() > 0.68 ? 'sect' : 'town';
        results.push({
          x: x,
          y: y,
          type: type,
          radius: defaultRadiusForType(type),
        });
      }
    }

    return results;
  }

  function generateMountainsAndHills(width, height, terrain, rivers, lakes, rng, avoidPoints) {
    var items = [];

    function canPlace(x, y, minClear) {
      if (x < 30 || x > width - 30 || y < 38 || y > height - 22) return false;
      if (terrain.isWater(x, y)) return false;
      if (isPointInLake(x, y, lakes, 18)) return false;
      if (minDistanceToRivers(x, y, rivers) < minClear) return false;
      if (avoidPoints) {
        for (var i = 0; i < avoidPoints.length; i++) {
          if (dist(x, y, avoidPoints[i].x, avoidPoints[i].y) < avoidPoints[i].radius * 1.45) {
            return false;
          }
        }
      }
      return true;
    }

    var spines = terrain.mountainSpines || [];
    for (var sIdx = 0; sIdx < spines.length; sIdx++) {
      var spine = spines[sIdx];
      for (var pIdx = 0; pIdx < spine.samples.length; pIdx++) {
        var pt = spine.samples[pIdx];
        var peaksHere = 1 + (rng() > 0.35 ? 1 : 0);
        for (var pk = 0; pk < peaksHere; pk++) {
          var mx = pt.x * width + (rng() - 0.5) * 68;
          var my = pt.y * height + (rng() - 0.5) * 58;
          var mel = terrain.sampleElevation(mx, my);
          var mmo = terrain.sampleMoisture(mx, my);
          var mco = terrain.sampleColdness(mx, my);
          if (mel < terrain.seaThreshold + 0.08) continue;
          if (!canPlace(mx, my, 18)) continue;

          var tooTight = false;
          for (var c = 0; c < items.length; c++) {
            if (dist(mx, my, items[c].x, items[c].y) < 30) {
              tooTight = true;
              break;
            }
          }
          if (tooTight) continue;

          var isSnow = mel > 0.72 || (mel > 0.62 && mco > 0.58);
          items.push({
            kind: 'mountain',
            x: mx,
            y: my,
            w: 56 + rng() * 62,
            h: 44 + rng() * 52,
            snow: isSnow,
            green: !isSnow && mmo > 0.52,
            seed: rng() * 1000,
          });
        }
      }
    }

    for (var attempt = 0; attempt < 280; attempt++) {
      var x = 60 + rng() * (width - 120);
      var y = 70 + rng() * (height - 120);
      var el = terrain.sampleElevation(x, y);
      var mo = terrain.sampleMoisture(x, y);
      var co = terrain.sampleColdness(x, y);

      if (el < 0.48) continue;
      var isBig = el > 0.61;
      if (!canPlace(x, y, isBig ? 22 : 16)) continue;

      var crowded = false;
      for (var k = 0; k < items.length; k++) {
        var d = dist(x, y, items[k].x, items[k].y);
        if (d < (isBig ? 42 : 34)) {
          crowded = true;
          break;
        }
      }
      if (crowded) continue;

      if (isBig) {
        var peakSnow = el > 0.73 || (el > 0.63 && co > 0.60);
        items.push({
          kind: 'mountain',
          x: x,
          y: y,
          w: 48 + rng() * 48,
          h: 36 + rng() * 42,
          snow: peakSnow,
          green: !peakSnow && mo > 0.50,
          seed: rng() * 1000,
        });
      } else if (rng() > 0.30) {
        items.push({
          kind: 'hill',
          x: x,
          y: y,
          w: 42 + rng() * 38,
          h: 18 + rng() * 17,
          green: mo > 0.44,
          seed: rng() * 1000,
        });
      }
    }

    items.sort(function (a, b) {
      return a.y - b.y;
    });
    return items;
  }

  function generateTrees(width, height, terrain, rivers, lakes, mountains, rng, avoidPoints) {
    var trees = [];
    var groveCount = 18 + Math.floor(rng() * 10);

    for (var g = 0; g < groveCount; g++) {
      var gx = 60 + rng() * (width - 120);
      var gy = 90 + rng() * (height - 150);
      var el = terrain.sampleElevation(gx, gy);
      var mo = terrain.sampleMoisture(gx, gy);
      var co = terrain.sampleColdness(gx, gy);

      if (el < terrain.seaThreshold + 0.04 || el > 0.67 || mo < 0.34) continue;
      if (isPointInLake(gx, gy, lakes, 16)) continue;

      var isPineGrove = co > 0.58 || el > 0.56;
      var inGrove = 7 + Math.floor(rng() * 11);
      var spread = 34 + rng() * 38;

      for (var t = 0; t < inGrove; t++) {
        var ang = rng() * Math.PI * 2;
        var rad = Math.sqrt(rng()) * spread;
        var tx = gx + Math.cos(ang) * rad;
        var ty = gy + Math.sin(ang) * rad * 0.72;

        if (tx < 26 || tx > width - 26 || ty < 30 || ty > height - 22) continue;
        if (terrain.sampleElevation(tx, ty) < terrain.seaThreshold + 0.03) continue;
        if (isPointInLake(tx, ty, lakes, 10)) continue;
        if (minDistanceToRivers(tx, ty, rivers) < 10) continue;

        var onPeak = false;
        for (var m = 0; m < mountains.length; m++) {
          var mt = mountains[m];
          if (mt.kind === 'mountain' && Math.abs(tx - mt.x) < mt.w * 0.36 && ty < mt.y + 4 && ty > mt.y - mt.h * 0.85) {
            onPeak = true;
            break;
          }
        }
        if (onPeak) continue;

        var nearCity = false;
        if (avoidPoints) {
          for (var a = 0; a < avoidPoints.length; a++) {
            if (dist(tx, ty, avoidPoints[a].x, avoidPoints[a].y) < avoidPoints[a].radius * 1.38) {
              nearCity = true;
              break;
            }
          }
        }
        if (nearCity) continue;

        trees.push({
          x: tx,
          y: ty,
          size: 7 + rng() * 6.5,
          pine: isPineGrove || rng() > 0.76,
          tone: rng(),
        });
      }
    }

    trees.sort(function (a, b) {
      return a.y - b.y;
    });
    return trees;
  }

  function buildConnections(settlements, customConnections) {
    var n = settlements.length;
    if (n < 2) return [];

    if (Array.isArray(customConnections) && customConnections.length > 0) {
      return customConnections.filter(function (pair) {
        return (
          Array.isArray(pair) &&
          pair.length === 2 &&
          pair[0] >= 0 && pair[0] < n &&
          pair[1] >= 0 && pair[1] < n &&
          pair[0] !== pair[1]
        );
      });
    }

    var edges = [];
    var edgeSet = {};
    var inTree = new Array(n).fill(false);
    inTree[0] = true;

    for (var step = 1; step < n; step++) {
      var bestA = -1;
      var bestB = -1;
      var bestDist = Infinity;
      for (var i = 0; i < n; i++) {
        if (!inTree[i]) continue;
        for (var j = 0; j < n; j++) {
          if (inTree[j]) continue;
          var d = dist(settlements[i].x, settlements[i].y, settlements[j].x, settlements[j].y);
          if (d < bestDist) {
            bestDist = d;
            bestA = i;
            bestB = j;
          }
        }
      }
      if (bestA !== -1 && bestB !== -1) {
        inTree[bestB] = true;
        var key = bestA < bestB ? bestA + '-' + bestB : bestB + '-' + bestA;
        edgeSet[key] = true;
        edges.push([bestA, bestB]);
      }
    }

    var candidates = [];
    for (var a = 0; a < n; a++) {
      for (var b = a + 1; b < n; b++) {
        var k = a + '-' + b;
        if (edgeSet[k]) continue;
        candidates.push({ a: a, b: b, d: dist(settlements[a].x, settlements[a].y, settlements[b].x, settlements[b].y) });
      }
    }
    candidates.sort(function (u, v) {
      return u.d - v.d;
    });
    var extra = Math.min(candidates.length, Math.max(1, Math.floor(n / 3)));
    for (var e = 0; e < extra; e++) {
      if (candidates[e].d < 460) {
        edges.push([candidates[e].a, candidates[e].b]);
      }
    }
    return edges;
  }

  function buildRoadCurve(a, b) {
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len;
    var ny = dx / len;

    var wave1 = Math.sin((a.x + b.y) * 0.017) * Math.min(34, len * 0.14);
    var wave2 = Math.cos((b.x - a.y) * 0.013) * Math.min(28, len * 0.12);

    var p1x = a.x + dx * 0.33 + nx * wave1;
    var p1y = a.y + dy * 0.33 + ny * wave1;
    var p2x = a.x + dx * 0.67 + nx * wave2;
    var p2y = a.y + dy * 0.67 + ny * wave2;

    var samples = Math.max(18, Math.ceil(len / 9));
    var pts = [];
    for (var i = 0; i <= samples; i++) {
      var t = i / samples;
      var mt = 1 - t;
      var x = mt * mt * mt * a.x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * b.x;
      var y = mt * mt * mt * a.y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * b.y;
      pts.push({ x: x, y: y });
    }
    return pts;
  }

  function segmentIntersection(ax, ay, bx, by, cx, cy, dx, dy) {
    var rX = bx - ax;
    var rY = by - ay;
    var sX = dx - cx;
    var sY = dy - cy;
    var denom = rX * sY - rY * sX;
    if (Math.abs(denom) < 1e-6) return null;
    var t = ((cx - ax) * sY - (cy - ay) * sX) / denom;
    var u = ((cx - ax) * rY - (cy - ay) * rX) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: ax + t * rX, y: ay + t * rY };
    }
    return null;
  }

  function findBridges(roads, rivers) {
    var bridges = [];
    for (var r = 0; r < roads.length; r++) {
      var road = roads[r];
      for (var i = 0; i < road.length - 1; i++) {
        var a = road[i];
        var b = road[i + 1];
        for (var rv = 0; rv < rivers.length; rv++) {
          var rPts = rivers[rv].points;
          for (var j = 0; j < rPts.length - 1; j++) {
            var c = rPts[j];
            var d = rPts[j + 1];
            var hit = segmentIntersection(a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y);
            if (!hit) continue;

            var duplicate = false;
            for (var k = 0; k < bridges.length; k++) {
              if (dist(hit.x, hit.y, bridges[k].x, bridges[k].y) < 30) {
                duplicate = true;
                break;
              }
            }
            if (!duplicate) {
              var roadAngle = Math.atan2(b.y - a.y, b.x - a.x);
              bridges.push({
                x: hit.x,
                y: hit.y,
                angle: roadAngle,
                length: Math.max(18, (c.w + d.w) * 1.15 + 10),
                width: 8,
              });
            }
          }
        }
      }
    }
    return bridges;
  }

  function drawBaseTerrainAndPaper(ctx, width, height, terrain, rng, noise) {

    var off = createCanvas(terrain.gw, terrain.gh);
    var octx = off.getContext('2d');
    var img = octx.createImageData(terrain.gw, terrain.gh);
    var data = img.data;
    var sea = terrain.seaThreshold;

    for (var gy = 0; gy < terrain.gh; gy++) {
      var ny = gy / (terrain.gh - 1);
      for (var gx = 0; gx < terrain.gw; gx++) {
        var nx = gx / (terrain.gw - 1);
        var idx = gy * terrain.gw + gx;
        var h = terrain.elevation[idx];
        var m = terrain.moisture[idx];
        var col;

        if (h < sea) {

          var depth = clamp((sea - h) / 0.24, 0, 1);
          if (sea - h < 0.015) {
            col = mixColor(PALETTE.shoreFoam, PALETTE.shallowWater, (sea - h) / 0.015);
          } else {
            col = mixColor(PALETTE.shallowWater, PALETTE.deepWater, smoothstep(depth));
          }
        } else {

          var landH = clamp((h - sea) / (1 - sea), 0, 1);
          var greenTone = mixColor(PALETTE.lowlandGreen, PALETTE.midGreen, landH * 0.9);
          var sandTone = mixColor(PALETTE.plateauGold, PALETTE.dryOchre, landH * 0.7);
          col = mixColor(sandTone, greenTone, smoothstep(clamp((m - 0.30) / 0.44, 0, 1)));

          if (landH > 0.42) {
            var stoneMix = smoothstep(clamp((landH - 0.42) / 0.34, 0, 1));
            var stoneCol = mixColor(PALETTE.highlandStone, PALETTE.ridgePale, landH * 0.55);
            col = mixColor(col, stoneCol, stoneMix * 0.82);
          }

          col = mixColor(col, [220, 212, 193], 0.24);
        }

        var paperGrain = (noise.valueAt(gx * 0.35, gy * 0.35) - 0.5) * 14 + (rng() - 0.5) * 8;

        var ex = (nx - 0.5) * 2;
        var ey = (ny - 0.5) * 2;
        var vig = Math.max(0, (ex * ex * 0.58 + ey * ey * 0.65) - 0.32) * 32;

        var p = idx * 4;
        data[p] = clamp(col[0] + paperGrain - vig, 0, 255);
        data[p + 1] = clamp(col[1] + paperGrain - vig * 1.02, 0, 255);
        data[p + 2] = clamp(col[2] + paperGrain - vig * 1.05, 0, 255);
        data[p + 3] = 255;
      }
    }

    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, width, height);

    ctx.save();
    ctx.strokeStyle = PALETTE.waterInk;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    var step = terrain.scale;
    for (var y = 1; y < terrain.gh - 1; y++) {
      for (var x = 1; x < terrain.gw - 1; x++) {
        var i = y * terrain.gw + x;
        var isW = terrain.elevation[i] < sea;
        if (!isW) continue;
        var nR = terrain.elevation[i + 1] >= sea;
        var nD = terrain.elevation[i + terrain.gw] >= sea;
        if (nR || nD) {
          ctx.moveTo(x * step, y * step);
          ctx.lineTo((x + (nD ? 1 : 0)) * step, (y + (nR ? 1 : 0)) * step);
        }
      }
    }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    for (var f = 0; f < 420; f++) {
      var fx = rng() * width;
      var fy = rng() * height;
      var fl = 6 + rng() * 18;
      var fa = (rng() - 0.5) * 0.5;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(92, 82, 62, 0.08)' : 'rgba(248, 242, 224, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
      ctx.stroke();
    }

    for (var b = 0; b < 22; b++) {
      var bx = rng() * width;
      var by = rng() * height;
      var br = 65 + rng() * 140;
      var g = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(130, 118, 92, 0.045)' : 'rgba(240, 234, 214, 0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function traceSmoothClosedPath(ctx, pts) {
    if (pts.length < 3) return;
    ctx.beginPath();
    var last = pts[pts.length - 1];
    ctx.moveTo((last.x + pts[0].x) * 0.5, (last.y + pts[0].y) * 0.5);
    for (var i = 0; i < pts.length; i++) {
      var next = pts[(i + 1) % pts.length];
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + next.x) * 0.5, (pts[i].y + next.y) * 0.5);
    }
    ctx.closePath();
  }

  function drawLakes(ctx, lakes) {
    for (var i = 0; i < lakes.length; i++) {
      var lake = lakes[i];
      ctx.save();

      traceSmoothClosedPath(ctx, lake.points);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(196, 184, 150, 0.55)';
      ctx.stroke();

      var grd = ctx.createRadialGradient(lake.x, lake.y, lake.ry * 0.15, lake.x, lake.y, Math.max(lake.rx, lake.ry) * 1.15);
      grd.addColorStop(0, PALETTE.riverDeep);
      grd.addColorStop(0.75, PALETTE.riverMid);
      grd.addColorStop(1, '#9CB4B3');
      ctx.fillStyle = grd;
      ctx.fill();

      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(74, 93, 96, 0.65)';
      ctx.stroke();

      ctx.strokeStyle = PALETTE.riverHighlight;
      ctx.lineWidth = 1;
      for (var w = -1; w <= 1; w++) {
        var wy = lake.y + w * (lake.ry * 0.28);
        var half = lake.rx * (0.36 - Math.abs(w) * 0.08);
        ctx.beginPath();
        ctx.moveTo(lake.x - half, wy);
        ctx.quadraticCurveTo(lake.x, wy - 2, lake.x + half, wy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawRivers(ctx, rivers) {
    function strokeRiverPass(pts, widthExtra, color, offsetX, offsetY) {
      ctx.strokeStyle = color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i];
        var b = pts[i + 1];
        ctx.lineWidth = Math.max(0.8, (a.w + b.w) * 0.5 + widthExtra);
        ctx.beginPath();
        ctx.moveTo(a.x + offsetX, a.y + offsetY);
        ctx.lineTo(b.x + offsetX, b.y + offsetY);
        ctx.stroke();
      }
    }

    ctx.save();
    for (var i = 0; i < rivers.length; i++) {
      var pts = rivers[i].points;
      strokeRiverPass(pts, 4.6, PALETTE.riverRim, 0, 0);
      strokeRiverPass(pts, 1.8, 'rgba(74, 93, 96, 0.62)', 0, 0);
      strokeRiverPass(pts, 0, PALETTE.riverMid, 0, 0);
      strokeRiverPass(pts, -2.0, PALETTE.riverDeep, 0.5, 0.5);
      strokeRiverPass(pts, -3.4, PALETTE.riverHighlight, -0.9, -0.9);
    }
    ctx.restore();
  }

  function drawMountainPeak(ctx, m) {
    var rng = createRNG(Math.floor(m.seed * 1000) + 17);
    var hw = m.w * 0.5;
    var h = m.h;
    var peakX = m.x + (rng() - 0.5) * hw * 0.34;
    var peakY = m.y - h;
    var baseY = m.y;

    var lMidX = lerp(m.x - hw, peakX, 0.52) + (rng() - 0.5) * 6;
    var lMidY = lerp(baseY, peakY, 0.48) + (rng() - 0.5) * 7;
    var rMidX = lerp(m.x + hw, peakX, 0.46) + (rng() - 0.5) * 6;
    var rMidY = lerp(baseY, peakY, 0.46) + (rng() - 0.5) * 7;
    var spineX = peakX + (rng() - 0.45) * hw * 0.22;

    ctx.save();

    var shadow = ctx.createRadialGradient(m.x, baseY + 2, hw * 0.1, m.x, baseY + 2, hw * 1.05);
    shadow.addColorStop(0, 'rgba(72, 66, 52, 0.20)');
    shadow.addColorStop(1, 'rgba(72, 66, 52, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.ellipse(m.x, baseY + 1, hw * 1.05, Math.max(7, h * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();

    var leftGrad = ctx.createLinearGradient(peakX, peakY, m.x - hw * 0.5, baseY);
    leftGrad.addColorStop(0, m.snow ? PALETTE.mountainSnow : m.green ? PALETTE.mountainGreenLight : PALETTE.mountainLight);
    leftGrad.addColorStop(0.55, m.green ? '#99A378' : '#BEB59E');
    leftGrad.addColorStop(1, 'rgba(182, 173, 148, 0.05)');
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(m.x - hw, baseY);
    ctx.quadraticCurveTo(lMidX, lMidY, peakX, peakY);
    ctx.quadraticCurveTo(spineX, lerp(peakY, baseY, 0.55), m.x + hw * 0.08, baseY);
    ctx.closePath();
    ctx.fill();

    var rightGrad = ctx.createLinearGradient(peakX, peakY, m.x + hw * 0.7, baseY);
    rightGrad.addColorStop(0, m.snow ? '#8D897E' : m.green ? PALETTE.mountainGreenDark : PALETTE.mountainDark);
    rightGrad.addColorStop(0.65, m.green ? 'rgba(92, 102, 72, 0.78)' : 'rgba(98, 92, 78, 0.72)');
    rightGrad.addColorStop(1, 'rgba(98, 92, 78, 0.05)');
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.quadraticCurveTo(rMidX, rMidY, m.x + hw, baseY);
    ctx.lineTo(m.x + hw * 0.06, baseY);
    ctx.quadraticCurveTo(spineX, lerp(peakY, baseY, 0.55), peakX, peakY);
    ctx.closePath();
    ctx.fill();

    if (m.snow) {
      ctx.fillStyle = 'rgba(241, 237, 226, 0.88)';
      ctx.beginPath();
      ctx.moveTo(peakX, peakY);
      ctx.lineTo(lerp(peakX, lMidX, 0.72), lerp(peakY, lMidY, 0.72));
      ctx.lineTo(lerp(peakX, spineX, 0.45) - 4, lerp(peakY, baseY, 0.36));
      ctx.lineTo(lerp(peakX, spineX, 0.45) + 4, lerp(peakY, baseY, 0.31));
      ctx.lineTo(lerp(peakX, rMidX, 0.58), lerp(peakY, rMidY, 0.58));
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(54, 50, 42, 0.38)';
    ctx.lineWidth = 0.9;
    var strokes = 3 + Math.floor(rng() * 3);
    for (var s = 0; s < strokes; s++) {
      var st = 0.22 + (s / strokes) * 0.6;
      var sx = lerp(peakX, spineX, st) + 2;
      var sy = lerp(peakY, baseY, st);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + hw * 0.16, sy + h * 0.12, sx + hw * 0.34, sy + h * 0.22);
      ctx.stroke();
    }

    ctx.strokeStyle = PALETTE.mountainInk;
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.74;
    ctx.beginPath();
    ctx.moveTo(m.x - hw * 0.94, baseY - 2);
    ctx.quadraticCurveTo(lMidX, lMidY, peakX, peakY);
    ctx.quadraticCurveTo(rMidX, rMidY, m.x + hw * 0.92, baseY - 2);
    ctx.stroke();

    ctx.lineWidth = 0.95;
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    ctx.moveTo(peakX, peakY + 1);
    ctx.quadraticCurveTo(spineX, lerp(peakY, baseY, 0.54), m.x + hw * 0.05, baseY - 3);
    ctx.stroke();

    ctx.restore();
  }

  function drawRollingHill(ctx, hill) {
    var hw = hill.w * 0.5;
    var h = hill.h;
    ctx.save();
    var grad = ctx.createLinearGradient(hill.x - hw * 0.3, hill.y - h, hill.x + hw * 0.4, hill.y);
    grad.addColorStop(0, hill.green ? PALETTE.hillLight : '#C6BD9F');
    grad.addColorStop(0.6, hill.green ? 'rgba(130, 144, 96, 0.65)' : 'rgba(176, 166, 134, 0.6)');
    grad.addColorStop(1, 'rgba(130, 144, 96, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(hill.x - hw, hill.y);
    ctx.quadraticCurveTo(hill.x - hw * 0.25, hill.y - h * 1.4, hill.x + hw * 0.05, hill.y - h * 0.92);
    ctx.quadraticCurveTo(hill.x + hw * 0.55, hill.y - h * 0.65, hill.x + hw, hill.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(66, 68, 52, 0.44)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hill.x - hw * 0.85, hill.y - 1);
    ctx.quadraticCurveTo(hill.x - hw * 0.2, hill.y - h * 1.28, hill.x + hw * 0.72, hill.y - 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawTree(ctx, t) {
    ctx.save();
    var s = t.size;

    ctx.fillStyle = 'rgba(58, 60, 44, 0.2)';
    ctx.beginPath();
    ctx.ellipse(t.x + 1, t.y + 1, s * 0.55, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.trunk;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(t.x, t.y + 1);
    ctx.lineTo(t.x, t.y - s * 0.55);
    ctx.stroke();

    if (t.pine) {

      ctx.fillStyle = t.tone > 0.5 ? PALETTE.pineDark : PALETTE.pineMid;
      for (var tier = 0; tier < 3; tier++) {
        var ty = t.y - s * (0.45 + tier * 0.42);
        var tw = s * (0.68 - tier * 0.16);
        var th = s * 0.62;
        ctx.beginPath();
        ctx.moveTo(t.x, ty - th);
        ctx.lineTo(t.x + tw, ty);
        ctx.lineTo(t.x - tw, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(38, 42, 30, 0.45)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - s * 1.9);
      ctx.lineTo(t.x - s * 0.45, t.y - s * 0.65);
      ctx.stroke();
    } else {

      var baseCol = t.tone > 0.6 ? PALETTE.leafLight : t.tone > 0.25 ? PALETTE.leafMid : PALETTE.leafDark;
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.arc(t.x, t.y - s * 0.85, s * 0.55, 0, Math.PI * 2);
      ctx.arc(t.x - s * 0.35, t.y - s * 0.68, s * 0.4, 0, Math.PI * 2);
      ctx.arc(t.x + s * 0.34, t.y - s * 0.68, s * 0.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(42, 48, 32, 0.42)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(t.x, t.y - s * 0.85, s * 0.55, Math.PI * 1.1, Math.PI * 1.95);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawScrollBorder(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = PALETTE.borderInk;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, width - 24, height - 24);
    ctx.lineWidth = 0.8;
    ctx.strokeRect(17, 17, width - 34, height - 34);
    ctx.restore();
  }

  function drawCloudSeaBase(ctx, width, height, rng, noise) {
    var gw = Math.ceil(width / 6) + 1;
    var gh = Math.ceil(height / 6) + 1;
    var off = createCanvas(gw, gh);
    var octx = off.getContext('2d');
    var img = octx.createImageData(gw, gh);
    var data = img.data;

    for (var gy = 0; gy < gh; gy++) {
      var ny = gy / (gh - 1);
      for (var gx = 0; gx < gw; gx++) {
        var nx = gx / (gw - 1);
        var cloudTone = noise.fbm(nx * 3.6 + 5.1, ny * 3.6 + 2.7, 4);
        var grain = (noise.valueAt(gx * 0.4, gy * 0.4) - 0.5) * 12 + (rng() - 0.5) * 6;
        var ex = (nx - 0.5) * 2;
        var ey = (ny - 0.5) * 2;
        var vig = Math.max(0, ex * ex * 0.45 + ey * ey * 0.45 - 0.25) * 14;
        var baseR = lerp(209, 224, cloudTone) + grain - vig;
        var baseG = lerp(204, 219, cloudTone) + grain - vig;
        var baseB = lerp(192, 207, cloudTone) + grain - vig * 1.04;
        var p = (gy * gw + gx) * 4;
        data[p] = clamp(baseR, 0, 255);
        data[p + 1] = clamp(baseG, 0, 255);
        data[p + 2] = clamp(baseB, 0, 255);
        data[p + 3] = 255;
      }
    }
    octx.putImageData(img, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, width, height);

    for (var f = 0; f < 220; f++) {
      var fx = rng() * width;
      var fy = rng() * height;
      var fl = 8 + rng() * 18;
      var fa = (rng() - 0.5) * 0.5;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(110, 104, 92, 0.065)' : 'rgba(248, 246, 238, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSwirlingCloudPuff(ctx, cx, cy, rx, ry, rot, alpha, withCurl, rng) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;

    var halo = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.2, 0, 0, Math.max(rx, ry) * 1.25);
    halo.addColorStop(0, 'rgba(234, 230, 220, 0.56)');
    halo.addColorStop(0.65, 'rgba(222, 217, 206, 0.26)');
    halo.addColorStop(1, 'rgba(214, 209, 198, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();

    var lobes = [
      { ox: 0, oy: 0, lx: rx * 0.72, ly: ry * 0.72 },
      { ox: -rx * 0.44, oy: ry * 0.08, lx: rx * 0.50, ly: ry * 0.52 },
      { ox: rx * 0.46, oy: ry * 0.06, lx: rx * 0.48, ly: ry * 0.50 },
      { ox: -rx * 0.16, oy: -ry * 0.28, lx: rx * 0.44, ly: ry * 0.44 },
      { ox: rx * 0.20, oy: -ry * 0.24, lx: rx * 0.42, ly: ry * 0.42 },
    ];

    for (var i = 0; i < lobes.length; i++) {
      var lb = lobes[i];
      var grad = ctx.createRadialGradient(
        lb.ox - lb.lx * 0.18,
        lb.oy - lb.ly * 0.22,
        lb.ly * 0.12,
        lb.ox,
        lb.oy,
        Math.max(lb.lx, lb.ly)
      );
      grad.addColorStop(0, 'rgba(244, 241, 234, 0.88)');
      grad.addColorStop(0.68, 'rgba(229, 225, 214, 0.72)');
      grad.addColorStop(1, 'rgba(196, 191, 180, 0.22)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(lb.ox, lb.oy, lb.lx, lb.ly, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (withCurl) {
      var curlCount = rng() > 0.42 ? 2 : 1;
      for (var c = 0; c < curlCount; c++) {
        var cOffX = c === 0 ? -rx * 0.14 : rx * 0.34;
        var cOffY = c === 0 ? ry * 0.04 : -ry * 0.06;
        var maxR = Math.min(rx, ry) * (c === 0 ? 0.44 : 0.30);
        var dir = (c === 0 ? 1 : -1) * (rng() > 0.5 ? 1 : -1);
        var startA = rng() * Math.PI * 2;
        var turns = 2.15;
        var steps = 28;

        ctx.beginPath();
        for (var s = 0; s <= steps; s++) {
          var t = s / steps;
          var ang = startA + dir * t * Math.PI * 2 * turns;
          var rad = maxR * (0.14 + 0.86 * t);
          var sx = cOffX + Math.cos(ang) * rad;
          var sy = cOffY + Math.sin(ang) * rad * 0.78;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.strokeStyle = 'rgba(116, 110, 98, 0.28)';
        ctx.lineWidth = 1.15;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        for (var s2 = 2; s2 <= steps; s2++) {
          var t2 = s2 / steps;
          var ang2 = startA + dir * t2 * Math.PI * 2 * turns;
          var rad2 = Math.max(1, maxR * (0.14 + 0.86 * t2) - 1.4);
          var sx2 = cOffX + Math.cos(ang2) * rad2;
          var sy2 = cOffY + Math.sin(ang2) * rad2 * 0.78 - 0.6;
          if (s2 === 2) ctx.moveTo(sx2, sy2);
          else ctx.lineTo(sx2, sy2);
        }
        ctx.strokeStyle = 'rgba(248, 246, 240, 0.46)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCloudSeaFrame(ctx, width, height, paperRect, rng) {
    var px = paperRect.x;
    var py = paperRect.y;
    var pw = paperRect.width;
    var ph = paperRect.height;

    // Làm dịu rìa thẳng của tờ giấy da trước khi phủ mây vân lên trên
    ctx.save();
    var edgeFeather = Math.min(26, Math.max(14, Math.round(px * 0.34)));

    var topF = ctx.createLinearGradient(0, py, 0, py + edgeFeather);
    topF.addColorStop(0, 'rgba(220, 215, 204, 0.72)');
    topF.addColorStop(1, 'rgba(220, 215, 204, 0)');
    ctx.fillStyle = topF;
    ctx.fillRect(px, py, pw, edgeFeather);

    var botF = ctx.createLinearGradient(0, py + ph, 0, py + ph - edgeFeather);
    botF.addColorStop(0, 'rgba(220, 215, 204, 0.72)');
    botF.addColorStop(1, 'rgba(220, 215, 204, 0)');
    ctx.fillStyle = botF;
    ctx.fillRect(px, py + ph - edgeFeather, pw, edgeFeather);

    var leftF = ctx.createLinearGradient(px, 0, px + edgeFeather, 0);
    leftF.addColorStop(0, 'rgba(220, 215, 204, 0.72)');
    leftF.addColorStop(1, 'rgba(220, 215, 204, 0)');
    ctx.fillStyle = leftF;
    ctx.fillRect(px, py, edgeFeather, ph);

    var rightF = ctx.createLinearGradient(px + pw, 0, px + pw - edgeFeather, 0);
    rightF.addColorStop(0, 'rgba(220, 215, 204, 0.72)');
    rightF.addColorStop(1, 'rgba(220, 215, 204, 0)');
    ctx.fillStyle = rightF;
    ctx.fillRect(px + pw - edgeFeather, py, edgeFeather, ph);
    ctx.restore();

    // Tầng 1: Mây nền phủ kín 4 cạnh ngoài và 4 góc
    var stepTop = 58;
    for (var tx = 20; tx <= width - 20; tx += stepTop) {
      drawSwirlingCloudPuff(
        ctx,
        tx + (rng() - 0.5) * 24,
        py * (0.42 + (rng() - 0.5) * 0.24),
        46 + rng() * 24,
        28 + rng() * 16,
        (rng() - 0.5) * 0.24,
        0.72,
        false,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        tx + (rng() - 0.5) * 24,
        height - py * (0.42 + (rng() - 0.5) * 0.24),
        46 + rng() * 24,
        28 + rng() * 16,
        (rng() - 0.5) * 0.24,
        0.72,
        false,
        rng
      );
    }
    var stepSide = 54;
    for (var ty = 30; ty <= height - 30; ty += stepSide) {
      drawSwirlingCloudPuff(
        ctx,
        px * (0.42 + (rng() - 0.5) * 0.24),
        ty + (rng() - 0.5) * 22,
        30 + rng() * 16,
        44 + rng() * 22,
        (rng() - 0.5) * 0.24,
        0.72,
        false,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        width - px * (0.42 + (rng() - 0.5) * 0.24),
        ty + (rng() - 0.5) * 22,
        30 + rng() * 16,
        44 + rng() * 22,
        (rng() - 0.5) * 0.24,
        0.72,
        false,
        rng
      );
    }

    // Tầng 2: Cụm mây vân xoắn cổ phong dọc dải biên + phủ tràn nhẹ vào rìa giấy da
    for (var cx = px - 10; cx <= px + pw + 10; cx += 64) {
      drawSwirlingCloudPuff(
        ctx,
        cx + (rng() - 0.5) * 24,
        py * 0.56 + (rng() - 0.5) * 18,
        44 + rng() * 20,
        26 + rng() * 14,
        (rng() - 0.5) * 0.25,
        0.84,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        cx + (rng() - 0.5) * 24,
        height - py * 0.56 + (rng() - 0.5) * 18,
        44 + rng() * 20,
        26 + rng() * 14,
        (rng() - 0.5) * 0.25,
        0.84,
        true,
        rng
      );
    }
    for (var cy = py + 12; cy <= py + ph - 12; cy += 60) {
      drawSwirlingCloudPuff(
        ctx,
        px * 0.56 + (rng() - 0.5) * 18,
        cy + (rng() - 0.5) * 22,
        28 + rng() * 14,
        42 + rng() * 18,
        (rng() - 0.5) * 0.25,
        0.84,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        width - px * 0.56 + (rng() - 0.5) * 18,
        cy + (rng() - 0.5) * 22,
        28 + rng() * 14,
        42 + rng() * 18,
        (rng() - 0.5) * 0.25,
        0.84,
        true,
        rng
      );
    }

    // 4 góc tụ mây dày êm mắt như tranh cổ
    var corners = [
      { x: px * 0.62, y: py * 0.62 },
      { x: width - px * 0.62, y: py * 0.62 },
      { x: px * 0.62, y: height - py * 0.62 },
      { x: width - px * 0.62, y: height - py * 0.62 },
    ];
    for (var ci = 0; ci < corners.length; ci++) {
      var cr = corners[ci];
      drawSwirlingCloudPuff(ctx, cr.x, cr.y, 56 + rng() * 18, 44 + rng() * 14, (rng() - 0.5) * 0.3, 0.90, true, rng);
    }

    // Tầng 3: Mây mỏng bán trong suốt tràn nhẹ qua mép giấy (~12-26px vào trong)
    for (var wx = px + 36; wx <= px + pw - 36; wx += 92) {
      drawSwirlingCloudPuff(
        ctx,
        wx + (rng() - 0.5) * 34,
        py + 8 + rng() * 16,
        42 + rng() * 22,
        20 + rng() * 10,
        (rng() - 0.5) * 0.22,
        0.48,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        wx + (rng() - 0.5) * 34,
        py + ph - 8 - rng() * 16,
        42 + rng() * 22,
        20 + rng() * 10,
        (rng() - 0.5) * 0.22,
        0.48,
        true,
        rng
      );
    }
    for (var wy = py + 44; wy <= py + ph - 44; wy += 84) {
      drawSwirlingCloudPuff(
        ctx,
        px + 10 + rng() * 16,
        wy + (rng() - 0.5) * 30,
        22 + rng() * 10,
        38 + rng() * 20,
        (rng() - 0.5) * 0.22,
        0.48,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        px + pw - 10 - rng() * 16,
        wy + (rng() - 0.5) * 30,
        22 + rng() * 10,
        38 + rng() * 20,
        (rng() - 0.5) * 0.22,
        0.48,
        true,
        rng
      );
    }
  }

  function buildParchmentEdgePoints(rect, rng) {
    var x = rect.x;
    var y = rect.y;
    var w = rect.width;
    var h = rect.height;
    var cr = Math.min(12, Math.floor(Math.min(w, h) * 0.04));
    var pts = [];
    var phaseA = rng() * Math.PI * 2;
    var phaseB = rng() * Math.PI * 2;

    function deckle(t, amp) {
      var wave = Math.sin(t * 0.055 + phaseA) * 1.45 + Math.cos(t * 0.14 + phaseB) * 0.85;
      var jitter = (rng() - 0.5) * 1.6;
      var notch = rng() < 0.09 ? -(1.2 + rng() * 1.8) : 0;
      return clamp(wave * amp + jitter + notch, -3.4, 2.4);
    }

    // Cạnh trên (trái -> phải)
    var topLen = Math.max(16, w - cr * 2);
    var topSteps = Math.max(6, Math.round(topLen / 16));
    for (var ti = 0; ti <= topSteps; ti++) {
      var u = ti / topSteps;
      var px = x + cr + u * topLen;
      var taper = Math.sin(u * Math.PI);
      pts.push({ x: px, y: y + deckle(px, 0.55 + 0.45 * taper) });
    }
    // Góc trên phải
    for (var c1 = 1; c1 <= 3; c1++) {
      var a1 = -Math.PI * 0.5 + (c1 / 4) * Math.PI * 0.5;
      pts.push({
        x: x + w - cr + Math.cos(a1) * cr + (rng() - 0.5) * 0.8,
        y: y + cr + Math.sin(a1) * cr + (rng() - 0.5) * 0.8,
      });
    }
    // Cạnh phải (trên -> dưới)
    var rightLen = Math.max(16, h - cr * 2);
    var rightSteps = Math.max(6, Math.round(rightLen / 16));
    for (var ri = 0; ri <= rightSteps; ri++) {
      var vr = ri / rightSteps;
      var py = y + cr + vr * rightLen;
      var taperR = Math.sin(vr * Math.PI);
      pts.push({ x: x + w - deckle(py + 137, 0.55 + 0.45 * taperR), y: py });
    }
    // Góc dưới phải
    for (var c2 = 1; c2 <= 3; c2++) {
      var a2 = (c2 / 4) * Math.PI * 0.5;
      pts.push({
        x: x + w - cr + Math.cos(a2) * cr + (rng() - 0.5) * 0.8,
        y: y + h - cr + Math.sin(a2) * cr + (rng() - 0.5) * 0.8,
      });
    }
    // Cạnh dưới (phải -> trái)
    for (var bi = topSteps; bi >= 0; bi--) {
      var ub = bi / topSteps;
      var bx = x + cr + ub * topLen;
      var taperB = Math.sin(ub * Math.PI);
      pts.push({ x: bx, y: y + h - deckle(bx + 291, 0.55 + 0.45 * taperB) });
    }
    // Góc dưới trái
    for (var c3 = 1; c3 <= 3; c3++) {
      var a3 = Math.PI * 0.5 + (c3 / 4) * Math.PI * 0.5;
      pts.push({
        x: x + cr + Math.cos(a3) * cr + (rng() - 0.5) * 0.8,
        y: y + h - cr + Math.sin(a3) * cr + (rng() - 0.5) * 0.8,
      });
    }
    // Cạnh trái (dưới -> trên)
    for (var li = rightSteps; li >= 0; li--) {
      var vl = li / rightSteps;
      var ly = y + cr + vl * rightLen;
      var taperL = Math.sin(vl * Math.PI);
      pts.push({ x: x + deckle(ly + 419, 0.55 + 0.45 * taperL), y: ly });
    }
    // Góc trên trái
    for (var c4 = 1; c4 <= 3; c4++) {
      var a4 = Math.PI + (c4 / 4) * Math.PI * 0.5;
      pts.push({
        x: x + cr + Math.cos(a4) * cr + (rng() - 0.5) * 0.8,
        y: y + cr + Math.sin(a4) * cr + (rng() - 0.5) * 0.8,
      });
    }

    var localPts = pts.map(function (pt) {
      return { x: pt.x - x, y: pt.y - y };
    });

    return { globalPts: pts, localPts: localPts };
  }

  function traceParchmentPath(ctx, pts) {
    if (!pts || pts.length < 3) return;
    var n = pts.length;
    var firstMidX = (pts[n - 1].x + pts[0].x) * 0.5;
    var firstMidY = (pts[n - 1].y + pts[0].y) * 0.5;
    ctx.beginPath();
    ctx.moveTo(firstMidX, firstMidY);
    for (var i = 0; i < n; i++) {
      var curr = pts[i];
      var next = pts[(i + 1) % n];
      var midX = (curr.x + next.x) * 0.5;
      var midY = (curr.y + next.y) * 0.5;
      ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    ctx.closePath();
  }

  function drawCloudSeaBackground(ctx, width, height, paperRect, rng) {
    var px = paperRect.x;
    var py = paperRect.y;
    var pw = paperRect.width;
    var ph = paperRect.height;

    // Tầng 1: Biển mây nền phủ kín toàn dải biên và lấn sâu vào dưới mép giấy da (~40px)
    for (var tx = 18; tx <= width - 18; tx += 56) {
      drawSwirlingCloudPuff(
        ctx,
        tx + (rng() - 0.5) * 26,
        py * (0.48 + (rng() - 0.5) * 0.22) + 10,
        48 + rng() * 24,
        30 + rng() * 16,
        (rng() - 0.5) * 0.22,
        0.78,
        false,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        tx + (rng() - 0.5) * 26,
        height - py * (0.48 + (rng() - 0.5) * 0.22) - 10,
        48 + rng() * 24,
        30 + rng() * 16,
        (rng() - 0.5) * 0.22,
        0.78,
        false,
        rng
      );
    }
    for (var ty = 26; ty <= height - 26; ty += 52) {
      drawSwirlingCloudPuff(
        ctx,
        px * (0.48 + (rng() - 0.5) * 0.22) + 10,
        ty + (rng() - 0.5) * 24,
        32 + rng() * 16,
        46 + rng() * 22,
        (rng() - 0.5) * 0.22,
        0.78,
        false,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        width - px * (0.48 + (rng() - 0.5) * 0.22) - 10,
        ty + (rng() - 0.5) * 24,
        32 + rng() * 16,
        46 + rng() * 22,
        (rng() - 0.5) * 0.22,
        0.78,
        false,
        rng
      );
    }

    // Tầng 2: Cụm mây vân xoắn rõ nét ló ra từ dưới rìa tờ giấy da
    for (var cx = px - 18; cx <= px + pw + 18; cx += 62) {
      drawSwirlingCloudPuff(
        ctx,
        cx + (rng() - 0.5) * 24,
        py * 0.58 + (rng() - 0.5) * 20,
        44 + rng() * 20,
        28 + rng() * 14,
        (rng() - 0.5) * 0.26,
        0.88,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        cx + (rng() - 0.5) * 24,
        height - py * 0.58 + (rng() - 0.5) * 20,
        44 + rng() * 20,
        28 + rng() * 14,
        (rng() - 0.5) * 0.26,
        0.88,
        true,
        rng
      );
    }
    for (var cy = py + 10; cy <= py + ph - 10; cy += 58) {
      drawSwirlingCloudPuff(
        ctx,
        px * 0.58 + (rng() - 0.5) * 20,
        cy + (rng() - 0.5) * 22,
        30 + rng() * 14,
        42 + rng() * 18,
        (rng() - 0.5) * 0.26,
        0.88,
        true,
        rng
      );
      drawSwirlingCloudPuff(
        ctx,
        width - px * 0.58 + (rng() - 0.5) * 20,
        cy + (rng() - 0.5) * 22,
        30 + rng() * 14,
        42 + rng() * 18,
        (rng() - 0.5) * 0.26,
        0.88,
        true,
        rng
      );
    }

    // 4 góc tụ mây dày lót dưới góc giấy
    var corners = [
      { x: px * 0.56, y: py * 0.56 },
      { x: width - px * 0.56, y: py * 0.56 },
      { x: px * 0.56, y: height - py * 0.56 },
      { x: width - px * 0.56, y: height - py * 0.56 },
    ];
    for (var ci = 0; ci < corners.length; ci++) {
      var cr = corners[ci];
      drawSwirlingCloudPuff(ctx, cr.x, cr.y, 58 + rng() * 18, 44 + rng() * 14, (rng() - 0.5) * 0.3, 0.92, true, rng);
    }
  }

  function drawParchmentShadow(ctx, globalPts) {
    // Bóng đổ nhiều tầng tạo cảm giác tờ giấy da nổi lên trên biển mây
    ctx.save();
    traceParchmentPath(ctx, globalPts);
    ctx.fillStyle = '#D8CEB8';
    ctx.shadowColor = 'rgba(34, 25, 16, 0.38)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 9;
    ctx.shadowOffsetY = 15;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.restore();

    ctx.save();
    traceParchmentPath(ctx, globalPts);
    ctx.fillStyle = '#D8CEB8';
    ctx.shadowColor = 'rgba(28, 20, 12, 0.28)';
    ctx.shadowBlur = 11;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.restore();

    ctx.save();
    traceParchmentPath(ctx, globalPts);
    ctx.fillStyle = '#D8CEB8';
    ctx.shadowColor = 'rgba(24, 16, 10, 0.22)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.restore();
  }

  function drawAncientParchmentRim(ctx, localPts, paperW, paperH, rng) {
    // 1. Viền ố vàng nâu cổ quanh 4 cạnh & 4 góc bên trong tờ giấy da
    ctx.save();
    var rimW = 26;
    var topG = ctx.createLinearGradient(0, 0, 0, rimW);
    topG.addColorStop(0, 'rgba(108, 78, 42, 0.26)');
    topG.addColorStop(0.45, 'rgba(134, 100, 58, 0.09)');
    topG.addColorStop(1, 'rgba(134, 100, 58, 0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, paperW, rimW);

    var botG = ctx.createLinearGradient(0, paperH, 0, paperH - rimW);
    botG.addColorStop(0, 'rgba(102, 72, 38, 0.30)');
    botG.addColorStop(0.45, 'rgba(130, 96, 54, 0.11)');
    botG.addColorStop(1, 'rgba(130, 96, 54, 0)');
    ctx.fillStyle = botG;
    ctx.fillRect(0, paperH - rimW, paperW, rimW);

    var leftG = ctx.createLinearGradient(0, 0, rimW, 0);
    leftG.addColorStop(0, 'rgba(108, 78, 42, 0.24)');
    leftG.addColorStop(0.45, 'rgba(134, 100, 58, 0.08)');
    leftG.addColorStop(1, 'rgba(134, 100, 58, 0)');
    ctx.fillStyle = leftG;
    ctx.fillRect(0, 0, rimW, paperH);

    var rightG = ctx.createLinearGradient(paperW, 0, paperW - rimW, 0);
    rightG.addColorStop(0, 'rgba(102, 72, 38, 0.28)');
    rightG.addColorStop(0.45, 'rgba(130, 96, 54, 0.10)');
    rightG.addColorStop(1, 'rgba(130, 96, 54, 0)');
    ctx.fillStyle = rightG;
    ctx.fillRect(paperW - rimW, 0, rimW, paperH);

    var cCorners = [
      [0, 0],
      [paperW, 0],
      [0, paperH],
      [paperW, paperH],
    ];
    for (var ci = 0; ci < cCorners.length; ci++) {
      var ccx = cCorners[ci][0];
      var ccy = cCorners[ci][1];
      var cg = ctx.createRadialGradient(ccx, ccy, 4, ccx, ccy, 96);
      cg.addColorStop(0, 'rgba(92, 64, 34, 0.28)');
      cg.addColorStop(0.55, 'rgba(116, 84, 48, 0.10)');
      cg.addColorStop(1, 'rgba(116, 84, 48, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(ccx - 96, ccy - 96, 192, 192);
    }

    // 2. Vệt sờn & đốm cổ nhẹ sát mép giấy
    for (var sp = 0; sp < 90; sp++) {
      var edgePick = sp % 4;
      var sx, sy;
      if (edgePick === 0) {
        sx = rng() * paperW;
        sy = 2 + rng() * 16;
      } else if (edgePick === 1) {
        sx = rng() * paperW;
        sy = paperH - 2 - rng() * 16;
      } else if (edgePick === 2) {
        sx = 2 + rng() * 16;
        sy = rng() * paperH;
      } else {
        sx = paperW - 2 - rng() * 16;
        sy = rng() * paperH;
      }
      ctx.fillStyle = 'rgba(96, 68, 38, ' + (0.06 + rng() * 0.08).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, 0.8 + rng() * 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Độ dày mép giấy (highlight nhẹ phía trên-trái + viền mực nâu sậm bám rìa răng cưa cổ)
    ctx.save();
    ctx.translate(1.2, 1.2);
    traceParchmentPath(ctx, localPts);
    ctx.strokeStyle = 'rgba(252, 247, 234, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
    ctx.restore();

    traceParchmentPath(ctx, localPts);
    ctx.strokeStyle = 'rgba(72, 52, 32, 0.64)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 4. Đường chỉ cổ mảnh chạy song song bên trong mép giấy (cách mép ~11px)
    var insetPts = [];
    var n = localPts.length;
    for (var i = 0; i < n; i++) {
      var prev = localPts[(i - 1 + n) % n];
      var curr = localPts[i];
      var next = localPts[(i + 1) % n];
      var vx = next.x - prev.x;
      var vy = next.y - prev.y;
      var vLen = Math.hypot(vx, vy) || 1;
      // Chuẩn pháp tuyến hướng vào trong (vì chuỗi điểm đi cùng chiều kim đồng hồ)
      var nx = -vy / vLen;
      var ny = vx / vLen;
      insetPts.push({ x: curr.x + nx * 11, y: curr.y + ny * 11 });
    }
    traceParchmentPath(ctx, insetPts);
    ctx.strokeStyle = 'rgba(84, 66, 44, 0.22)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.restore();
  }

  function drawRoads(ctx, roads) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (var i = 0; i < roads.length; i++) {
      var pts = roads[i];
      if (pts.length < 2) continue;

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var j = 1; j < pts.length; j++) {
        ctx.lineTo(pts[j].x, pts[j].y);
      }

      ctx.setLineDash([]);
      ctx.strokeStyle = PALETTE.roadShadow;
      ctx.lineWidth = 5.4;
      ctx.stroke();

      ctx.strokeStyle = PALETTE.roadBase;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      ctx.setLineDash([6.5, 5]);
      ctx.strokeStyle = PALETTE.roadDash;
      ctx.lineWidth = 1.9;
      ctx.stroke();
    }

    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawBridges(ctx, bridges) {
    for (var i = 0; i < bridges.length; i++) {
      var b = bridges[i];
      var hl = b.length * 0.5;
      var hw = b.width * 0.5;

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);

      ctx.fillStyle = 'rgba(42, 48, 44, 0.34)';
      ctx.fillRect(-hl + 1, -hw + 2.5, b.length, b.width);

      ctx.fillStyle = PALETTE.bridgeDeck;
      ctx.strokeStyle = PALETTE.bridgeInk;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-hl, -hw, b.length, b.width);
      ctx.strokeRect(-hl, -hw, b.length, b.width);

      ctx.strokeStyle = 'rgba(65, 50, 34, 0.55)';
      ctx.lineWidth = 0.8;
      for (var px = -hl + 4; px < hl; px += 4.5) {
        ctx.beginPath();
        ctx.moveTo(px, -hw + 0.8);
        ctx.lineTo(px, hw - 0.8);
        ctx.stroke();
      }

      ctx.strokeStyle = PALETTE.bridgeDark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-hl - 1, -hw);
      ctx.lineTo(hl + 1, -hw);
      ctx.moveTo(-hl - 1, hw);
      ctx.lineTo(hl + 1, hw);
      ctx.stroke();

      ctx.fillStyle = PALETTE.bridgeInk;
      var posts = [-hl, hl - 2];
      for (var p = 0; p < posts.length; p++) {
        ctx.fillRect(posts[p], -hw - 1.2, 2.2, 2.4);
        ctx.fillRect(posts[p], hw - 1.2, 2.2, 2.4);
      }

      ctx.restore();
    }
  }

  function drawCurvedRoof(ctx, cx, bottomY, width, height, fillColor) {
    var hw = width * 0.5;
    ctx.fillStyle = fillColor || PALETTE.roofDark;
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - hw - 2, bottomY + 1);
    ctx.quadraticCurveTo(cx - hw * 0.55, bottomY - height * 0.25, cx - hw * 0.36, bottomY - height);
    ctx.lineTo(cx + hw * 0.36, bottomY - height);
    ctx.quadraticCurveTo(cx + hw * 0.55, bottomY - height * 0.25, cx + hw + 2, bottomY + 1);
    ctx.quadraticCurveTo(cx, bottomY - 1.5, cx - hw - 2, bottomY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.roofTrim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - hw * 0.42, bottomY - height);
    ctx.lineTo(cx + hw * 0.42, bottomY - height);
    ctx.stroke();
  }

  function drawSettlementClearing(ctx, s) {
    var r = s.radius * 1.18;
    ctx.save();
    var grad = ctx.createRadialGradient(s.x, s.y, r * 0.15, s.x, s.y, r);
    grad.addColorStop(0, 'rgba(220, 212, 190, 0.78)');
    grad.addColorStop(0.65, 'rgba(210, 201, 176, 0.40)');
    grad.addColorStop(1, 'rgba(210, 201, 176, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 2, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSettlement(ctx, s) {
    drawSettlementClearing(ctx, s);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1;

    if (s.type === 'capital') {

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-26, -12, 52, 22);
      ctx.strokeRect(-26, -12, 52, 22);

      ctx.fillStyle = PALETTE.wallMid;
      ctx.fillRect(-28, 3, 56, 11);
      ctx.strokeRect(-28, 3, 56, 11);

      ctx.fillStyle = PALETTE.wallLight;
      for (var cr = -25; cr <= 21; cr += 6) {
        ctx.fillRect(cr, 0.5, 3.5, 3);
      }

      ctx.fillStyle = PALETTE.archInk;
      ctx.beginPath();
      ctx.arc(0, 14, 5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-27, -7, 9, 10);
      ctx.strokeRect(-27, -7, 9, 10);
      drawCurvedRoof(ctx, -22.5, -7, 13, 6, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(18, -7, 9, 10);
      ctx.strokeRect(18, -7, 9, 10);
      drawCurvedRoof(ctx, 22.5, -7, 13, 6, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-13, -12, 26, 13);
      ctx.strokeRect(-13, -12, 26, 13);
      ctx.fillStyle = PALETTE.accentWarm;
      ctx.fillRect(-4, -7, 8, 8);
      drawCurvedRoof(ctx, 0, -11, 32, 8, PALETTE.roofDark);
      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-8, -24, 16, 7);
      ctx.strokeRect(-8, -24, 16, 7);
      drawCurvedRoof(ctx, 0, -23, 22, 8, PALETTE.roofDark);

      drawCurvedRoof(ctx, 0, 2.5, 19, 6, PALETTE.roofMid);
    } else if (s.type === 'sect') {

      ctx.fillStyle = PALETTE.wallMid;
      ctx.beginPath();
      ctx.moveTo(-24, 10);
      ctx.lineTo(-19, 2);
      ctx.lineTo(19, 2);
      ctx.lineTo(24, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = PALETTE.archInk;
      for (var st = 4; st <= 9; st += 2.4) {
        ctx.beginPath();
        ctx.moveTo(-4, st);
        ctx.lineTo(4, st);
        ctx.stroke();
      }

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-20, -6, 10, 8);
      ctx.strokeRect(-20, -6, 10, 8);
      drawCurvedRoof(ctx, -15, -6, 15, 6, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(10, -6, 10, 8);
      ctx.strokeRect(10, -6, 10, 8);
      drawCurvedRoof(ctx, 15, -6, 15, 6, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-9, -8, 18, 11);
      ctx.strokeRect(-9, -8, 18, 11);
      ctx.fillStyle = PALETTE.accentWarm;
      ctx.fillRect(-2.8, -4, 5.6, 7);
      drawCurvedRoof(ctx, 0, -7, 25, 7, PALETTE.roofDark);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-6.5, -18, 13, 6);
      ctx.strokeRect(-6.5, -18, 13, 6);
      drawCurvedRoof(ctx, 0, -17, 19, 6.5, PALETTE.roofDark);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-4.5, -27, 9, 5);
      ctx.strokeRect(-4.5, -27, 9, 5);
      drawCurvedRoof(ctx, 0, -26, 14, 6, PALETTE.roofDark);

      ctx.strokeStyle = PALETTE.archInk;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(0, -37);
      ctx.stroke();
    } else {

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-15, -3, 12, 8);
      ctx.strokeRect(-15, -3, 12, 8);
      drawCurvedRoof(ctx, -9, -3, 16, 6, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(3, -1, 11, 7);
      ctx.strokeRect(3, -1, 11, 7);
      drawCurvedRoof(ctx, 8.5, -1, 15, 5.5, PALETTE.roofMid);

      ctx.fillStyle = PALETTE.wallLight;
      ctx.fillRect(-7, -11, 14, 9);
      ctx.strokeRect(-7, -11, 14, 9);
      ctx.fillStyle = PALETTE.wallDark;
      ctx.fillRect(-2, -6, 4, 4);
      drawCurvedRoof(ctx, 0, -10.5, 20, 7, PALETTE.roofDark);
    }

    ctx.restore();
  }

  function normalizeMarkers(rawMarkers, width, height, normalizedCoords) {
    if (!Array.isArray(rawMarkers)) return [];
    var valid = ['event', 'player', 'battle', 'bandit', 'secretRealm', 'inheritance', 'boss'];
    return rawMarkers
      .filter(function (m) {
        return m && typeof m.x === 'number' && typeof m.y === 'number' && valid.indexOf(m.type) !== -1;
      })
      .map(function (m) {
        var x = normalizedCoords ? m.x * width : m.x;
        var y = normalizedCoords ? m.y * height : m.y;
        return {
          x: clamp(x, 28, width - 28),
          y: clamp(y, 38, height - 22),
          type: m.type,
          scale: typeof m.scale === 'number' ? m.scale : 1,
        };
      });
  }

  function normalizePlayerPosition(pos, width, height, normalizedCoords) {
    if (!pos || typeof pos.x !== 'number' || typeof pos.y !== 'number') {
      return null;
    }
    if (!isFinite(pos.x) || !isFinite(pos.y)) {
      return null;
    }
    var useNorm = typeof pos.normalized === 'boolean' ? pos.normalized : !!normalizedCoords;
    var x = useNorm ? pos.x * width : pos.x;
    var y = useNorm ? pos.y * height : pos.y;
    return {
      x: clamp(x, 20, width - 28),
      y: clamp(y, 44, height - 12),
    };
  }

  function autoGenerateMarkers(width, height, terrain, rivers, lakes, settlements, rng, paperRect) {
    var markers = [];
    var pr = paperRect || { x: 0, y: 0, width: width, height: height };
    var minX = pr.x + 34;
    var maxX = pr.x + pr.width - 34;
    var minY = pr.y + 38;
    var maxY = pr.y + pr.height - 28;

    function isGoodSpot(x, y, minFromOthers) {
      if (x < minX || x > maxX || y < minY || y > maxY) return false;
      if (terrain.isWater(x, y)) return false;
      if (isPointInLake(x, y, lakes, 18)) return false;
      if (minDistanceToRivers(x, y, rivers) < 12) return false;
      for (var i = 0; i < markers.length; i++) {
        if (dist(x, y, markers[i].x, markers[i].y) < minFromOthers) return false;
      }
      if (settlements) {
        for (var j = 0; j < settlements.length; j++) {
          if (dist(x, y, settlements[j].x, settlements[j].y) < settlements[j].radius + 20) return false;
        }
      }
      return true;
    }

    if (settlements && settlements.length > 0) {
      var home = settlements[0];
      markers.push({
        x: clamp(home.x + 24, minX, maxX),
        y: clamp(home.y - 12, minY, maxY),
        type: 'player',
        scale: 1,
      });
    } else {
      for (var pTry = 0; pTry < 120; pTry++) {
        var px = pr.x + pr.width * (0.2 + rng() * 0.6);
        var py = pr.y + pr.height * (0.2 + rng() * 0.6);
        if (isGoodSpot(px, py, 60)) {
          markers.push({ x: px, y: py, type: 'player', scale: 1 });
          break;
        }
      }
    }

    var eventCount = 2 + (rng() > 0.4 ? 1 : 0);
    for (var eTry = 0; eTry < 200 && markers.filter(function (m) { return m.type === 'event'; }).length < eventCount; eTry++) {
      var ex = pr.x + pr.width * (0.1 + rng() * 0.8);
      var ey = pr.y + pr.height * (0.12 + rng() * 0.76);
      if (isGoodSpot(ex, ey, 110)) {
        markers.push({ x: ex, y: ey, type: 'event', scale: 1 });
      }
    }

    var bossCount = 1 + (rng() > 0.35 ? 1 : 0);
    for (var bTry = 0; bTry < 220 && markers.filter(function (m) { return m.type === 'boss'; }).length < bossCount; bTry++) {
      var bx = pr.x + pr.width * (0.1 + rng() * 0.8);
      var by = pr.y + pr.height * (0.12 + rng() * 0.76);
      if (isGoodSpot(bx, by, 130)) {
        markers.push({ x: bx, y: by, type: 'boss', scale: 1 });
      }
    }

    return markers;
  }

  function drawEventMarker(ctx, m) {
    var sc = m.scale || 1;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(42, 36, 26, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-5, -8, -14, -15, -14, -24);
    ctx.arc(0, -24, 14, Math.PI, 0, false);
    ctx.bezierCurveTo(14, -15, 5, -8, 0, 0);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, -38, 0, 0);
    grad.addColorStop(0, '#E8CA7A');
    grad.addColorStop(1, '#B88930');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(72, 48, 16, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, -24, 10.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#5E1E14';
    ctx.beginPath();
    ctx.moveTo(-2.4, -31.5);
    ctx.lineTo(2.4, -31.5);
    ctx.lineTo(1.5, -21);
    ctx.lineTo(-1.5, -21);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, -17.2, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPlayerFlagMarker(ctx, m) {
    var sc = m.scale || 1;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.strokeStyle = 'rgba(176, 52, 40, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(176, 52, 40, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(42, 36, 26, 0.25)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 4);
    ctx.stroke();

    ctx.strokeStyle = '#332B22';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -39);
    ctx.stroke();

    var flagGrad = ctx.createLinearGradient(0, -37, 26, -24);
    flagGrad.addColorStop(0, '#C83E2F');
    flagGrad.addColorStop(0.65, '#A82F23');
    flagGrad.addColorStop(1, '#8C251B');
    ctx.fillStyle = flagGrad;
    ctx.beginPath();
    ctx.moveTo(1, -37);
    ctx.quadraticCurveTo(13, -38.5, 27, -30.5);
    ctx.quadraticCurveTo(15, -24.5, 1, -20.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(240, 214, 152, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(2.5, -34.5);
    ctx.quadraticCurveTo(12, -35.5, 21.5, -30.2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(1, -37);
    ctx.quadraticCurveTo(13, -38.5, 27, -30.5);
    ctx.quadraticCurveTo(15, -24.5, 1, -20.5);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#E0B95C';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -40.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawBossMaskMarker(ctx, m) {
    var sc = 1.32;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    var aura = ctx.createRadialGradient(0, -2, 2, 0, -2, 20);
    aura.addColorStop(0, 'rgba(54, 24, 22, 0.36)');
    aura.addColorStop(1, 'rgba(54, 24, 22, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, -1, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#E7E0CD';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.3;

    ctx.beginPath();
    ctx.moveTo(-7, -27);
    ctx.quadraticCurveTo(-17, -35, -13, -44);
    ctx.quadraticCurveTo(-9, -37, -3, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(7, -27);
    ctx.quadraticCurveTo(17, -35, 13, -44);
    ctx.quadraticCurveTo(9, -37, 3, -30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    var faceGrad = ctx.createLinearGradient(0, -34, 0, -3);
    faceGrad.addColorStop(0, '#7A2D26');
    faceGrad.addColorStop(0.6, '#522220');
    faceGrad.addColorStop(1, '#361918');
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(12, -26);
    ctx.lineTo(14.5, -16);
    ctx.lineTo(10, -7);
    ctx.lineTo(0, -2);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-14.5, -16);
    ctx.lineTo(-12, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.strokeStyle = '#241413';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -23.5);
    ctx.lineTo(-2.5, -19.5);
    ctx.moveTo(10, -23.5);
    ctx.lineTo(2.5, -19.5);
    ctx.stroke();

    ctx.fillStyle = '#F0C259';
    ctx.beginPath();
    ctx.moveTo(-9, -19);
    ctx.lineTo(-3.2, -17.2);
    ctx.lineTo(-7.2, -15);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(9, -19);
    ctx.lineTo(3.2, -17.2);
    ctx.lineTo(7.2, -15);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1E1110';
    ctx.beginPath();
    ctx.moveTo(-8, -11.5);
    ctx.quadraticCurveTo(0, -7, 8, -11.5);
    ctx.quadraticCurveTo(0, -13.5, -8, -11.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ECE4D2';
    ctx.beginPath();
    ctx.moveTo(-5.5, -11.8);
    ctx.lineTo(-4.1, -8.3);
    ctx.lineTo(-2.6, -11.2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(5.5, -11.8);
    ctx.lineTo(4.1, -8.3);
    ctx.lineTo(2.6, -11.2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBattleSwordsMarker(ctx, m) {
    var sc = 1.3;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(42, 36, 26, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -22);

    ctx.fillStyle = 'rgba(232, 224, 206, 0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#B22E24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 17.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(52, 28, 22, 0.42)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, 19.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 15.6, 0, Math.PI * 2);
    ctx.stroke();

    function drawSingleSword(angle) {
      ctx.save();
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(3.1, -13);
      ctx.lineTo(2.4, 5.5);
      ctx.lineTo(-2.4, 5.5);
      ctx.lineTo(-3.1, -13);
      ctx.closePath();

      var bladeGrad = ctx.createLinearGradient(-3, 0, 3, 0);
      bladeGrad.addColorStop(0, '#A9AEB0');
      bladeGrad.addColorStop(0.45, '#ECE7D9');
      bladeGrad.addColorStop(0.55, '#D2CFC4');
      bladeGrad.addColorStop(1, '#848B8E');
      ctx.fillStyle = bladeGrad;
      ctx.fill();

      ctx.strokeStyle = PALETTE.archInk;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(62, 56, 48, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -18.5);
      ctx.lineTo(0, 4.8);
      ctx.stroke();

      ctx.fillStyle = '#C29848';
      ctx.strokeStyle = PALETTE.archInk;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-6.4, 5.2);
      ctx.lineTo(6.4, 5.2);
      ctx.lineTo(5.2, 8.2);
      ctx.lineTo(-5.2, 8.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4A382B';
      ctx.strokeStyle = PALETTE.archInk;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-1.7, 8.2, 3.4, 7.6);
      ctx.strokeRect(-1.7, 8.2, 3.4, 7.6);

      ctx.fillStyle = '#D4AE5C';
      ctx.beginPath();
      ctx.arc(0, 17, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#9E3A2E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, 19.2);
      ctx.quadraticCurveTo(1.2, 21.5, 0.4, 23.2);
      ctx.stroke();

      ctx.restore();
    }

    drawSingleSword(-Math.PI / 4);
    drawSingleSword(Math.PI / 4);

    ctx.restore();
    ctx.restore();
  }

  function drawBanditMarker(ctx, m) {
    var sc = 1.28;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(42, 36, 26, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -22);

    ctx.fillStyle = 'rgba(232, 224, 206, 0.88)';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6E4C2E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(44, 34, 24, 0.40)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, 18.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(0.68);
    ctx.fillStyle = '#9EA4A8';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-1.8, -21);
    ctx.quadraticCurveTo(3.8, -17, 3.0, -7);
    ctx.lineTo(-2.0, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(46, 42, 38, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-1.0, -19.5);
    ctx.lineTo(-1.2, -7.5);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 15.8, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#4A3F35';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-14, 17);
    ctx.quadraticCurveTo(-13, 6, -5, 4);
    ctx.lineTo(5, 4);
    ctx.quadraticCurveTo(13, 6, 14, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#6A533E';
    ctx.beginPath();
    ctx.moveTo(-5.5, 4);
    ctx.lineTo(0, 12.5);
    ctx.lineTo(5.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#C9B294';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-7.2, -5.5);
    ctx.lineTo(7.2, -5.5);
    ctx.lineTo(6.4, 3.2);
    ctx.quadraticCurveTo(0, 7.6, -6.4, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(42, 32, 24, 0.34)';
    ctx.fillRect(-7.2, -5.5, 14.4, 3.2);

    ctx.fillStyle = '#2B2F36';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-7.4, -0.5);
    ctx.quadraticCurveTo(0, -2.0, 7.4, -0.5);
    ctx.lineTo(6.2, 4.6);
    ctx.quadraticCurveTo(0, 8.2, -6.2, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#2B2F36';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.8, 0.8);
    ctx.quadraticCurveTo(-11.5, 3.0, -12.6, 6.2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 212, 196, 0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-4.8, 2.2);
    ctx.quadraticCurveTo(0, 1.3, 4.8, 2.2);
    ctx.stroke();

    ctx.fillStyle = '#241C16';
    ctx.beginPath();
    ctx.moveTo(-5.6, -3.2);
    ctx.lineTo(-1.4, -2.1);
    ctx.lineTo(-5.0, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5.6, -3.2);
    ctx.lineTo(1.4, -2.1);
    ctx.lineTo(5.0, -1.5);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(0, -6.2);
    ctx.rotate(-0.06);

    var hatGrad = ctx.createLinearGradient(-15, -6, 15, 2);
    hatGrad.addColorStop(0, '#C7AC76');
    hatGrad.addColorStop(0.5, '#A98A52');
    hatGrad.addColorStop(1, '#7F6438');
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, -10.8);
    ctx.quadraticCurveTo(8.5, -3.5, 16.2, 2.0);
    ctx.quadraticCurveTo(0, 4.8, -16.2, 2.0);
    ctx.quadraticCurveTo(-8.5, -3.5, 0, -10.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(66, 48, 26, 0.42)';
    ctx.lineWidth = 0.75;
    for (var rx = -10; rx <= 10; rx += 5) {
      ctx.beginPath();
      ctx.moveTo(0, -10.0);
      ctx.lineTo(rx, 2.2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#8F3528';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-6.2, -5.2);
    ctx.quadraticCurveTo(0, -3.6, 6.2, -5.2);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  function drawSecretRealmMarker(ctx, m) {
    var sc = 1.3;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(34, 42, 38, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 16, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -20);

    ctx.fillStyle = '#9D9584';
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.rect(-16.5, 13.5, 33, 4.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#B7AFA0';
    ctx.beginPath();
    ctx.rect(-14, 10, 28, 3.8);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-9.5, 10);
    ctx.lineTo(-9.5, -5.5);
    ctx.arc(0, -5.5, 9.5, Math.PI, 0, false);
    ctx.lineTo(9.5, 10);
    ctx.closePath();

    var portalGrad = ctx.createRadialGradient(0, 0.5, 1.5, 0, 0.5, 14);
    portalGrad.addColorStop(0, '#DDF0E8');
    portalGrad.addColorStop(0.32, '#7AB3A8');
    portalGrad.addColorStop(0.68, '#366E6B');
    portalGrad.addColorStop(1, '#1B3A3D');
    ctx.fillStyle = portalGrad;
    ctx.fill();

    ctx.clip();
    ctx.strokeStyle = 'rgba(229, 245, 238, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (var s = 0; s < 26; s++) {
      var t = s / 25;
      var ang = t * Math.PI * 3.8 - 0.6;
      var r = 1.2 + t * 9.5;
      var sx = Math.cos(ang) * r * 0.85;
      var sy = 0.5 + Math.sin(ang) * r * 1.05;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 252, 248, 0.86)';
    ctx.beginPath();
    ctx.arc(0, 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    var pillarGrad = ctx.createLinearGradient(-15, 0, -9, 0);
    pillarGrad.addColorStop(0, '#8A8273');
    pillarGrad.addColorStop(0.5, '#C4BCAE');
    pillarGrad.addColorStop(1, '#7D7568');
    ctx.fillStyle = pillarGrad;
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-13.8, -8.5, 4.4, 18.8);
    ctx.strokeRect(-13.8, -8.5, 4.4, 18.8);

    ctx.fillStyle = '#ABA393';
    ctx.fillRect(9.4, -8.5, 4.4, 18.8);
    ctx.strokeRect(9.4, -8.5, 4.4, 18.8);

    ctx.strokeStyle = '#9D9584';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -5.5, 11.2, Math.PI, 0, false);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -5.5, 12.8, Math.PI, 0, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -5.5, 9.6, Math.PI, 0, false);
    ctx.stroke();

    ctx.fillStyle = '#6A655C';
    ctx.beginPath();
    ctx.moveTo(-17.2, -13.2);
    ctx.quadraticCurveTo(0, -21.2, 17.2, -13.2);
    ctx.quadraticCurveTo(0, -15.6, -17.2, -13.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7DC4B4';
    ctx.beginPath();
    ctx.arc(0, -17.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  function drawInheritanceMarker(ctx, m) {
    var sc = 1.28;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.scale(sc, sc);

    ctx.fillStyle = 'rgba(42, 36, 26, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 13.5, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -22);

    ctx.fillStyle = 'rgba(234, 226, 206, 0.92)';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#B88D36';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(62, 98, 82, 0.65)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(0, 0, 14.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(-0.14);

    var scrollGrad = ctx.createLinearGradient(-10, -11, 10, 11);
    scrollGrad.addColorStop(0, '#F5ECD4');
    scrollGrad.addColorStop(0.55, '#E4D5B2');
    scrollGrad.addColorStop(1, '#CBB88D');
    ctx.fillStyle = scrollGrad;
    ctx.strokeStyle = PALETTE.archInk;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-9.5, -10.5, 19, 21);
    ctx.strokeRect(-9.5, -10.5, 19, 21);

    ctx.strokeStyle = 'rgba(66, 52, 34, 0.65)';
    ctx.lineWidth = 1.0;
    for (var row = -6.5; row <= 4.5; row += 3.6) {
      ctx.beginPath();
      ctx.moveTo(-6.2, row);
      ctx.lineTo(row > 3 ? 1.5 : 6.2, row);
      ctx.stroke();
    }

    ctx.fillStyle = '#A83226';
    ctx.fillRect(3.2, 4.0, 4.2, 4.2);

    function drawRoller(ry) {
      ctx.fillStyle = '#5B4028';
      ctx.strokeStyle = PALETTE.archInk;
      ctx.lineWidth = 1.1;
      ctx.fillRect(-11.5, ry - 2.1, 23, 4.2);
      ctx.strokeRect(-11.5, ry - 2.1, 23, 4.2);

      ctx.fillStyle = '#D9B158';
      ctx.beginPath();
      ctx.arc(-12.2, ry, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(12.2, ry, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawRoller(-10.8);
    drawRoller(10.8);

    ctx.restore();

    ctx.save();
    ctx.translate(10.5, -10.5);
    ctx.fillStyle = '#E5BE5C';
    ctx.strokeStyle = 'rgba(92, 62, 18, 0.55)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(0, -5.0);
    ctx.quadraticCurveTo(0.8, -0.8, 5.0, 0);
    ctx.quadraticCurveTo(0.8, 0.8, 0, 5.0);
    ctx.quadraticCurveTo(-0.8, 0.8, -5.0, 0);
    ctx.quadraticCurveTo(-0.8, -0.8, 0, -5.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  function drawMarker(ctx, m) {
    if (m.type === 'event') {
      drawEventMarker(ctx, m);
    } else if (m.type === 'player') {
      drawPlayerFlagMarker(ctx, m);
    } else if (m.type === 'battle') {
      drawBattleSwordsMarker(ctx, m);
    } else if (m.type === 'bandit') {
      drawBanditMarker(ctx, m);
    } else if (m.type === 'secretRealm') {
      drawSecretRealmMarker(ctx, m);
    } else if (m.type === 'inheritance') {
      drawInheritanceMarker(ctx, m);
    } else if (m.type === 'boss') {
      drawBossMaskMarker(ctx, m);
    }
  }

  function drawMapCanvas(options) {
    var opts = options || {};
    var width = opts.width || 1400;
    var height = opts.height || 900;
    var rawCloudMargin = typeof opts.cloudMargin === 'number' && isFinite(opts.cloudMargin)
      ? opts.cloudMargin
      : 76;
    var cloudMargin = Math.max(0, Math.min(rawCloudMargin, Math.floor(Math.min(width, height) * 0.32)));
    var paperRect = {
      x: cloudMargin,
      y: cloudMargin,
      width: Math.max(160, width - cloudMargin * 2),
      height: Math.max(160, height - cloudMargin * 2),
    };

    var seed = typeof opts.seed === 'number'
      ? opts.seed
      : Math.floor(Math.random() * 0xffffffff);

    var rng = createRNG(seed);
    var noise = createNoise2D(rng);

    var hasInitialSettlements = Array.isArray(opts.settlements) && opts.settlements.length > 0;
    var initialSettlements = hasInitialSettlements
      ? normalizeSettlements(opts.settlements, width, height, !!opts.normalizedCoords, rng)
      : null;

    var offsetX = paperRect.x;
    var offsetY = paperRect.y;
    var paperW = paperRect.width;
    var paperH = paperRect.height;

    var localSettlements = initialSettlements
      ? initialSettlements.map(function (s) {
          return {
            x: clamp(s.x, offsetX + 24, offsetX + paperW - 24) - offsetX,
            y: clamp(s.y, offsetY + 24, offsetY + paperH - 24) - offsetY,
            type: s.type,
            radius: s.radius,
          };
        })
      : null;

    var terrainCanvas = createCanvas(width, height);
    var tCtx = terrainCanvas.getContext('2d');

    var localTerrain = buildTerrainGrids(paperW, paperH, rng, noise, localSettlements, opts.hasSea);
    var lakes = generateLakes(paperW, paperH, localTerrain, rng, noise, localSettlements);
    var rivers = generateRivers(paperW, paperH, localTerrain, lakes, rng, noise, localSettlements);
    var mountains = generateMountainsAndHills(paperW, paperH, localTerrain, rivers, lakes, rng, localSettlements);
    var trees = generateTrees(paperW, paperH, localTerrain, rivers, lakes, mountains, rng, localSettlements);

    var cloudEdgeStyle = opts.cloudEdgeStyle === 'overlap' ? 'overlap' : 'floating';
    var parchmentShape = cloudMargin > 0 && cloudEdgeStyle === 'floating'
      ? buildParchmentEdgePoints(paperRect, rng)
      : null;

    if (cloudMargin > 0) {
      drawCloudSeaBase(tCtx, width, height, rng, noise);
      if (cloudEdgeStyle === 'floating') {
        drawCloudSeaBackground(tCtx, width, height, paperRect, rng);
        drawParchmentShadow(tCtx, parchmentShape.globalPts);
      }
    }

    tCtx.save();
    if (parchmentShape) {
      traceParchmentPath(tCtx, parchmentShape.globalPts);
    } else {
      tCtx.beginPath();
      tCtx.rect(offsetX, offsetY, paperW, paperH);
    }
    tCtx.clip();
    tCtx.translate(offsetX, offsetY);

    drawBaseTerrainAndPaper(tCtx, paperW, paperH, localTerrain, rng, noise);
    drawLakes(tCtx, lakes);
    drawRivers(tCtx, rivers);

    for (var m = 0; m < mountains.length; m++) {
      if (mountains[m].kind === 'hill') {
        drawRollingHill(tCtx, mountains[m]);
      } else {
        drawMountainPeak(tCtx, mountains[m]);
      }
    }

    for (var tr = 0; tr < trees.length; tr++) {
      drawTree(tCtx, trees[tr]);
    }

    if (cloudMargin === 0) {
      drawScrollBorder(tCtx, paperW, paperH);
    } else if (parchmentShape) {
      drawAncientParchmentRim(tCtx, parchmentShape.localPts, paperW, paperH, rng);
    }
    tCtx.restore();

    if (cloudMargin > 0 && cloudEdgeStyle === 'overlap') {
      drawCloudSeaFrame(tCtx, width, height, paperRect, rng);
    }

    // Dịch toàn bộ hình học địa hình sang hệ tọa độ canvas tổng [0..width, 0..height]
    if (offsetX !== 0 || offsetY !== 0) {
      for (var li = 0; li < lakes.length; li++) {
        lakes[li].x += offsetX;
        lakes[li].y += offsetY;
        var lpts = lakes[li].points;
        for (var lpi = 0; lpi < lpts.length; lpi++) {
          lpts[lpi].x += offsetX;
          lpts[lpi].y += offsetY;
        }
      }
      for (var ri = 0; ri < rivers.length; ri++) {
        var rpts = rivers[ri].points;
        for (var rpi = 0; rpi < rpts.length; rpi++) {
          rpts[rpi].x += offsetX;
          rpts[rpi].y += offsetY;
        }
      }
      for (var mi2 = 0; mi2 < mountains.length; mi2++) {
        mountains[mi2].x += offsetX;
        mountains[mi2].y += offsetY;
      }
    }

    var terrain = {
      scale: localTerrain.scale,
      gw: localTerrain.gw,
      gh: localTerrain.gh,
      elevation: localTerrain.elevation,
      moisture: localTerrain.moisture,
      coldness: localTerrain.coldness,
      mountainSpines: localTerrain.mountainSpines,
      seaArchetype: localTerrain.seaArchetype,
      seaThreshold: localTerrain.seaThreshold,
      sampleElevation: function (x, y) {
        return localTerrain.sampleElevation(x - offsetX, y - offsetY);
      },
      sampleMoisture: function (x, y) {
        return localTerrain.sampleMoisture(x - offsetX, y - offsetY);
      },
      sampleColdness: function (x, y) {
        return localTerrain.sampleColdness(x - offsetX, y - offsetY);
      },
      isWater: function (x, y) {
        return localTerrain.isWater(x - offsetX, y - offsetY);
      },
    };

    var dynamicCanvas = createCanvas(width, height);
    var dCtx = dynamicCanvas.getContext('2d');

    var playerCanvas = createCanvas(width, height);
    var pCtx = playerCanvas.getContext('2d');

    var outputCanvas = createCanvas(width, height);
    var outCtx = outputCanvas.getContext('2d');

    var currentZoom = typeof opts.zoom === 'number' && isFinite(opts.zoom) && opts.zoom > 0
      ? opts.zoom
      : 1;
    var viewW = Math.max(1, Math.round(width * currentZoom));
    var viewH = Math.max(1, Math.round(height * currentZoom));

    dynamicCanvas.width = viewW;
    dynamicCanvas.height = viewH;
    playerCanvas.width = viewW;
    playerCanvas.height = viewH;
    outputCanvas.width = viewW;
    outputCanvas.height = viewH;

    var mapData = {
      width: width,
      height: height,
      viewWidth: viewW,
      viewHeight: viewH,
      zoom: currentZoom,
      seed: seed,
      cloudMargin: cloudMargin,
      cloudEdgeStyle: cloudEdgeStyle,
      paperRect: paperRect,
      seaArchetype: terrain.seaArchetype,
      hasSea: terrain.seaArchetype !== 'landlocked',
      rivers: rivers,
      lakes: lakes,
      settlements: [],
      markers: [],
      playerPosition: null,
      roads: [],
      bridges: [],
    };

    function composite() {
      outCtx.clearRect(0, 0, viewW, viewH);
      outCtx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in outCtx) {
        outCtx.imageSmoothingQuality = 'high';
      }
      outCtx.drawImage(terrainCanvas, 0, 0, viewW, viewH);
      outCtx.drawImage(dynamicCanvas, 0, 0, viewW, viewH);
      outCtx.drawImage(playerCanvas, 0, 0, viewW, viewH);
    }

    function renderPlayerLayer() {
      pCtx.clearRect(0, 0, viewW, viewH);
      if (mapData.playerPosition) {
        drawPlayerFlagMarker(pCtx, {
          x: mapData.playerPosition.x * currentZoom,
          y: mapData.playerPosition.y * currentZoom,
          scale: 1,
        });
      }
    }

    function renderDynamicLayer() {
      dCtx.clearRect(0, 0, viewW, viewH);

      dCtx.save();
      dCtx.scale(currentZoom, currentZoom);
      drawRoads(dCtx, mapData.roads);
      drawBridges(dCtx, mapData.bridges);
      dCtx.restore();

      var sortedSettlements = mapData.settlements.slice().sort(function (a, b) {
        return a.y - b.y;
      });
      var sortedMarkers = mapData.markers.slice().sort(function (a, b) {
        return a.y - b.y;
      });

      for (var i = 0; i < sortedSettlements.length; i++) {
        var s = sortedSettlements[i];
        drawSettlement(dCtx, {
          x: s.x * currentZoom,
          y: s.y * currentZoom,
          type: s.type,
          radius: s.radius,
          seed: s.seed,
        });
      }
      for (var mi = 0; mi < sortedMarkers.length; mi++) {
        var mk = sortedMarkers[mi];
        drawMarker(dCtx, {
          x: mk.x * currentZoom,
          y: mk.y * currentZoom,
          type: mk.type,
          scale: mk.scale,
        });
      }
    }

    function setZoom(nextZoom) {
      if (typeof nextZoom !== 'number' || !isFinite(nextZoom) || nextZoom <= 0) {
        return { zoom: currentZoom, width: viewW, height: viewH };
      }
      if (Math.abs(nextZoom - currentZoom) < 0.0001) {
        return { zoom: currentZoom, width: viewW, height: viewH };
      }

      currentZoom = nextZoom;
      viewW = Math.max(1, Math.round(width * currentZoom));
      viewH = Math.max(1, Math.round(height * currentZoom));

      dynamicCanvas.width = viewW;
      dynamicCanvas.height = viewH;
      playerCanvas.width = viewW;
      playerCanvas.height = viewH;
      outputCanvas.width = viewW;
      outputCanvas.height = viewH;

      mapData.zoom = currentZoom;
      mapData.viewWidth = viewW;
      mapData.viewHeight = viewH;

      renderDynamicLayer();
      renderPlayerLayer();
      composite();

      return { zoom: currentZoom, width: viewW, height: viewH };
    }

    function getZoom() {
      return currentZoom;
    }

    function updatePlayerLayer(position, normalizedCoords) {
      var resolved = normalizePlayerPosition(position, width, height, normalizedCoords);
      mapData.playerPosition = resolved;
      renderPlayerLayer();
      composite();
      return resolved;
    }

    function generateRandomSettlements(count) {
      return autoGenerateSettlements(
        width,
        height,
        terrain,
        rivers,
        lakes,
        mountains,
        createRNG(Math.floor(Math.random() * 0xffffffff)),
        count,
        paperRect
      );
    }

    function generateRandomMarkers(forSettlements) {
      var refSettlements = Array.isArray(forSettlements) ? forSettlements : mapData.settlements;
      return autoGenerateMarkers(
        width,
        height,
        terrain,
        rivers,
        lakes,
        refSettlements,
        createRNG(Math.floor(Math.random() * 0xffffffff)),
        paperRect
      );
    }

    function updateDynamicLayer(arg1, arg2, arg3, arg4) {
      var settlementsInput = null;
      var connectionsInput = null;
      var normCoords = false;
      var markersInput;

      if (arg1 && !Array.isArray(arg1) && typeof arg1 === 'object') {
        settlementsInput = arg1.settlements;
        connectionsInput = arg1.connections;
        normCoords = !!arg1.normalizedCoords;
        markersInput = arg1.markers;
      } else {
        settlementsInput = arg1;
        connectionsInput = arg2;
        normCoords = !!arg3;
        markersInput = arg4;
      }

      var resolvedSettlements = Array.isArray(settlementsInput)
        ? normalizeSettlements(settlementsInput, width, height, normCoords, rng)
        : autoGenerateSettlements(
            width,
            height,
            terrain,
            rivers,
            lakes,
            mountains,
            createRNG(Math.floor(Math.random() * 0xffffffff)),
            undefined,
            paperRect
          );

      var resolvedMarkers;
      if (Array.isArray(markersInput)) {
        resolvedMarkers = normalizeMarkers(markersInput, width, height, normCoords);
      } else if (markersInput === 'auto') {
        resolvedMarkers = autoGenerateMarkers(
          width,
          height,
          terrain,
          rivers,
          lakes,
          resolvedSettlements,
          createRNG(Math.floor(Math.random() * 0xffffffff)),
          paperRect
        );
      } else {
        resolvedMarkers = mapData.markers.slice();
      }

      var dynamicMarkers = [];
      var playerMarkerFromArray = null;
      for (var k = 0; k < resolvedMarkers.length; k++) {
        if (resolvedMarkers[k].type === 'player') {
          playerMarkerFromArray = resolvedMarkers[k];
        } else {
          dynamicMarkers.push(resolvedMarkers[k]);
        }
      }

      var pairs = buildConnections(resolvedSettlements, connectionsInput);
      var roads = pairs.map(function (pair) {
        return buildRoadCurve(resolvedSettlements[pair[0]], resolvedSettlements[pair[1]]);
      });
      var bridges = findBridges(roads, rivers);

      mapData.settlements = resolvedSettlements;
      mapData.markers = dynamicMarkers;
      mapData.roads = roads;
      mapData.bridges = bridges;

      renderDynamicLayer();

      if (playerMarkerFromArray) {
        updatePlayerLayer({ x: playerMarkerFromArray.x, y: playerMarkerFromArray.y }, false);
      } else {
        composite();
      }

      return mapData;
    }

    var hasInitialPlayerPos = opts.playerPosition !== undefined && opts.playerPosition !== null;
    var initialMarkersInput;
    if (Array.isArray(opts.markers)) {
      initialMarkersInput = normalizeMarkers(opts.markers, width, height, !!opts.normalizedCoords);
    } else if ((!hasInitialSettlements && !hasInitialPlayerPos) || opts.autoMarkers === true) {
      initialMarkersInput = 'auto';
    } else {
      initialMarkersInput = [];
    }

    updateDynamicLayer({
      settlements: initialSettlements || undefined,
      connections: opts.connections,
      markers: initialMarkersInput,
      normalizedCoords: false,
    });

    if (opts.playerPosition !== undefined) {
      updatePlayerLayer(opts.playerPosition, !!opts.normalizedCoords);
    }

    outputCanvas.layers = {
      terrain: terrainCanvas,
      dynamic: dynamicCanvas,
      player: playerCanvas,
    };
    outputCanvas.mapData = mapData;
    outputCanvas.setZoom = setZoom;
    outputCanvas.getZoom = getZoom;
    outputCanvas.updateDynamicLayer = updateDynamicLayer;
    outputCanvas.updatePlayerLayer = updatePlayerLayer;
    outputCanvas.generateRandomSettlements = generateRandomSettlements;
    outputCanvas.generateRandomMarkers = generateRandomMarkers;

    return outputCanvas;
  }

  var TERRITORY_PALETTE = [
    { fill: '#5F7A61', edge: '#3F5440', swatch: '#7A967C', name: 'rêu ngọc' },
    { fill: '#9C624A', edge: '#6B3E2C', swatch: '#B37A62', name: 'đất son' },
    { fill: '#576C80', edge: '#384A5B', swatch: '#73899E', name: 'chàm xám' },
    { fill: '#9D8346', edge: '#6B572A', swatch: '#B89D5F', name: 'vàng rơm' },
    { fill: '#75607A', edge: '#4E3D52', swatch: '#927B96', name: 'tím khói' },
    { fill: '#4E7A78', edge: '#315250', swatch: '#6A9795', name: 'thanh lục' },
    { fill: '#8B6854', edge: '#5E4435', swatch: '#A6836E', name: 'nâu gốm' },
    { fill: '#6D7A52', edge: '#495234', swatch: '#89966D', name: 'cỏ úa' },
  ];

  function hashStringToSeed(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createSmoothNoise2D(seed) {
    var rng = createRNG(seed);
    var p = new Uint8Array(512);
    var perm = new Uint8Array(256);
    for (var i = 0; i < 256; i++) perm[i] = i;
    for (var j = 255; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = perm[j];
      perm[j] = perm[k];
      perm[k] = tmp;
    }
    for (var n = 0; n < 512; n++) p[n] = perm[n & 255];

    function fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
      return a + (b - a) * t;
    }

    function val(ix, iy) {
      return p[(p[ix & 255] + (iy & 255)) & 255] / 255;
    }

    return function (x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = x - ix;
      var fy = y - iy;
      var u = fade(fx);
      var v = fade(fy);
      var n00 = val(ix, iy);
      var n10 = val(ix + 1, iy);
      var n01 = val(ix, iy + 1);
      var n11 = val(ix + 1, iy + 1);
      return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v) * 2 - 1;
    };
  }

  function hexToRgb(hex) {
    var clean = hex.replace('#', '');
    var n = parseInt(clean, 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255,
    };
  }

  function shuffleInPlace(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function extractGroupData(jsonData, groupIndex) {
    if (!jsonData || !Array.isArray(jsonData.groups)) {
      throw new Error('Dữ liệu story.json không hợp lệ: thiếu mảng groups.');
    }

    var idx = typeof groupIndex === 'number' ? groupIndex : 0;
    var group = jsonData.groups[idx];
    if (!group) {
      throw new Error('Không tìm thấy group tại groupIndex = ' + idx);
    }

    var allEvents = Array.isArray(jsonData.events) ? jsonData.events : [];
    var groupEvents = allEvents.filter(function (ev) {
      return ev && ev.group === group.group;
    });

    var allSecretRealms = Array.isArray(jsonData.secretRealms) ? jsonData.secretRealms : [];
    var groupSecretRealms = allSecretRealms.filter(function (sr) {
      return sr && sr.group === group.group;
    });

    var allInheritances = Array.isArray(jsonData.inheritances) ? jsonData.inheritances : [];
    var groupInheritances = allInheritances.filter(function (ih) {
      return ih && ih.group === group.group;
    });

    var locationsById = {};
    var allLocations = Array.isArray(jsonData.locations) ? jsonData.locations : [];
    for (var i = 0; i < allLocations.length; i++) {
      var loc = allLocations[i];
      if (loc && loc.id) {
        locationsById[loc.id] = loc;
      }
    }

    var locationMap = {};
    var groupLocations = [];
    for (var j = 0; j < allLocations.length; j++) {
      var gl = allLocations[j];
      if (gl && gl.group === group.group && gl.id && !locationMap[gl.id]) {
        locationMap[gl.id] = gl;
        groupLocations.push(gl);
      }
    }

    for (var e = 0; e < groupEvents.length; e++) {
      var evLocId = groupEvents[e].locationId;
      if (evLocId && !locationMap[evLocId]) {
        var fallbackLoc = locationsById[evLocId] || {
          id: evLocId,
          name: evLocId.replace(/^loc\./, '').replace(/-/g, ' '),
          group: group.group,
          mentions: 0,
        };
        locationMap[evLocId] = fallbackLoc;
        groupLocations.push(fallbackLoc);
      }
    }

    if (groupLocations.length === 0) {
      var defaultLoc = {
        id: 'loc.group-' + group.group,
        name: group.name || ('Khu vực ' + group.group),
        group: group.group,
        mentions: groupEvents.length,
      };
      groupLocations.push(defaultLoc);
      locationMap[defaultLoc.id] = defaultLoc;
    }

    return {
      group: group,
      events: groupEvents,
      locations: groupLocations,
      secretRealms: groupSecretRealms,
      inheritances: groupInheritances,
      locationsById: locationsById,
    };
  }

  function mapEventToVisual(ev, group) {
    var kind = (ev.kind || '').toLowerCase();
    var isGroupBoss = group && group.bossEventId && ev.eventId === group.bossEventId;

    if (kind === 'boss' || isGroupBoss) {
      return {
        category: 'marker',
        markerType: 'boss',
        visualType: 'boss',
        scale: 1.0,
        hitRadius: 36,
        label: 'Boss khu vực',
      };
    }

    if (kind === 'battle') {
      return {
        category: 'marker',
        markerType: 'battle',
        visualType: 'battle',
        scale: 1.0,
        hitRadius: 34,
        label: 'Giao chiến',
      };
    }

    if (kind === 'dungeon') {
      return {
        category: 'settlement',
        settlementType: 'sect',
        visualType: 'dungeon',
        radius: 30,
        hitRadius: 32,
        label: 'Bí cảnh / Thành trì',
      };
    }

    return {
      category: 'marker',
      markerType: 'event',
      visualType: 'event',
      scale: 1.0,
      hitRadius: 26,
      label: 'Sự kiện',
    };
  }

  function buildEntries(events, secretRealms, inheritances, locations) {
    var secretByEventId = {};
    var matchedSecretIds = {};
    for (var s = 0; s < secretRealms.length; s++) {
      if (secretRealms[s] && secretRealms[s].eventId) {
        secretByEventId[secretRealms[s].eventId] = secretRealms[s];
      }
    }

    var inheritByEventId = {};
    var matchedInheritIds = {};
    for (var h = 0; h < inheritances.length; h++) {
      if (inheritances[h] && inheritances[h].eventId) {
        inheritByEventId[inheritances[h].eventId] = inheritances[h];
      }
    }

    var defaultLocId = locations[0].id;
    var entries = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      var linkedSecret = ev.eventId ? secretByEventId[ev.eventId] || null : null;
      var linkedInherit = ev.eventId ? inheritByEventId[ev.eventId] || null : null;
      if (linkedSecret && linkedSecret.id) matchedSecretIds[linkedSecret.id] = true;
      if (linkedInherit && linkedInherit.id) matchedInheritIds[linkedInherit.id] = true;

      entries.push({
        event: ev,
        locationId: ev.locationId || defaultLocId,
        secretRealm: linkedSecret,
        inheritance: linkedInherit,
      });
    }

    for (var sr = 0; sr < secretRealms.length; sr++) {
      var remSr = secretRealms[sr];
      if (remSr && (!remSr.id || !matchedSecretIds[remSr.id])) {
        entries.push({
          event: {
            eventId: remSr.eventId || remSr.id,
            group: remSr.group,
            kind: 'secretRealm',
            locationId: remSr.locationId || defaultLocId,
            text: remSr.description || remSr.name || '',
          },
          locationId: remSr.locationId || defaultLocId,
          secretRealm: remSr,
          inheritance: null,
        });
      }
    }

    for (var ih = 0; ih < inheritances.length; ih++) {
      var remIh = inheritances[ih];
      if (remIh && (!remIh.id || !matchedInheritIds[remIh.id])) {
        entries.push({
          event: {
            eventId: remIh.eventId || remIh.id,
            group: remIh.group,
            kind: 'inheritance',
            locationId: remIh.locationId || defaultLocId,
            text: remIh.description || remIh.name || '',
          },
          locationId: remIh.locationId || defaultLocId,
          secretRealm: null,
          inheritance: remIh,
        });
      }
    }

    return entries;
  }

  function distributePositionsEvenly(count, mapCanvas, rng) {
    if (count <= 0) return [];

    var md = mapCanvas.mapData;
    var width = md.width;
    var height = md.height;
    var pr = md.paperRect || { x: 0, y: 0, width: width, height: height };
    var lakes = md.lakes || [];
    var rivers = md.rivers || [];

    var marginX = Math.max(36, pr.width * 0.09);
    var marginY = Math.max(38, pr.height * 0.11);
    var boundLeft = pr.x + marginX;
    var boundTop = pr.y + marginY;
    var usableW = Math.max(80, pr.width - marginX * 2);
    var usableH = Math.max(80, pr.height - marginY * 2);

    var aspect = usableW / usableH;
    var cols = Math.max(2, Math.ceil(Math.sqrt(count * aspect)));
    var rows = Math.max(2, Math.ceil(count / cols));

    var cellW = usableW / cols;
    var cellH = usableH / rows;

    var cells = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        cells.push({ r: r, c: c });
      }
    }
    shuffleInPlace(cells, rng);

    var targetSpacing = Math.sqrt((usableW * usableH) / Math.max(1, count)) * 0.56;
    var placed = [];

    function isDryAndClear(x, y) {
      if (isPointInLake(x, y, lakes, 22)) return false;
      if (minDistanceToRivers(x, y, rivers) < 18) return false;
      return true;
    }

    function minDistToPlaced(x, y) {
      var best = Infinity;
      for (var i = 0; i < placed.length; i++) {
        var d = dist(x, y, placed[i].x, placed[i].y);
        if (d < best) best = d;
      }
      return best;
    }

    for (var idx = 0; idx < count; idx++) {
      var cell = cells[idx % cells.length];
      var baseX = boundLeft + cell.c * cellW;
      var baseY = boundTop + cell.r * cellH;

      var bestPt = null;
      var bestScore = -Infinity;

      for (var tries = 0; tries < 24; tries++) {
        var padX = cellW * 0.14;
        var padY = cellH * 0.14;
        var cx = tries < 18
          ? baseX + padX + rng() * Math.max(10, cellW - padX * 2)
          : boundLeft + rng() * usableW;
        var cy = tries < 18
          ? baseY + padY + rng() * Math.max(10, cellH - padY * 2)
          : boundTop + rng() * usableH;

        cx = clamp(cx, boundLeft, boundLeft + usableW);
        cy = clamp(cy, boundTop, boundTop + usableH);

        var dPlaced = minDistToPlaced(cx, cy);
        var clear = isDryAndClear(cx, cy);

        var score = (clear ? 1000 : 0) + Math.min(dPlaced, targetSpacing * 1.6);
        if (score > bestScore) {
          bestScore = score;
          bestPt = { x: cx, y: cy };
        }

        if (clear && dPlaced >= targetSpacing) {
          break;
        }
      }

      placed.push(bestPt || { x: baseX + cellW * 0.5, y: baseY + cellH * 0.5 });
    }

    return placed;
  }

  function addEventsToCanvasMap(mapCanvas, events, options) {
    if (!mapCanvas || typeof mapCanvas.updateDynamicLayer !== 'function') {
      throw new Error('mapCanvas không hợp lệ: cần canvas được tạo từ drawMapCanvas (v1).');
    }

    var opts = options || {};
    var list = Array.isArray(events) ? events : [];
    var secretRealms = Array.isArray(opts.secretRealms) ? opts.secretRealms : [];
    var inheritances = Array.isArray(opts.inheritances) ? opts.inheritances : [];
    var group = opts.group || null;
    var locationsById = opts.locationsById || {};
    var seed = typeof opts.seed === 'number'
      ? opts.seed
      : (mapCanvas.mapData && typeof mapCanvas.mapData.seed === 'number' ? mapCanvas.mapData.seed : 42);

    var secretByEventId = {};
    var matchedSecretIds = {};
    for (var sIdx = 0; sIdx < secretRealms.length; sIdx++) {
      var srItem = secretRealms[sIdx];
      if (srItem && srItem.eventId) {
        secretByEventId[srItem.eventId] = srItem;
      }
    }

    var inheritByEventId = {};
    var matchedInheritIds = {};
    for (var hIdx = 0; hIdx < inheritances.length; hIdx++) {
      var ihItem = inheritances[hIdx];
      if (ihItem && ihItem.eventId) {
        inheritByEventId[ihItem.eventId] = ihItem;
      }
    }

    var entries = [];
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      var linkedSecret = ev.eventId ? secretByEventId[ev.eventId] || null : null;
      var linkedInherit = ev.eventId ? inheritByEventId[ev.eventId] || null : null;
      if (linkedSecret && linkedSecret.id) matchedSecretIds[linkedSecret.id] = true;
      if (linkedInherit && linkedInherit.id) matchedInheritIds[linkedInherit.id] = true;
      entries.push({
        event: ev,
        secretRealm: linkedSecret,
        inheritance: linkedInherit,
      });
    }

    for (var srRem = 0; srRem < secretRealms.length; srRem++) {
      var remSr = secretRealms[srRem];
      if (remSr && (!remSr.id || !matchedSecretIds[remSr.id])) {
        entries.push({
          event: {
            eventId: remSr.eventId || remSr.id,
            group: remSr.group,
            kind: 'secretRealm',
            text: remSr.description || remSr.name || '',
          },
          secretRealm: remSr,
          inheritance: null,
        });
      }
    }

    for (var ihRem = 0; ihRem < inheritances.length; ihRem++) {
      var remIh = inheritances[ihRem];
      if (remIh && (!remIh.id || !matchedInheritIds[remIh.id])) {
        entries.push({
          event: {
            eventId: remIh.eventId || remIh.id,
            group: remIh.group,
            kind: 'inheritance',
            text: remIh.description || remIh.name || '',
          },
          secretRealm: null,
          inheritance: remIh,
        });
      }
    }

    var rng = createRNG((seed ^ 0x9e3779b9) >>> 0);
    var positions = distributePositionsEvenly(entries.length, mapCanvas, rng);

    var settlements = [];
    var markers = [];
    var eventNodes = [];

    for (var idx = 0; idx < entries.length; idx++) {
      var entry = entries[idx];
      var itemEv = entry.event;
      var pos = positions[idx];
      var vis;

      if (entry.secretRealm) {
        vis = {
          category: 'marker',
          markerType: 'secretRealm',
          visualType: 'secretRealm',
          scale: 1.0,
          hitRadius: 36,
          label: 'Bí cảnh: ' + (entry.secretRealm.name || 'Không rõ'),
        };
      } else if (entry.inheritance) {
        vis = {
          category: 'marker',
          markerType: 'inheritance',
          visualType: 'inheritance',
          scale: 1.0,
          hitRadius: 34,
          label: 'Truyền thừa: ' + (entry.inheritance.name || 'Không rõ'),
        };
      } else {
        vis = mapEventToVisual(itemEv, group);
      }

      var locInfo = itemEv.locationId ? locationsById[itemEv.locationId] || null : null;

      if (vis.category === 'settlement') {
        settlements.push({
          x: pos.x,
          y: pos.y,
          type: vis.settlementType,
          radius: vis.radius,
        });
      } else {
        markers.push({
          x: pos.x,
          y: pos.y,
          type: vis.markerType,
          scale: vis.scale,
        });
      }

      var isTallIcon =
        vis.markerType === 'battle' ||
        vis.markerType === 'boss' ||
        vis.markerType === 'secretRealm' ||
        vis.markerType === 'inheritance' ||
        vis.markerType === 'bandit';
      var hitY = vis.category === 'settlement'
        ? pos.y - 4
        : (isTallIcon ? pos.y - 28 : pos.y - 20);

      eventNodes.push({
        index: idx,
        x: pos.x,
        y: pos.y,
        hitY: hitY,
        hitRadius: vis.hitRadius,
        visualType: vis.visualType,
        visualLabel: vis.label,
        event: itemEv,
        secretRealm: entry.secretRealm,
        inheritance: entry.inheritance,
        location: locInfo,
      });
    }

    mapCanvas.updateDynamicLayer({
      settlements: settlements,
      markers: markers,
    });

    mapCanvas.mapData.eventNodes = eventNodes;
    return eventNodes;
  }

  function buildTerritoryPartition(width, height, locations, entries, seed, paperRect) {
    var rng = createRNG((seed ^ 0x51f15e1d) >>> 0);
    var noiseX = createSmoothNoise2D((seed ^ 0x1337beef) >>> 0);
    var noiseY = createSmoothNoise2D((seed ^ 0x7a2c4b91) >>> 0);

    var pr = paperRect || { x: 0, y: 0, width: width, height: height };
    var inset = pr.x > 0 || pr.y > 0 ? 16 : 18;
    var padLeft = pr.x + inset;
    var padTop = pr.y + inset;
    var usableW = pr.width - inset * 2;
    var usableH = pr.height - inset * 2;

    var cellSize = 8;
    var cols = Math.ceil(usableW / cellSize);
    var rows = Math.ceil(usableH / cellSize);
    var totalCells = cols * rows;

    var countById = {};
    for (var ei = 0; ei < entries.length; ei++) {
      var lid = entries[ei].locationId;
      countById[lid] = (countById[lid] || 0) + 1;
    }

    var sortedLocs = locations.slice().sort(function (a, b) {
      var ca = countById[a.id] || 0;
      var cb = countById[b.id] || 0;
      if (cb !== ca) return cb - ca;
      var ma = a.mentions || 0;
      var mb = b.mentions || 0;
      if (mb !== ma) return mb - ma;
      return a.id.localeCompare(b.id);
    });

    var totalWeight = 0;
    var territories = sortedLocs.map(function (loc, idx) {
      var evCount = countById[loc.id] || 0;
      var weight = evCount > 0 ? Math.max(1, evCount) : 0.65;
      totalWeight += weight;
      return {
        index: idx,
        id: loc.id,
        name: loc.name || loc.id,
        anchor: loc.anchor || loc.name || loc.id,
        mentions: loc.mentions || 0,
        eventCount: evCount,
        isEmpty: evCount === 0,
        weight: weight,
        targetRatio: 0,
        areaRatio: 0,
        color: TERRITORY_PALETTE[idx % TERRITORY_PALETTE.length],
        seedX: 0,
        seedY: 0,
        bias: 0,
        centroidX: 0,
        centroidY: 0,
        cellCount: 0,
      };
    });

    var tCount = territories.length;
    for (var ti = 0; ti < tCount; ti++) {
      territories[ti].targetRatio = territories[ti].weight / totalWeight;
    }

    var baseAngle = rng() * Math.PI * 2;
    for (var si = 0; si < tCount; si++) {
      var tr = territories[si];
      if (tCount === 1) {
        tr.seedX = padLeft + usableW * 0.5;
        tr.seedY = padTop + usableH * 0.5;
      } else if (si === 0 && tr.targetRatio >= 0.48) {

        var centerShiftA = baseAngle + (rng() - 0.5) * 0.8;
        tr.seedX = padLeft + usableW * (0.5 + Math.cos(centerShiftA) * 0.14);
        tr.seedY = padTop + usableH * (0.5 + Math.sin(centerShiftA) * 0.12);
      } else {
        var angle = baseAngle + (si / tCount) * Math.PI * 2 + (rng() - 0.5) * 0.45;
        var radX = usableW * (0.28 + rng() * 0.11);
        var radY = usableH * (0.28 + rng() * 0.11);
        tr.seedX = clamp(padLeft + usableW * 0.5 + Math.cos(angle) * radX, padLeft + 100, padLeft + usableW - 100);
        tr.seedY = clamp(padTop + usableH * 0.5 + Math.sin(angle) * radY, padTop + 90, padTop + usableH - 90);
      }
    }

    var warpedX = new Float32Array(totalCells);
    var warpedY = new Float32Array(totalCells);
    var warpAmp = 44;
    for (var r = 0; r < rows; r++) {
      var py = padTop + (r + 0.5) * cellSize;
      for (var c = 0; c < cols; c++) {
        var px = padLeft + (c + 0.5) * cellSize;
        var nx = px / 290;
        var ny = py / 290;
        var wx = px + (noiseX(nx, ny) * 0.72 + noiseX(nx * 2.1 + 7.3, ny * 2.1 - 3.1) * 0.28) * warpAmp;
        var wy = py + (noiseY(nx + 4.2, ny + 9.7) * 0.72 + noiseY(nx * 2.1 - 5.4, ny * 2.1 + 2.8) * 0.28) * warpAmp;
        var flat = r * cols + c;
        warpedX[flat] = wx;
        warpedY[flat] = wy;
      }
    }

    var owners = new Int16Array(totalCells);

    function assignCells() {
      for (var t = 0; t < tCount; t++) {
        territories[t].cellCount = 0;
        territories[t].centroidX = 0;
        territories[t].centroidY = 0;
      }

      for (var r2 = 0; r2 < rows; r2++) {
        var py2 = padTop + (r2 + 0.5) * cellSize;
        for (var c2 = 0; c2 < cols; c2++) {
          var px2 = padLeft + (c2 + 0.5) * cellSize;
          var flat2 = r2 * cols + c2;
          var wx2 = warpedX[flat2];
          var wy2 = warpedY[flat2];

          var bestIdx = 0;
          var bestScore = Infinity;
          for (var t2 = 0; t2 < tCount; t2++) {
            var tt = territories[t2];
            var dx = wx2 - tt.seedX;
            var dy = wy2 - tt.seedY;
            var score = dx * dx + dy * dy - tt.bias;
            if (score < bestScore) {
              bestScore = score;
              bestIdx = t2;
            }
          }

          owners[flat2] = bestIdx;
          var chosen = territories[bestIdx];
          chosen.cellCount++;
          chosen.centroidX += px2;
          chosen.centroidY += py2;
        }
      }

      for (var t3 = 0; t3 < tCount; t3++) {
        var tc = territories[t3];
        if (tc.cellCount > 0) {
          tc.centroidX /= tc.cellCount;
          tc.centroidY /= tc.cellCount;
          tc.areaRatio = tc.cellCount / totalCells;
        } else {
          tc.centroidX = tc.seedX;
          tc.centroidY = tc.seedY;
          tc.areaRatio = 0;
        }
      }
    }

    if (tCount === 1) {
      assignCells();
    } else {
      var areaScale = usableW * usableH;
      var maxBias = areaScale * 0.48;
      for (var iter = 0; iter < 18; iter++) {
        assignCells();

        if (iter < 6) {
          for (var li = 0; li < tCount; li++) {
            var tl = territories[li];
            if (tl.cellCount > 0) {
              tl.seedX = clamp(tl.seedX + (tl.centroidX - tl.seedX) * 0.35, padLeft + 70, padLeft + usableW - 70);
              tl.seedY = clamp(tl.seedY + (tl.centroidY - tl.seedY) * 0.35, padTop + 64, padTop + usableH - 64);
            }
          }
        }

        var gain = (areaScale / tCount) * (iter < 10 ? 1.15 : 0.68);
        var avgBias = 0;
        for (var bi = 0; bi < tCount; bi++) {
          var tb = territories[bi];
          var err = tb.targetRatio - tb.areaRatio;
          var step = clamp(err * gain, -areaScale * 0.08, areaScale * 0.08);
          tb.bias = clamp(tb.bias + step, -maxBias, maxBias);
          avgBias += tb.bias;
        }
        avgBias /= tCount;
        for (var nb = 0; nb < tCount; nb++) {
          territories[nb].bias -= avgBias;
        }
      }
      assignCells();
    }

    var borderDist = new Int16Array(totalCells);
    var INF = 9999;
    for (var dr = 0; dr < rows; dr++) {
      for (var dc = 0; dc < cols; dc++) {
        var idxD = dr * cols + dc;
        var me = owners[idxD];
        var isEdge =
          dr === 0 ||
          dr === rows - 1 ||
          dc === 0 ||
          dc === cols - 1 ||
          owners[idxD - 1] !== me ||
          owners[idxD + 1] !== me ||
          owners[idxD - cols] !== me ||
          owners[idxD + cols] !== me;
        borderDist[idxD] = isEdge ? 0 : INF;
      }
    }

    for (var fr = 1; fr < rows - 1; fr++) {
      for (var fc = 1; fc < cols - 1; fc++) {
        var fi = fr * cols + fc;
        var fm = owners[fi];
        var bestF = borderDist[fi];
        if (owners[fi - 1] === fm) bestF = Math.min(bestF, borderDist[fi - 1] + 1);
        if (owners[fi - cols] === fm) bestF = Math.min(bestF, borderDist[fi - cols] + 1);
        borderDist[fi] = bestF;
      }
    }
    for (var br = rows - 2; br >= 1; br--) {
      for (var bc = cols - 2; bc >= 1; bc--) {
        var bi2 = br * cols + bc;
        var bm = owners[bi2];
        var bestB = borderDist[bi2];
        if (owners[bi2 + 1] === bm) bestB = Math.min(bestB, borderDist[bi2 + 1] + 1);
        if (owners[bi2 + cols] === bm) bestB = Math.min(bestB, borderDist[bi2 + cols] + 1);
        borderDist[bi2] = bestB;
      }
    }

    function getTerritoryAt(x, y) {
      var c = Math.floor((x - padLeft) / cellSize);
      var r = Math.floor((y - padTop) / cellSize);
      if (c < 0 || c >= cols || r < 0 || r >= rows) return null;
      var ownerIdx = owners[r * cols + c];
      return territories[ownerIdx] || null;
    }

    function getTerritoryIndexAt(x, y) {
      var c = Math.floor((x - padLeft) / cellSize);
      var r = Math.floor((y - padTop) / cellSize);
      if (c < 0 || c >= cols || r < 0 || r >= rows) return -1;
      return owners[r * cols + c];
    }

    return {
      territories: territories,
      owners: owners,
      borderDist: borderDist,
      cols: cols,
      rows: rows,
      cellSize: cellSize,
      padLeft: padLeft,
      padTop: padTop,
      usableW: usableW,
      usableH: usableH,
      getTerritoryAt: getTerritoryAt,
      getTerritoryIndexAt: getTerritoryIndexAt,
    };
  }

  function renderTerritoriesLayer(territoriesCanvas, partition, viewW, viewH, currentZoom) {
    territoriesCanvas.width = viewW;
    territoriesCanvas.height = viewH;
    var ctx = territoriesCanvas.getContext('2d');
    ctx.clearRect(0, 0, viewW, viewH);

    if (!partition) return;

    var cols = partition.cols;
    var rows = partition.rows;
    var owners = partition.owners;
    var territories = partition.territories;

    var washCanvas = createCanvas(cols, rows);
    var wCtx = washCanvas.getContext('2d');
    var img = wCtx.createImageData(cols, rows);
    var data = img.data;
    var rgbList = territories.map(function (t) {
      return hexToRgb(t.color.fill);
    });

    for (var i = 0; i < owners.length; i++) {
      var ti = owners[i];
      var tr = territories[ti];
      var rgb = rgbList[ti];
      var p = i * 4;
      data[p] = rgb.r;
      data[p + 1] = rgb.g;
      data[p + 2] = rgb.b;

      data[p + 3] = tr.isEmpty ? 32 : 52;
    }
    wCtx.putImageData(img, 0, 0);

    var drawX = partition.padLeft * currentZoom;
    var drawY = partition.padTop * currentZoom;
    var drawW = partition.usableW * currentZoom;
    var drawH = partition.usableH * currentZoom;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) {
      ctx.imageSmoothingQuality = 'high';
    }
    ctx.drawImage(washCanvas, drawX, drawY, drawW, drawH);
    ctx.restore();
  }

  function placeEntriesInsideTerritories(entries, partition, mapCanvas, seed) {
    var rng = createRNG((seed ^ 0x9e3779b9) >>> 0);
    var md = mapCanvas.mapData;
    var lakes = md.lakes || [];
    var rivers = md.rivers || [];
    var cols = partition.cols;
    var rows = partition.rows;
    var owners = partition.owners;
    var borderDist = partition.borderDist;
    var cellSize = partition.cellSize;
    var padLeft = partition.padLeft;
    var padTop = partition.padTop;

    var territoryIndexById = {};
    for (var ti = 0; ti < partition.territories.length; ti++) {
      territoryIndexById[partition.territories[ti].id] = ti;
    }

    var groupedEntries = partition.territories.map(function () { return []; });
    for (var ei = 0; ei < entries.length; ei++) {
      var e = entries[ei];
      var idx = territoryIndexById[e.locationId];
      if (idx === undefined) idx = 0;
      groupedEntries[idx].push(e);
    }

    var cellPools = partition.territories.map(function () { return []; });
    for (var r = 0; r < rows; r++) {
      var py = padTop + (r + 0.5) * cellSize;
      for (var c = 0; c < cols; c++) {
        var flat = r * cols + c;
        var ownerIdx = owners[flat];
        var px = padLeft + (c + 0.5) * cellSize;
        var dry = !isPointInLake(px, py, lakes, 18) && minDistanceToRivers(px, py, rivers) >= 14;
        cellPools[ownerIdx].push({
          x: px,
          y: py,
          bDist: borderDist[flat],
          dry: dry,
        });
      }
    }

    var allPlaced = [];
    var placements = [];

    for (var tIdx = 0; tIdx < partition.territories.length; tIdx++) {
      var tEntries = groupedEntries[tIdx];
      if (tEntries.length === 0) continue;

      var pool = cellPools[tIdx];
      var territory = partition.territories[tIdx];

      function getCandidates(minBorderCells, requireDry) {
        return pool.filter(function (cell) {
          if (cell.bDist < minBorderCells) return false;
          if (requireDry && !cell.dry) return false;
          return true;
        });
      }

      var minNeeded = Math.max(12, tEntries.length * 4);
      var candidates = getCandidates(6, true);
      if (candidates.length < minNeeded) candidates = getCandidates(4, true);
      if (candidates.length < minNeeded) candidates = getCandidates(3, true);
      if (candidates.length < minNeeded) candidates = getCandidates(2, false);
      if (candidates.length === 0) candidates = getCandidates(1, false);
      if (candidates.length === 0) candidates = pool;

      var maxSample = 260;
      if (candidates.length > maxSample) {
        var stride = candidates.length / maxSample;
        var sub = [];
        for (var si = 0; si < maxSample; si++) {
          sub.push(candidates[Math.floor(si * stride)]);
        }
        candidates = sub;
      }

      var localPlaced = [];
      for (var k = 0; k < tEntries.length; k++) {
        var bestCell = null;
        var bestScore = -Infinity;

        for (var ci = 0; ci < candidates.length; ci++) {
          var cand = candidates[ci];
          var score;

          if (localPlaced.length === 0) {

            var dCenter = dist(cand.x, cand.y, territory.centroidX, territory.centroidY);
            score = -dCenter + Math.min(cand.bDist, 8) * 14 + rng() * 18;
          } else {

            var minLocal = Infinity;
            for (var lp = 0; lp < localPlaced.length; lp++) {
              var dl = dist(cand.x, cand.y, localPlaced[lp].x, localPlaced[lp].y);
              if (dl < minLocal) minLocal = dl;
            }
            var minGlobal = Infinity;
            for (var gp = 0; gp < allPlaced.length; gp++) {
              var dg = dist(cand.x, cand.y, allPlaced[gp].x, allPlaced[gp].y);
              if (dg < minGlobal) minGlobal = dg;
            }
            score = Math.min(minLocal, 280) * 1.0 + Math.min(minGlobal, 120) * 0.25 + Math.min(cand.bDist, 7) * 5 + rng() * 8;
          }

          if (score > bestScore) {
            bestScore = score;
            bestCell = cand;
          }
        }

        var chosenPt = bestCell
          ? { x: bestCell.x, y: bestCell.y }
          : { x: territory.centroidX, y: territory.centroidY };

        localPlaced.push(chosenPt);
        allPlaced.push(chosenPt);
        placements.push({
          entry: tEntries[k],
          territory: territory,
          x: chosenPt.x,
          y: chosenPt.y,
        });
      }
    }

    return placements;
  }

  function placeEntriesAcrossMap(entries, mapCanvas, seed, width, height) {
    var rng = createRNG((seed ^ 0x45d9f3b) >>> 0);
    var md = mapCanvas.mapData;
    var pr = md.paperRect || { x: 0, y: 0, width: width, height: height };
    var lakes = md.lakes || [];
    var rivers = md.rivers || [];
    var insetX = pr.x > 0 ? 34 : 68;
    var insetY = pr.y > 0 ? 38 : 64;
    var minX = pr.x + insetX;
    var maxX = pr.x + pr.width - insetX;
    var minY = pr.y + insetY;
    var maxY = pr.y + pr.height - (pr.y > 0 ? 28 : 64);
    var cellSize = 18;

    var pool = [];
    var dryPool = [];
    for (var y = minY; y <= maxY; y += cellSize) {
      for (var x = minX; x <= maxX; x += cellSize) {
        var dry = !isPointInLake(x, y, lakes, 22) && minDistanceToRivers(x, y, rivers) >= 18;
        var cell = { x: x, y: y, dry: dry };
        pool.push(cell);
        if (dry) dryPool.push(cell);
      }
    }

    var candidates = dryPool.length >= Math.max(16, entries.length * 4) ? dryPool : pool;
    var maxSample = 320;
    if (candidates.length > maxSample) {
      var stride = candidates.length / maxSample;
      var sub = [];
      for (var si = 0; si < maxSample; si++) {
        sub.push(candidates[Math.floor(si * stride)]);
      }
      candidates = sub;
    }

    var placed = [];
    var placements = [];
    for (var i = 0; i < entries.length; i++) {
      var bestCell = null;
      var bestScore = -Infinity;
      for (var ci = 0; ci < candidates.length; ci++) {
        var cand = candidates[ci];
        var score;
        if (placed.length === 0) {
          var cx = pr.x + pr.width * 0.5 + (rng() - 0.5) * pr.width * 0.35;
          var cy = pr.y + pr.height * 0.5 + (rng() - 0.5) * pr.height * 0.35;
          score = -dist(cand.x, cand.y, cx, cy) + rng() * 24;
        } else {
          var minD = Infinity;
          for (var pi = 0; pi < placed.length; pi++) {
            var d = dist(cand.x, cand.y, placed[pi].x, placed[pi].y);
            if (d < minD) minD = d;
          }
          score = minD + rng() * 14;
        }
        if (score > bestScore) {
          bestScore = score;
          bestCell = cand;
        }
      }

      var pt = bestCell
        ? { x: bestCell.x, y: bestCell.y }
        : { x: pr.x + pr.width * 0.5, y: pr.y + pr.height * 0.5 };
      placed.push(pt);
      placements.push({
        entry: entries[i],
        territory: null,
        x: pt.x,
        y: pt.y,
      });
    }

    return placements;
  }

  function drawMapCanvasForGroup(jsonData, groupIndex, options) {
    var opts = options || {};
    var width = opts.width || 1400;
    var height = opts.height || 900;
    var groupByLocation = opts.groupByLocation !== undefined ? opts.groupByLocation !== false : true;

    var extracted = extractGroupData(jsonData, groupIndex);
    var group = extracted.group;
    var events = extracted.events;
    var locations = extracted.locations;
    var secretRealms = extracted.secretRealms;
    var inheritances = extracted.inheritances;
    var locationsById = extracted.locationsById;

    var storyId = jsonData.storyId || 'story';
    var groupSeed = typeof opts.seed === 'number'
      ? opts.seed
      : hashStringToSeed(storyId + '::group-' + group.group + '::' + (group.name || ''));

    var mapCanvas = drawMapCanvas({
      width: width,
      height: height,
      zoom: opts.zoom,
      seed: groupSeed,
      hasSea: opts.hasSea === true,
      cloudMargin: opts.cloudMargin,
      cloudEdgeStyle: opts.cloudEdgeStyle,
      playerPosition: opts.playerPosition !== undefined ? opts.playerPosition : null,
      normalizedCoords: opts.normalizedCoords === true,
    });

    var entries = buildEntries(events, secretRealms, inheritances, locations);
    var partition = groupByLocation
      ? buildTerritoryPartition(width, height, locations, entries, groupSeed, mapCanvas.mapData.paperRect)
      : null;

    var territoriesCanvas = createCanvas(mapCanvas.width, mapCanvas.height);

    var placements = groupByLocation
      ? placeEntriesInsideTerritories(entries, partition, mapCanvas, groupSeed)
      : placeEntriesAcrossMap(entries, mapCanvas, groupSeed, width, height);

    var settlements = [];
    var markers = [];
    var eventNodes = [];

    for (var i = 0; i < placements.length; i++) {
      var p = placements[i];
      var entry = p.entry;
      var itemEv = entry.event;
      var territory = p.territory;
      var vis;

      if (entry.secretRealm) {
        vis = {
          category: 'marker',
          markerType: 'secretRealm',
          visualType: 'secretRealm',
          scale: 1.0,
          hitRadius: 36,
          label: 'Bí cảnh: ' + (entry.secretRealm.name || 'Không rõ'),
        };
      } else if (entry.inheritance) {
        vis = {
          category: 'marker',
          markerType: 'inheritance',
          visualType: 'inheritance',
          scale: 1.0,
          hitRadius: 34,
          label: 'Truyền thừa: ' + (entry.inheritance.name || 'Không rõ'),
        };
      } else {
        vis = mapEventToVisual(itemEv, group);
      }

      if (vis.category === 'settlement') {
        settlements.push({
          x: p.x,
          y: p.y,
          type: vis.settlementType,
          radius: vis.radius,
        });
      } else {
        markers.push({
          x: p.x,
          y: p.y,
          type: vis.markerType,
          scale: vis.scale,
        });
      }

      var isTallIcon =
        vis.markerType === 'battle' ||
        vis.markerType === 'boss' ||
        vis.markerType === 'secretRealm' ||
        vis.markerType === 'inheritance' ||
        vis.markerType === 'bandit';
      var hitY = vis.category === 'settlement'
        ? p.y - 4
        : (isTallIcon ? p.y - 28 : p.y - 20);

      eventNodes.push({
        index: i,
        x: p.x,
        y: p.y,
        hitY: hitY,
        hitRadius: vis.hitRadius,
        visualType: vis.visualType,
        visualLabel: vis.label,
        event: itemEv,
        secretRealm: entry.secretRealm,
        inheritance: entry.inheritance,
        location: locationsById[entry.locationId] || null,
        territory: territory
          ? {
              id: territory.id,
              name: territory.name,
              color: territory.color.swatch,
              fill: territory.color.fill,
              eventCount: territory.eventCount,
              isEmpty: territory.isEmpty,
              areaRatio: territory.areaRatio,
              targetRatio: territory.targetRatio,
            }
          : null,
      });
    }

    function compositeMain() {
      var outCtx = mapCanvas.getContext('2d');
      var vw = mapCanvas.width;
      var vh = mapCanvas.height;
      outCtx.clearRect(0, 0, vw, vh);
      outCtx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in outCtx) {
        outCtx.imageSmoothingQuality = 'high';
      }
      outCtx.drawImage(mapCanvas.layers.terrain, 0, 0, vw, vh);
      outCtx.drawImage(mapCanvas.layers.dynamic, 0, 0, vw, vh);
      outCtx.drawImage(mapCanvas.layers.player, 0, 0, vw, vh);
    }

    mapCanvas.updateDynamicLayer({
      settlements: settlements,
      markers: markers,
    });
    renderTerritoriesLayer(territoriesCanvas, partition, mapCanvas.width, mapCanvas.height, mapCanvas.getZoom());
    compositeMain();

    var origSetZoom = mapCanvas.setZoom;
    var origUpdatePlayerLayer = mapCanvas.updatePlayerLayer;
    var origUpdateDynamicLayer = mapCanvas.updateDynamicLayer;

    mapCanvas.setZoom = function (nextZoom) {
      var res = origSetZoom(nextZoom);
      renderTerritoriesLayer(territoriesCanvas, partition, res.width, res.height, res.zoom);
      compositeMain();
      return res;
    };

    mapCanvas.updatePlayerLayer = function (position, normalizedCoords) {
      var res = origUpdatePlayerLayer(position, normalizedCoords);
      compositeMain();
      return res;
    };

    mapCanvas.updateDynamicLayer = function (arg1, arg2, arg3, arg4) {
      var res = origUpdateDynamicLayer(arg1, arg2, arg3, arg4);
      compositeMain();
      return res;
    };

    mapCanvas.layers.territories = territoriesCanvas;
    mapCanvas.mapData.groupByLocation = groupByLocation;
    mapCanvas.mapData.territories = partition
      ? partition.territories.map(function (t) {
          return {
            id: t.id,
            name: t.name,
            anchor: t.anchor,
            mentions: t.mentions,
            eventCount: t.eventCount,
            isEmpty: t.isEmpty,
            areaRatio: t.areaRatio,
            targetRatio: t.targetRatio,
            color: t.color.swatch,
            fill: t.color.fill,
            edge: t.color.edge,
            centroidX: t.centroidX,
            centroidY: t.centroidY,
          };
        })
      : [];
    mapCanvas.mapData.getTerritoryAt = function (x, y) {
      if (!partition) return null;
      var t = partition.getTerritoryAt(x, y);
      if (!t) return null;
      return {
        id: t.id,
        name: t.name,
        eventCount: t.eventCount,
        isEmpty: t.isEmpty,
        areaRatio: t.areaRatio,
        targetRatio: t.targetRatio,
        color: t.color.swatch,
      };
    };
    mapCanvas.mapData.eventNodes = eventNodes;

    mapCanvas.groupInfo = group;
    mapCanvas.groupEvents = events;
    mapCanvas.groupLocations = locations;
    mapCanvas.groupSecretRealms = secretRealms;
    mapCanvas.groupInheritances = inheritances;
    mapCanvas.addEventsToCanvasMap = function (nextEvents, nextOptions) {
      return addEventsToCanvasMap(mapCanvas, nextEvents, Object.assign({
        group: group,
        secretRealms: secretRealms,
        inheritances: inheritances,
        locationsById: locationsById,
        seed: groupSeed,
      }, nextOptions || {}));
    };

    return mapCanvas;
  }

  globalScope.drawMapCanvas = drawMapCanvas;
  globalScope.extractGroupData = extractGroupData;
  globalScope.addEventsToCanvasMap = addEventsToCanvasMap;
  globalScope.drawMapCanvasForGroup = drawMapCanvasForGroup;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      drawMapCanvas: drawMapCanvas,
      extractGroupData: extractGroupData,
      addEventsToCanvasMap: addEventsToCanvasMap,
      drawMapCanvasForGroup: drawMapCanvasForGroup,
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
