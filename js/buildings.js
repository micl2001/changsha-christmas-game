/* ============================================================
   核心区自建建筑群（主题无关的地图框架模块）
   ------------------------------------------------------------
   作用：核心区（五一商圈 / 黄兴路 / 沿江 / 杜甫江阁 / 天心阁一带，
   bbox lng 112.955–112.995 / lat 28.175–28.215）内的普通建筑，
   不再用瓦片 fill-extrusion 的统一纸盒子，而是用真实
   OpenStreetMap 建筑轮廓（Overpass 拉取、离线打包在
   assets/core-osm.json，ODbL）自建三维建筑群：真实轮廓墙面 +
   屋顶、Canvas 窗格纹理立面（暖色亮窗随机分布、底部泛光洗光，
   与地标 lmFacade/glassFacade 同一设计语言）、每栋种子化差异
   （亮窗率 / 色温 / 屋顶色）、OSM natural=tree 节点的低模行道树。

   数据口径（与打包文件同源统计，详见交付报告）：
   · height 标签直读为真实高度；building:levels × 3.2m 次之；
     两者皆无的按建筑类型 / 占地面积以 OSM way id 为种子估算，
     stats 里三类占比分开计数，不冒充真实数据。

   替换安全链（缺一不可，任一环失败都保持瓦片挤出原样）：
   1) 插件三维层（与地标共用 lm3d.scene）先健康渲染；
   2) 自建几何构建成功且手性自检（变换链行列式 > 0）通过；
   3) 自建层真实渲染出一帧后，才把核心区瓦片建筑 id 并入
      buildings-3d 的过滤集合（与 map.js 既有的地标占地剔除
      clearState.ids 做并集，见 map.js 的过滤合成段）——剔除
      判定沿用既有 buildingHitsFootprint 多边形判定。
   插件层事后被看门狗判不健康切兜底时，本模块同步回滚：
   清空自建隐藏集合、恢复瓦片挤出，绝不留空洞。
   保护清单（不自建、也不隐藏其瓦片挤出）：
   · 坛子李彩蛋锚点最近的立足建筑——彩蛋落点吸附运行时查
     buildings-3d 已渲染特征，隐藏它会改变吸附结果；
   · 通关氛围模型（收集树 / 巨树 / 道具）占地内的建筑——通关
     前靠瓦片挤出填实，通关后由既有 clearFootprints 剔除。
   地标占地内的 OSM 建筑不自建（与瓦片剔除同一套多边形）。

   坐标与手性：几何直接在插件右手帧（+X 东 / +Y 上 / +Z 南）
   内以核心区中心为锚点用米制局部坐标构建，无任何负行列式
   变换；墙面逐面按「法线背离质心」定序、屋顶逐三角按
   「法线朝上」定序，不依赖源数据绕向。

   对外接口：window.CoreBuildings = { init, setLevel, stats }；
   stats 同步挂 window.__coreBuildingsStats 供验收读取。
   FPS 降级：行道树接入既有 life.level 梯队（L1 减半、
   L2 全撤），树层优先于建筑层被削减；建筑层本身不降级
   （它替换的是瓦片挤出，撤掉会出现空洞）。
   本文件不含任何主题（圣诞 / 节庆）专属逻辑与文案。
   ============================================================ */
(function(){
  const CORE_BBOX = [112.955, 28.175, 112.995, 28.215]; // [西, 南, 东, 北]
  const REF = [112.975, 28.195];                        // 局部米制帧锚点
  const MX = 111320 * Math.cos(REF[1] * Math.PI / 180); // 每度经度≈米
  const MZ = 111320;                                    // 每度纬度≈米
  const DATA_URL = "assets/core-osm.json";
  const TREE_CAP = 400;

  const CB = {
    status: "idle", started: false, activated: false,
    stats: {}, hiddenIds: new Set(), level: -1,
    group: null, treeGroup: null, treeTrunk: null, treeCanopy: null, treeFull: 0,
    eggHostCentroid: null, protectPolys: [], _renderSeen: false
  };
  window.CoreBuildings = { init: initCoreBuildings, setLevel: setCoreLevel, stats: CB.stats };
  window.__coreBuildingsTest = { buildGeometry: buildGeometry, classify: classify, toLocal: toLocal };
  window.__coreHiddenIds = CB.hiddenIds;

  function toLocal(lng, lat){ return [ (lng - REF[0]) * MX, (REF[1] - lat) * MZ ]; }
  function distM(a, b){ return Math.hypot((a[0] - b[0]) * MX, (a[1] - b[1]) * MZ); }

  /* ---------- 立面窗格纹理（与地标 lmFacade 同语言：暖色亮窗随机
     分布 + 深色玻璃格；可平铺，UV 按米标定使窗格尺寸跨楼一致） ---------- */
  function coreFacadeVariant(seed, base, litRatio, warmRatio){
    const S = 256, COLS = 6, ROWS = 6;
    const mkCv = draw => { const c = document.createElement("canvas"); c.width = S; c.height = S; draw(c.getContext("2d")); return c; };
    const litCells = [];
    const colorC = mkCv(x => {
      const rnd = mulberry(seed);
      const gr = x.createLinearGradient(0, 0, 0, S);
      gr.addColorStop(0, shadeHex(base, .92)); gr.addColorStop(.4, shadeHex(base, 1.03));
      gr.addColorStop(.75, shadeHex(base, 1.2)); gr.addColorStop(1, shadeHex(base, 1.42));
      x.fillStyle = gr; x.fillRect(0, 0, S, S);
      const cw = S / COLS, ch = S / ROWS;
      for(let r = 0; r < ROWS; r++) for(let c = 0; c < COLS; c++){
        const lit = rnd() < litRatio;
        if(lit) litCells.push([c, r, rnd()]);
        x.fillStyle = lit ? (rnd() < warmRatio ? "#ffd9a0" : "#cfe6ff") : (rnd() > .5 ? "#2b3a52" : "#232f42");
        x.globalAlpha = .85;
        x.fillRect(c * cw + cw * .22, r * ch + ch * .24, cw * .56, ch * .5);
        x.globalAlpha = 1;
      }
    });
    const emisC = mkCv(x => {
      x.fillStyle = "#000"; x.fillRect(0, 0, S, S);
      const cw = S / COLS, ch = S / ROWS;
      litCells.forEach(cell => {
        x.fillStyle = cell[2] < warmRatio ? "#ffb45e" : "#9fc4ee";
        x.fillRect(cell[0] * cw + cw * .22, cell[1] * ch + ch * .24, cw * .56, ch * .5);
      });
    });
    const mk = cv => { const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
      else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; };
    return new THREE.MeshStandardMaterial({ map: mk(colorC), emissiveMap: mk(emisC),
      emissive: new THREE.Color("#ffc98a"), emissiveIntensity: EMISSIVE_FULL,
      roughness: .85, metalness: .08, vertexColors: true });
  }
  /* 立面自发光满值（近景 zoom≥15.5）；远景由 applyZoomEmissive 按 zoom 压到 35%，
     避免中远景窗光糊成密点阵——夜里多数楼是暗的，只有稀疏亮窗 */
  const EMISSIVE_FULL = .55;
  const FACADE_VARIANTS = [
    { base:"#33415c", lit:.07, warm:.55 }, { base:"#3a4152", lit:.10, warm:.5 },
    { base:"#2f3a4e", lit:.13, warm:.6 }, { base:"#414b5e", lit:.16, warm:.45 },
    { base:"#37424f", lit:.19, warm:.58 }, { base:"#463f36", lit:.09, warm:.65 }
  ];
  const ROOF_COLORS = ["#232c3d", "#2b3446", "#1f2735", "#3a3f4a", "#2e2a26", "#26303f"];

  /* ---------- 数据分类：地标占地剔除 / 保护清单 / 正常自建 ---------- */
  function classify(data){
    const corePoly = [[CORE_BBOX[0], CORE_BBOX[1]], [CORE_BBOX[2], CORE_BBOX[1]],
      [CORE_BBOX[2], CORE_BBOX[3]], [CORE_BBOX[0], CORE_BBOX[3]], [CORE_BBOX[0], CORE_BBOX[1]]];
    const lmPolys = [];
    try{
      LM.forEach(lm => { const fp = LM_FOOT[lm.id]; if(fp)
        lmPolys.push(rectPoly(lm.lng, lm.lat, fp.w * lmScale(lm.id), fp.d * lmScale(lm.id), 0, 0, 0)); });
    }catch(e){}
    const protectPolys = [];
    try{
      if(typeof xmasClearSpots === "function")
        xmasClearSpots().forEach(sp => protectPolys.push(rectPoly(sp.pos[0], sp.pos[1], sp.w, sp.d, 0, 0, 0)));
    }catch(e){}
    CB.protectPolys = protectPolys;
    // 坛子李彩蛋立足建筑：锚点 snapR 内质心最近的 OSM 建筑
    let hostId = null;
    try{
      const egg = (typeof EGG_DEFS !== "undefined") && EGG_DEFS.find(e => e.id === "tanzili");
      if(egg){
        let bestD = Infinity;
        data.buildings.forEach(b => {
          const ring = b[3]; let cx = 0, cy = 0;
          ring.forEach(p => { cx += p[0]; cy += p[1]; });
          const c = [cx / ring.length, cy / ring.length];
          const dd = distM(c, egg.anchor);
          if(dd < bestD){ bestD = dd; hostId = b[0]; CB.eggHostCentroid = c; }
        });
        if(!(bestD <= (egg.snapR || 150))) hostId = null;
      }
    }catch(e){ hostId = null; }
    const feat = ring => ({ type:"Feature", geometry:{ type:"Polygon", coordinates:[ring] } });
    const build = [], counts = { landmark: 0, protect: 0 };
    data.buildings.forEach(b => {
      const f = feat(b[3]);
      if(lmPolys.some(p => buildingHitsFootprint(f, p))){ counts.landmark++; return; }
      if(b[0] === hostId || protectPolys.some(p => buildingHitsFootprint(f, p))){ counts.protect++; return; }
      build.push(b);
    });
    return { build: build, counts: counts, hostId: hostId, corePoly: corePoly };
  }

  /* ---------- 几何构建：墙面（按立面变体分桶）+ 屋顶（顶点色分桶） ---------- */
  function buildGeometry(list){
    const wallBuckets = FACADE_VARIANTS.map(() => ({ pos: [], nor: [], uv: [], col: [], idx: [], vc: 0 }));
    const roof = { pos: [], nor: [], col: [], idx: [], vc: 0 };
    let tris = 0;
    list.forEach(b => {
      const seedRnd = mulberry((b[0] % 2147483646) + 11);
      const h = Math.max(3, b[1]);
      const pts = [];
      const ring = b[3];
      for(let i = 0; i < ring.length - 1; i++) pts.push(toLocal(ring[i][0], ring[i][1]));
      const n = pts.length; if(n < 3) return;
      let cx = 0, cz = 0; pts.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= n; cz /= n;
      const bk = wallBuckets[Math.floor(seedRnd() * wallBuckets.length)];
      const bright = .5 + seedRnd() * .55;   // 每栋楼整体明暗（0.5–1.05）：拉开暗楼/亮楼差异，避免整片一个亮度
      // 墙面：逐段成面，法线必须背离质心（不依赖源绕向）
      let cum = 0;
      for(let i = 0; i < n; i++){
        const a = pts[i], c = pts[(i + 1) % n];
        const segLen = Math.hypot(c[0] - a[0], c[1] - a[1]);
        if(segLen < .01){ continue; }
        const base = bk.vc;
        const u0 = cum / 18, u1 = (cum + segLen) / 18, v1 = h / 19.2;
        cum += segLen;
        // 候选法线：(b0-a0)×(a1-a0)，其中 (b0-a0)=(ux,0,uz)、(a1-a0)=(0,h,0)
        // 叉积 = (0*0-uz*h, uz*0-ux*0, ux*h-0) = (-uz*h, 0, ux*h)
        const ux = c[0] - a[0], uz = c[1] - a[1];
        let nx = -uz * h, nz = ux * h;
        const mx = (a[0] + c[0]) / 2 - cx, mz = (a[1] + c[1]) / 2 - cz;
        const flip = (nx * mx + nz * mz) < 0;
        const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
        if(flip){ nx = -nx; nz = -nz; }
        const verts = flip
          ? [[c[0], 0, c[1], u1, 0], [a[0], 0, a[1], u0, 0], [a[0], h, a[1], u0, v1], [c[0], h, c[1], u1, v1]]
          : [[a[0], 0, a[1], u0, 0], [c[0], 0, c[1], u1, 0], [c[0], h, c[1], u1, v1], [a[0], h, a[1], u0, v1]];
        verts.forEach(v => {
          bk.pos.push(v[0], v[1], v[2]); bk.nor.push(nx, 0, nz); bk.uv.push(v[3], v[4]);
          if(v[1] === 0) bk.col.push(1.42 * bright, 1.3 * bright, 1.14 * bright); else bk.col.push(.92 * bright, .95 * bright, 1.03 * bright);
        });
        bk.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        bk.vc += 4; tris += 2;
      }
      // 屋顶：ShapeUtils 三角化（凹多边形安全），逐三角保证法线朝上
      const rc = new THREE.Color(ROOF_COLORS[Math.floor(seedRnd() * ROOF_COLORS.length)]);
      const shade = (.88 + seedRnd() * .26) * bright;
      let faces = null;
      try{ faces = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); }catch(e){ faces = null; }
      const pushRoofTri = (i1, i2, i3) => {
        const A = pts[i1], B = pts[i2], C = pts[i3];
        const ny = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]); // (B-A)×(C-A) 的 y 分量（x,z 平面叉积取负 z 序）
        const order = ny > 0 ? [i1, i2, i3] : [i1, i3, i2];
        const base = roof.vc;
        order.forEach(i => { roof.pos.push(pts[i][0], h, pts[i][1]); roof.nor.push(0, 1, 0);
          roof.col.push(rc.r * shade, rc.g * shade, rc.b * shade); });
        roof.idx.push(base, base + 1, base + 2); roof.vc += 3; tris++;
      };
      if(faces && faces.length){
        faces.forEach(f => { if(f && f.length === 3) pushRoofTri(f[0], f[1], f[2]); });
      } else {
        for(let i = 1; i < n - 1; i++) pushRoofTri(0, i, i + 1); // 扇形兜底
      }
    });
    return { wallBuckets: wallBuckets, roof: roof, tris: tris };
  }

  function bucketMesh(bucket, mat){
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(bucket.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(bucket.nor, 3));
    if(bucket.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(bucket.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(bucket.col, 3));
    g.setIndex(bucket.idx);
    return new THREE.Mesh(g, mat);
  }

  /* ---------- 行道树：OSM 节点 InstancedMesh 低模 ---------- */
  function buildTrees(treePts){
    const pts = treePts.slice(0, TREE_CAP);
    if(!pts.length) return null;
    const grp = new THREE.Group();
    const trunkG = new THREE.CylinderGeometry(.16, .27, 1.8, 5); trunkG.translate(0, .9, 0);
    const canopyG = new THREE.IcosahedronGeometry(1.9, 0); canopyG.scale(1, 1.28, 1); canopyG.translate(0, 3.4, 0);
    const trunkM = new THREE.MeshStandardMaterial({ color:"#3a2c20", roughness:.95 });
    const canopyM = new THREE.MeshStandardMaterial({ color:"#173d24", roughness:.95,
      emissive:"#2a1806", emissiveIntensity:.35 });
    const trunk = new THREE.InstancedMesh(trunkG, trunkM, pts.length);
    const canopy = new THREE.InstancedMesh(canopyG, canopyM, pts.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
    pts.forEach((p, i) => {
      const rnd = mulberry(9000 + i * 37);
      const sc = .8 + rnd() * .7;
      e.set(0, rnd() * Math.PI * 2, 0); q.setFromEuler(e); s.set(sc, sc * (.9 + rnd() * .3), sc);
      const lp = toLocal(p[0], p[1]); v.set(lp[0], 0, lp[1]);
      m4.compose(v, q, s); trunk.setMatrixAt(i, m4); canopy.setMatrixAt(i, m4);
    });
    trunk.instanceMatrix.needsUpdate = true; canopy.instanceMatrix.needsUpdate = true;
    grp.add(trunk); grp.add(canopy);
    CB.treeTrunk = trunk; CB.treeCanopy = canopy; CB.treeFull = pts.length;
    return grp;
  }

  function setCoreLevel(lv){
    CB.level = lv;
    if(!CB.treeTrunk || !CB.treeCanopy) return;
    const frac = lv >= 2 ? 0 : lv === 1 ? .5 : 1;
    const cnt = Math.ceil(CB.treeFull * frac);
    CB.treeTrunk.count = cnt; CB.treeCanopy.count = cnt;
  }

  /* ---------- 瓦片挤出隐藏：与地标占地剔除并集（map.js 合成） ---------- */
  function refreshCoreHidden(){
    if(!CB.activated || !navMap || !mapOK || !navMap.getLayer("buildings-3d")) return;
    try{
      const sw = navMap.project([CORE_BBOX[0], CORE_BBOX[1]]), ne = navMap.project([CORE_BBOX[2], CORE_BBOX[3]]);
      const box = [[Math.min(sw.x, ne.x) - 8, Math.min(sw.y, ne.y) - 8], [Math.max(sw.x, ne.x) + 8, Math.max(sw.y, ne.y) + 8]];
      const feats = navMap.queryRenderedFeatures(box, { layers: ["buildings-3d"] });
      let changed = false;
      feats.forEach(f => {
        if(f.id === undefined || f.id === null || CB.hiddenIds.has(f.id)) return;
        const c = featureCentroid(f); if(!c) return;
        if(CB.eggHostCentroid && distM(c, CB.eggHostCentroid) < 12) return;      // 彩蛋立足建筑保留
        if(CB.protectPolys.some(p => pointInPoly(c, p))) return;                 // 通关氛围占地保留
        if(buildingHitsFootprint(f, CB.corePoly)){ CB.hiddenIds.add(f.id); changed = true; }
      });
      if(changed) clearFootprints();
    }catch(e){}
  }

  function deactivateCore(){
    if(!CB.activated) return;
    CB.activated = false;
    CB.hiddenIds.clear();
    try{ clearFootprints(); }catch(e){}
    try{ if(CB.group && lm3d.scene) lm3d.scene.removeObject(CB.group); }catch(e){}
    try{ if(CB.treeGroup && lm3d.scene) lm3d.scene.removeObject(CB.treeGroup); }catch(e){}
    CB.status = "rolled-back";
  }

  /* ---------- 缩放联动：远景压低立面自发光，窗光退成柔和底光 ---------- */
  function zoomEmissiveFactor(){
    let z = 14;
    try{ if(typeof navMap !== "undefined" && navMap) z = navMap.getZoom(); }catch(e){}
    if(z <= 13) return .35;
    if(z >= 15.5) return 1;
    return .35 + (z - 13) / 2.5 * .65;
  }
  function applyZoomEmissive(){
    if(!CB.facadeMats) return;
    const v = EMISSIVE_FULL * zoomEmissiveFactor();
    CB.facadeMats.forEach(m => { m.emissiveIntensity = v; });
  }
  let emisLast = 0, emisPend = null;
  function applyZoomEmissiveThrottled(){
    const now = Date.now();
    if(now - emisLast < 100){
      if(!emisPend) emisPend = setTimeout(() => { emisPend = null; emisLast = Date.now(); applyZoomEmissive(); }, 110);
      return;
    }
    emisLast = now; applyZoomEmissive();
  }

  /* ---------- 主流程 ---------- */
  function initCoreBuildings(){
    if(CB.started) return; CB.started = true;
    if(!window.THREE || !window.MTP || !lm3d.scene){ CB.status = "failed-no-plugin"; return; }
    CB.status = "loading-data";
    fetch(DATA_URL).then(r => { if(!r.ok) throw new Error("http"); return r.json(); })
    .then(data => {
      const cls = classify(data);
      CB.corePoly = cls.corePoly;
      const geo = buildGeometry(cls.build);
      if(!geo.tris){ CB.status = "failed-empty"; return; }
      const mats = FACADE_VARIANTS.map((v, i) => coreFacadeVariant(3100 + i * 131, v.base, v.lit, v.warm));
      CB.facadeMats = mats;
      applyZoomEmissive();
      try{ navMap.on("zoom", applyZoomEmissiveThrottled); navMap.on("zoomend", applyZoomEmissive); }catch(e){}
      const group = new THREE.Group();
      geo.wallBuckets.forEach((bk, i) => { if(bk.idx.length) group.add(bucketMesh(bk, mats[i])); });
      const roofMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 });
      if(geo.roof.idx.length) group.add(bucketMesh(geo.roof, roofMat));
      const rtc = MTP.Creator.createRTCGroup(REF);
      rtc.add(group);
      // 手性自检：整条变换链局部矩阵行列式必须为正
      let detMin = Infinity;
      rtc.updateMatrixWorld(true);
      rtc.traverse(o => { if(o.matrix) detMin = Math.min(detMin, o.matrix.determinant()); });
      if(!(detMin > 0)){ CB.status = "failed-chirality"; return; }
      const treeGroupRaw = buildTrees(data.trees || []);
      let treeRtc = null;
      if(treeGroupRaw){
        treeRtc = MTP.Creator.createRTCGroup(REF);
        treeRtc.add(treeGroupRaw);
      }
      lm3d.scene.addObject(rtc);
      if(treeRtc) lm3d.scene.addObject(treeRtc);
      CB.group = rtc; CB.treeGroup = treeRtc;
      const st = CB.stats;
      st.buildingsTotal = data.buildings.length;
      st.built = cls.build.length;
      st.excludedLandmarkFootprint = cls.counts.landmark;
      st.protectedKeptAsTiles = cls.counts.protect;
      st.eggHostWayId = cls.hostId;
      st.triangles = geo.tris;
      st.facadeTextures = FACADE_VARIANTS.length;
      st.treesPlanted = CB.treeFull;
      st.heightTag = data.buildings.filter(b => b[2] === 2).length;
      st.heightLevels = data.buildings.filter(b => b[2] === 1).length;
      st.heightEstimated = data.buildings.filter(b => b[2] === 0).length;
      st.detMin = Math.round(detMin * 1000) / 1000;
      window.__coreBuildingsStats = st;
      CB.status = "built-waiting-render";
      // 自建层真实渲染出一帧后才启用瓦片隐藏（安全链第 3 环）
      try{
        lm3d.scene.on("postRender", () => {
          if(CB._renderSeen || CB.status !== "built-waiting-render") return;
          CB._renderSeen = true;
          CB.activated = true; CB.status = "active";
          refreshCoreHidden();
          try{ navMap.on("idle", refreshCoreHidden); navMap.on("moveend", refreshCoreHidden); }catch(e){}
        });
      }catch(e){ CB.status = "failed-render-hook"; }
      // 降级梯队接入：跟随 life.level（树先削、建筑不动）
      setInterval(() => { try{ if(typeof life !== "undefined" && life.level !== CB.level) setCoreLevel(life.level); }catch(e){} }, 1000);
      // 安全回滚哨兵：插件层被看门狗切兜底 → 同步恢复瓦片挤出
      setInterval(() => { if(lm3d.fallbackOn && CB.activated) deactivateCore(); }, 1500);
    })
    .catch(() => { CB.status = "failed-data"; });
  }

  /* 启动门控：插件层健康（已建成且真实渲染过）才启动；插件层
     切兜底或超时未健康则永不启动，瓦片挤出保持原样 */
  let gateTries = 0;
  const gate = setInterval(() => {
    gateTries++;
    try{
      if(typeof lm3d !== "undefined" && lm3d.fallbackOn){ clearInterval(gate); CB.status = "aborted-fallback"; return; }
      if(typeof mapOK !== "undefined" && mapOK && typeof lm3d !== "undefined" && lm3d.added && lm3d.renders > 2 && lm3d.scene){
        clearInterval(gate); initCoreBuildings(); return;
      }
    }catch(e){}
    if(gateTries > 44){ clearInterval(gate); if(CB.status === "idle") CB.status = "aborted-timeout"; }
  }, 500);
})();
