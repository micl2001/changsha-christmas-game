"use strict";
/* ============================================================
       地标精细模型（经 @dvt3d/maplibre-three-plugin 接入，与底图共用深度缓冲）
       局部坐标单位=米。IFS / 橘子洲直接按插件帧建模（+X 东、+Y 上、+Z 南、
       正面朝 +Z）；其余 8 个沿用旧帧（+Z 北、正面 -Z 朝南），接入时经包装组
       旋转转换（见 LM_FRAME_ROT），纯旋转不镜像。
       立面用 canvas 生成的窗格纹理（发光窗走 emissiveMap），夜里透暖光；
       每处地标按它最出名的形象建模（见各 build* 函数）。
       ============================================================ */
    function lmCanvas(w, h, draw){
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      draw(c.getContext("2d"), w, h);
      return c;
    }
    function shadeHex(hex, f){
      const n = parseInt(hex.slice(1), 16);
      const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
      return "rgb(" + (r|0) + "," + (g|0) + "," + (b|0) + ")";
    }
    function lmFacade(o){
      // o: {base, cols, rows, lit, seed, glass, door} —— 生成带窗格+发光窗+可选大门的立面材质
      const rnd = mulberry(o.seed || 7);
      const W = 256, H = 256, litCells = [];
      const colorC = lmCanvas(W, H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H);
        // 泛光上洗梯度：底部（地面泛光灯）最亮、向上渐弱，纪念碑式洗墙光
        gr.addColorStop(0, shadeHex(o.base, .94)); gr.addColorStop(.38, shadeHex(o.base, 1.04)); gr.addColorStop(.72, shadeHex(o.base, 1.22)); gr.addColorStop(1, shadeHex(o.base, 1.45));
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        const cw = W / o.cols, ch = H / o.rows;
        for(let r = 0; r < o.rows; r++) for(let c = 0; c < o.cols; c++){
          const lit = rnd() < o.lit;
          if(lit) litCells.push([c, r]);
          x.fillStyle = lit ? (rnd() > .3 ? "#ffd9a0" : "#cfe6ff") : (o.glass ? "#2e405a" : "#232f3d");
          x.globalAlpha = lit ? .95 : .85;
          x.fillRect(c * cw + cw * .22, r * ch + ch * .24, cw * .56, ch * .5);
          x.globalAlpha = 1;
        }
        if(o.door){
          x.fillStyle = "rgba(14,22,34,.94)"; x.fillRect(0, H - ch * 1.18, W, ch * 1.18);
          x.fillStyle = "#ffd9a0"; x.globalAlpha = .92; x.fillRect(W * .16, H - ch * 1.04, W * .68, ch * .84); x.globalAlpha = 1;
          x.fillStyle = "#10161f"; x.fillRect(W * .435, H - ch * 1.04, W * .13, ch * .84);
          x.fillStyle = "#ffca7a"; x.fillRect(0, H - ch * 1.3, W, 3);
        }
      });
      const emisC = lmCanvas(W, H, x => {
        x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
        const cw = W / o.cols, ch = H / o.rows;
        litCells.forEach(cell => {
          x.fillStyle = "#ffb45e";
          x.fillRect(cell[0] * cw + cw * .22, cell[1] * ch + ch * .24, cw * .56, ch * .5);
        });
        if(o.door){ x.fillStyle = "#ffca7a"; x.fillRect(W * .16, H - ch * 1.04, W * .68, ch * .84); }
      });
      const mk = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; };
      return new THREE.MeshStandardMaterial({ map: mk(colorC), emissiveMap: mk(emisC),
        emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 1.05, roughness: .82, metalness: .08 });
    }
    /* ----- 试点专用：玻璃幕墙材质（Canvas 贴图：竖向分格 + 楼层横带 + 随机亮窗，
       亮窗同步写入 emissiveMap，夜里透暖光；可选竖向灯带与「IFS」字样横幅） ----- */
    function glassFacade(o){
      const rnd = mulberry(o.seed || 7);
      const W = 256, H = 512, litCells = [];
      const colorC = lmCanvas(W, H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, shadeHex(o.base, .99)); gr.addColorStop(.35, shadeHex(o.base, 1.06)); gr.addColorStop(.7, shadeHex(o.base, 1.24)); gr.addColorStop(1, shadeHex(o.base, 1.47));
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        // 玻璃反光斜带
        const rg = x.createLinearGradient(0, 0, W, H);
        rg.addColorStop(.18, "rgba(255,255,255,0)"); rg.addColorStop(.34, "rgba(210,235,255,.20)");
        rg.addColorStop(.5, "rgba(255,255,255,0)"); rg.addColorStop(.78, "rgba(180,215,250,.10)"); rg.addColorStop(.92, "rgba(255,255,255,0)");
        x.fillStyle = rg; x.fillRect(0, 0, W, H);
        const cw = W / o.cols, ch = H / o.rows;
        for(let r = 0; r < o.rows; r++) for(let c = 0; c < o.cols; c++){
          const lit = rnd() < o.lit;
          if(lit) litCells.push([c, r]);
          x.fillStyle = lit ? (rnd() > .28 ? "#ffdca6" : "#d7ecff") : (rnd() > .5 ? "#31455e" : "#28394f");
          x.globalAlpha = lit ? .96 : .9;
          x.fillRect(c * cw + 1.6, r * ch + 1.6, cw - 3.2, ch - 3.2);
          x.globalAlpha = 1;
        }
        // 竖向分格线 + 楼层横带
        x.fillStyle = "rgba(16,26,40,.55)";
        for(let c = 0; c <= o.cols; c++) x.fillRect(c * cw - .8, 0, 1.6, H);
        x.fillStyle = "rgba(200,225,250,.20)";
        for(let r = 0; r <= o.rows; r++) x.fillRect(0, r * ch - .7, W, 1.4);
        if(o.vStripes){
          x.fillStyle = "rgba(255,205,130,.95)";
          o.vStripes.forEach(f => x.fillRect(W * f - 1.6, 0, 3.2, H));
        }
        if(o.banner){
          x.fillStyle = "rgba(10,18,30,.88)"; x.fillRect(0, H * .06, W, H * .13);
          x.fillStyle = "#ffd98f"; x.font = "800 44px 'PingFang SC','Microsoft YaHei',sans-serif";
          x.textAlign = "center"; x.textBaseline = "middle";
          x.fillText("IFS", W / 2, H * .125);
          x.fillStyle = "rgba(255,205,130,.9)"; x.fillRect(0, H * .06, W, 2.4); x.fillRect(0, H * .19 - 2.4, W, 2.4);
        }
      });
      const emisC = lmCanvas(W, H, x => {
        x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
        const cw = W / o.cols, ch = H / o.rows;
        litCells.forEach(cell => {
          x.fillStyle = "#ffb45e";
          x.fillRect(cell[0] * cw + 1.6, cell[1] * ch + 1.6, cw - 3.2, ch - 3.2);
        });
        if(o.vStripes){
          x.fillStyle = "#ffca7a";
          o.vStripes.forEach(f => x.fillRect(W * f - 1.6, 0, 3.2, H));
        }
        if(o.banner){
          x.fillStyle = "#ffd98f"; x.font = "800 44px 'PingFang SC','Microsoft YaHei',sans-serif";
          x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("IFS", W / 2, H * .125);
        }
      });
      const mk = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; };
      return new THREE.MeshStandardMaterial({ map: mk(colorC), emissiveMap: mk(emisC),
        emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 1.05, roughness: .38, metalness: .3 });
    }
    /* ----- 试点专用：裙楼商场正立面（大面积玻璃店面 + 发光招牌带 + 门洞） ----- */
    function mallFront(o){
      const rnd = mulberry(o.seed || 7);
      const W = 512, H = 128;
      const colorC = lmCanvas(W, H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, shadeHex(o.base, .96)); gr.addColorStop(1, shadeHex(o.base, 1.32));
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        const shopTop = H * .34, shopBot = H * .97;
        for(let c = 0; c < o.shops; c++){
          const sx = c * (W / o.shops);
          x.fillStyle = rnd() > .3 ? "#ffd9a0" : "#cfe6ff";
          x.globalAlpha = .92; x.fillRect(sx + 4, shopTop, W / o.shops - 8, shopBot - shopTop); x.globalAlpha = 1;
          x.fillStyle = "rgba(20,30,44,.5)"; x.fillRect(sx + 4, shopBot - 12, W / o.shops - 8, 3);
        }
        x.fillStyle = "rgba(12,20,32,.9)"; x.fillRect(0, H * .13, W, H * .15);
        x.fillStyle = "#ffd98f"; x.font = "800 25px 'PingFang SC','Microsoft YaHei',sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("IFS 国金中心", W / 2, H * .205);
        // 中央主入口门洞（与几何雨棚对齐于南立面中央）
        x.fillStyle = "#0d141f"; x.fillRect(W * .43, H * .36, W * .14, H * .61);
        x.fillStyle = "#ffe2ae"; x.fillRect(W * .445, H * .40, W * .11, H * .5);
        x.fillStyle = "#0d141f"; x.fillRect(W * .492, H * .40, W * .016, H * .5);
      });
      const emisC = lmCanvas(W, H, x => {
        x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
        const shopTop = H * .34, shopBot = H * .97;
        for(let c = 0; c < o.shops; c++){
          const sx = c * (W / o.shops);
          x.fillStyle = "#ffb45e"; x.fillRect(sx + 4, shopTop, W / o.shops - 8, shopBot - shopTop);
        }
        x.fillStyle = "#ffd98f"; x.font = "800 25px 'PingFang SC','Microsoft YaHei',sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("IFS 国金中心", W / 2, H * .205);
        x.fillStyle = "#ffca7a"; x.fillRect(W * .445, H * .40, W * .11, H * .5);
      });
      const mk = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; };
      return new THREE.MeshStandardMaterial({ map: mk(colorC), emissiveMap: mk(emisC),
        emissive: new THREE.Color("#ffc98a"), emissiveIntensity: 1.1, roughness: .5, metalness: .2 });
    }
    /* ----- 试点专用：花岗岩材质（Canvas 噪点：粉灰底 + 深浅矿物斑点） ----- */
    function graniteMat(seed, base){
      const rnd = mulberry(seed || 5);
      const S = 256;
      const cv = lmCanvas(S, S, x => {
        x.fillStyle = base || "#c9bab2"; x.fillRect(0, 0, S, S);
        const cols = ["#b3a29b", "#dccfc6", "#9c8d88", "#e8ddd4", "#8d7f7c", "#c2a9a0"];
        for(let i = 0; i < 5200; i++){
          x.fillStyle = cols[(rnd() * cols.length) | 0];
          x.globalAlpha = .25 + rnd() * .5;
          const s = rnd() < .92 ? 1.6 : 3.2;
          x.fillRect(rnd() * S, rnd() * S, s, s);
        }
        x.globalAlpha = 1;
      });
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
      if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
      return new THREE.MeshStandardMaterial({ map: t, roughness: .96, metalness: 0,
        emissive: new THREE.Color("#2a1e12"), emissiveIntensity: .35 });
    }
    function lmMat(color, o){
      o = o || {};
      return new THREE.MeshStandardMaterial({ color: color, roughness: o.rough != null ? o.rough : .85,
        metalness: o.metal || 0,
        // 默认带一层极弱的暖色自发光：模拟夜间泛光灯洗在石面/墙面上的余光
        emissive: new THREE.Color(o.emissive || "#211608"), emissiveIntensity: o.ei != null ? o.ei : 1 });
    }
    function lmBox(w, h, d, mat, x, y, z, ry){
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, (y || 0) + h / 2, z || 0);
      if(ry) m.rotation.y = ry;
      return m;
    }
    function lmRoof(w, d, h, mat, x, y, z){
      const geo = new THREE.ConeGeometry(1, 1, 4, 1);
      geo.translate(0, .5, 0);
      const m = new THREE.Mesh(geo, mat);
      m.scale.set(w * .72, h, d * .72);
      m.rotation.y = Math.PI / 4;
      m.position.set(x || 0, y || 0, z || 0);
      return m;
    }
    function lmCyl(rt, rb, h, mat, x, y, z, seg){
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), mat);
      m.position.set(x || 0, (y || 0) + h / 2, z || 0);
      return m;
    }
    function lmSph(r, mat, x, y, z, sx, sy, sz){
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.scale.set(sx || 1, sy || 1, sz || 1);
      return m;
    }
    function facadeBox(w, h, d, sideMat, topMat, frontMat, x, y, z, fz){
      // 材质序 +x,-x,+y,-y,+z,-z；默认大门面朝 -z；fz=1 时朝 +z
      // （试点模型按插件帧建模：+Z=南，大门面须落在 +z，见 buildIFSModel）
      const mats = fz
        ? [sideMat, sideMat, topMat, topMat, frontMat || sideMat, sideMat]
        : [sideMat, sideMat, topMat, topMat, sideMat, frontMat || sideMat];
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
      m.position.set(x || 0, (y || 0) + h / 2, z || 0);
      return m;
    }

    /* ----- IFS 国金中心：T1 高塔 + T2 副塔（玻璃幕墙、收分）+ 裙楼商场（大门）
       + 楼顶 KAWS SEEING/WATCHING 两个背对背坐像 ----- */
    function capsuleBetween(a, b, r, mat){
      // 在两点之间放一根胶囊体（圆润肢体/耳骨用）
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.1, len - r * .6), 4, 10), mat);
      m.position.copy(a).addScaledVector(dir, .5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    }
    function kawsFigure(color){
      // 圆润坐姿人偶：球/胶囊组合——盘坐的交叉腿、垂落手臂、圆头与交叉骨长耳
      const f = new THREE.Group();
      const m = lmMat(color, { rough:.5 });
      const dark = lmMat("#454b52", { rough:.5 });
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      // 交叉盘腿（两根粗胶囊斜交于身前）+ 脚掌
      f.add(capsuleBetween(V(-2.5, .55, 1.5), V(1.9, .5, -.9), .62, m));
      f.add(capsuleBetween(V(2.5, .55, 1.5), V(-1.9, .5, -.9), .62, m));
      f.add(lmSph(.72, m, -2.7, .5, 1.7, 1, .72, 1.25));
      f.add(lmSph(.72, m, 2.7, .5, 1.7, 1, .72, 1.25));
      // 圆润躯干（球体压扁）+ 肚腹
      f.add(lmSph(2.05, m, 0, 2.9, 0, 1, 1.18, .88));
      f.add(lmSph(1.55, m, 0, 2.2, .55, 1, 1.05, .8));
      // 手臂垂在身体两侧、手落在膝旁
      f.add(capsuleBetween(V(-2, 4.3, 0), V(-2.7, 1.6, .7), .5, m));
      f.add(capsuleBetween(V(2, 4.3, 0), V(2.7, 1.6, .7), .5, m));
      f.add(lmSph(.58, m, -2.75, 1.15, .85));
      f.add(lmSph(.58, m, 2.75, 1.15, .85));
      // 圆头 + 骷髅鼻（小球）+ 两根交叉骨长耳
      f.add(lmSph(1.62, m, 0, 6.15, 0, 1, 1.08, .95));
      f.add(lmSph(.42, m, 0, 5.75, 1.45, 1, .8, .7));
      const e1 = capsuleBetween(V(-.95, 6.9, 0), V(-1.85, 8.6, 0), .34, dark); f.add(e1);
      const e2 = capsuleBetween(V(.95, 6.9, 0), V(1.85, 8.6, 0), .34, dark); f.add(e2);
      f.add(lmSph(.5, dark, -1.95, 8.85, 0));
      f.add(lmSph(.5, dark, 1.95, 8.85, 0));
      return f;
    }
    function buildIFSModel(){
      // 真实尺度：T1 452m / T2 315m（地图米制 1:1），双塔多段收分 + 顶部收头，
      // 玻璃幕墙 Canvas 贴图（分格/亮窗/竖向灯带/IFS 横幅），裙楼商场 + 雨棚 + 露台，
      // 露台上 KAWS SEEING/WATCHING 两个坐像背对背。
      // 本轮起直接按插件帧建模：+X 东 / +Y 上 / +Z 南，正面（大门面）朝 +Z，
      // 全程无负行列式变换，立面文字正读、左右不反（上一版 scale.z=-1 已移除）。
      const g = new THREE.Group();
      const roofM = lmMat("#232f3e", { rough:.95 });
      const terraceM = lmMat("#3a4a5c", { rough:.9 });
      const stripM = lmMat("#6b5836", { emissive:"#ffca7a", ei:1.15 });
      // ---------- 裙楼：多层商场体量（主楼 + 退台），大门面朝 +Z（南） ----------
      const podSide = lmFacade({ base:"#54687f", cols:16, rows:3, lit:.6, seed:53, glass:true });
      const podFront = mallFront({ base:"#54687f", shops:9, seed:59 });
      g.add(facadeBox(142, 21, 84, podSide, terraceM, podFront, 0, 0, -6, 1));
      g.add(facadeBox(112, 9, 62, podSide, terraceM, null, -4, 21, -2));
      // 【精细化】裙楼腰线灯带（南/东/西三面，y≈12.5 的连续收边）+ 入口前台阶与地灯
      g.add(lmBox(143, .5, 1, stripM, 0, 12.5, 36.4));
      g.add(lmBox(1, .5, 85, stripM, 71.4, 12.5, -6));
      g.add(lmBox(1, .5, 85, stripM, -71.4, 12.5, -6));
      g.add(lmBox(30, .35, 7, terraceM, 0, 0, 46.5));
      [-13.5, 13.5].forEach(bx => {
        g.add(lmCyl(.14, .18, 1.1, lmMat("#2c3a4a", { rough:.6, metal:.3 }), bx, 0, 45.2, 8));
        g.add(lmSph(.3, stripM, bx, 1.35, 45.2));
      });
      // 【通关雪盖】裙楼两层屋面薄白板（退台顶面与主裙楼顶面）
      g.add(snowSlab(140, 82, 0, 21.03, -6));
      g.add(snowSlab(110, 60, -4, 30.03, -2));
      // 主入口雨棚：薄板 + 两根细柱 + 檐口灯带（只在南立面中央，+Z 侧）
      const canopyM = lmMat("#2c3a4a", { rough:.6, metal:.3 });
      const canopy = lmBox(21, .9, 7.5, canopyM, 0, 8.6, 40.5); g.add(canopy);
      g.add(lmCyl(.32, .32, 8.6, canopyM, -8.6, 0, 43.4, 8));
      g.add(lmCyl(.32, .32, 8.6, canopyM, 8.6, 0, 43.4, 8));
      g.add(lmBox(21.4, .5, 1, stripM, 0, 8.15, 44.1));
      // 裙楼檐口轮廓灯（两层）
      g.add(lmBox(143, .7, 1.1, stripM, 0, 20.4, 36.6));
      g.add(lmBox(143, .7, 1.1, stripM, 0, 20.4, -48.6));
      g.add(lmBox(113, .6, 1, stripM, 0, 29.4, 29.6));
      // ---------- 双塔：多段收分 + 段间露台 + 收头冠部 ----------
      function tower(x, z, w, totalH, seed, banner){
        const t = new THREE.Group();
        const finM = lmMat("#5d7d99", { rough:.5, metal:.35, emissive:"#2c4356", ei:.6 });
        const fr = [[1, .52], [.9, .26], [.78, .22]];
        const bodyH = totalH * .955; // 塔身占 95.5%，顶部收头冠部占 4.5%，总高恰为 totalH
        let y = 0;
        fr.forEach((seg, i) => {
          const hh = bodyH * seg[1], ww = w * seg[0];
          const mat = glassFacade({ base: i ? "#7590a9" : "#7e99b3", cols:14, rows:42, lit:.46, seed: seed + i * 13,
            vStripes:[.06, .94], banner: banner && i === 2 });
          t.add(facadeBox(ww, hh, ww, mat, roofM, null, 0, y, 0));
          // 【精细化】塔身竖向鳍片：南/北面各两条、东/西面各一条，随段收分逐段跟随
          [-.3, .3].forEach(fx => {
            t.add(lmBox(.55, hh, .55, finM, ww * fx, y, ww / 2 + .12));
            t.add(lmBox(.55, hh, .55, finM, ww * fx, y, -ww / 2 - .12));
          });
          t.add(lmBox(.55, hh, .55, finM, ww / 2 + .12, y, 0));
          t.add(lmBox(.55, hh, .55, finM, -ww / 2 - .12, y, 0));
          y += hh;
          if(i < 2) t.add(lmBox(ww + 1.6, 1.1, ww + 1.6, stripM, 0, y - .4, 0)); // 段间轮廓灯环
        });
        // 顶部收头：两级退台 + 发光冠框 + 露台栏杆层
        t.add(facadeBox(w * .6, totalH * .045, w * .6,
          glassFacade({ base:"#87a5bd", cols:8, rows:6, lit:.55, seed: seed + 41 }), roofM, null, 0, y, 0));
        y += totalH * .045;
        t.add(lmBox(w * .62, .9, w * .62, stripM, 0, y - .3, 0));
        t.add(lmBox(w * .34, 2.2, w * .34, lmMat("#33445a", { emissive:"#ffd98f", ei:.7 }), 0, y, 0));
        // 【通关雪盖】塔冠顶薄白板
        t.add(snowSlab(w * .37, w * .37, 0, totalH + 2.22, 0));
        t.position.set(x, 0, z);
        return t;
      }
      g.add(tower(-33, 8, 46, 452, 31, true));   // T1 452m（西塔），南立面带 IFS 横幅
      g.add(tower(33, 14, 40, 315, 47, false));  // T2 315m（东塔）
      // ---------- 裙楼屋顶露台（7F 空中雕塑花园）：KAWS SEEING/WATCHING ----------
      // 据长沙晚报/本地宝：实物高 8m，位于裙楼 7 楼空中雕塑花园、双塔之间的露台上；
      // 两个坐像沿南北轴背对背——蓝色 BFF 面朝南、灰白 COMPANION 面朝北。
      // 此处坐落在退台屋顶（y=30）双塔之间的露台基座上，并按约 1.3 倍放大
      // （实物 8m → 约 12m）保证地图上可辨认。
      // 本轮按用户实拍核对左移：整对坐像沿露台向西移至露台西侧（靠 T1 /
      // 黄兴中路一侧，从南侧看在画面左边），基座收窄到塔间净空内——
      // 仍稳坐 y=30 退台顶面、居双塔之间偏西，不悬空、不压 T1 塔身占地。
      g.add(lmBox(11, .8, 20, lmMat("#46586c", { rough:.9 }), -3.9, 30, 11));
      const kb = kawsFigure("#5b8fd6"); kb.scale.setScalar(1.3); kb.position.set(-3.9, 30.4, 13.3); kb.rotation.y = 0; g.add(kb);
      const kg = kawsFigure("#c9ccd1"); kg.scale.setScalar(1.3); kg.position.set(-3.9, 30.4, 8.7); kg.rotation.y = Math.PI; g.add(kg);
      // 手性/朝向自检用的不对称标记点（模型本地坐标，+Z=南）
      g.userData.chk = { t1x:-33, t2x:33, canopyZ:40.5, podiumZ:-6, kawsX:-3.9, kawsZ:11 };
      return g;
    }

    /* ----- 橘子洲头：问天台（洲南端临江高台；本轮按用户决定替换原雕像模型） -----
       两层石砌高台（浅色花岗岩、每层基座/台身/压顶三段收边）+ 四周石栏杆
       （望柱/栏板/扶手小件阵列后合并几何）+ 临江（南，+Z）宽台阶 + 台顶
       小亭（蓝灰瓦双层檐，与爱晚亭绿瓦、天心阁褐瓦错开形制）。纪念性靠
       台体体量与层级，不靠放大凉亭。直接按插件帧建模（+X 东 / +Y 上 /
       +Z 南），无旋转、无负行列式变换。台面与亭顶雪盖走 lmSnowCaps
       注册，通关后才显示。本地总高 ≈16.5m，挂载时按 LM_SCALE 2.15 放大。 */
    function buildWentianModel(){
      const g = new THREE.Group();
      const granite = graniteMat(5, "#c9bab2");
      const graniteDk = graniteMat(9, "#b3a29b");
      const stoneTrim = lmMat("#a7b0b6", { rough:1 });
      const plazaM = lmMat("#8f979e", { rough:1 });
      const stripM = lmMat("#6b5836", { emissive:"#ffca7a", ei:.8 });
      // ---------- 瞻仰广场（石面广场 + 两道泛光灯带，与全图地标广场同语言） ----------
      g.add(lmBox(96, .7, 70, plazaM, 0, 0, 0));
      g.add(lmBox(97, .35, 1.1, stripM, 0, .68, -35.2));
      g.add(lmBox(97, .35, 1.1, stripM, 0, .68, 35.2));
      // ---------- 两层高台（每层 = 基座 + 台身 + 压顶三段收边） ----------
      // 一层台顶面 y≈4.9；二层台偏北落座（z=-3），南侧留出宽展台面
      g.add(lmBox(48, .8, 34, graniteDk, 0, .7, 0));          // 一层基座
      g.add(lmBox(46, 2.9, 32, granite, 0, 1.5, 0));          // 一层台身
      g.add(lmBox(47.6, .5, 33.6, stoneTrim, 0, 4.4, 0));     // 一层压顶
      g.add(lmBox(36, .7, 24, graniteDk, 0, 4.9, -3));        // 二层基座
      g.add(lmBox(34, 2.5, 22, granite, 0, 5.6, -3));         // 二层台身
      g.add(lmBox(35.6, .45, 23.6, stoneTrim, 0, 8.1, -3));   // 二层压顶
      // 台身腰线（浅色收边薄带，夜里被泛光勾出分层）
      g.add(lmBox(46.4, .28, 32.4, stoneTrim, 0, 2.9, 0));
      g.add(lmBox(34.4, .24, 22.4, stoneTrim, 0, 6.8, -3));
      // ---------- 石栏杆（望柱 + 柱头 + 扶手 + 栏板）：小件阵列后合并 ----------
      function balustrade(cx, cz, w, d, topY, openHalf){
        const bg = new THREE.Group();
        const postG = new THREE.BoxGeometry(.3, .95, .3);
        const capG = new THREE.BoxGeometry(.44, .13, .44);
        const railG = new THREE.BoxGeometry(1, .16, .2);
        const panelG = new THREE.BoxGeometry(1, .52, .12);
        const postM = lmMat("#b9aca2", { rough:1 });
        const railM = lmMat("#c9bab2", { rough:1 });
        const hw = w / 2, hd = d / 2;
        function run(x0, z0, x1, z1, isSouth){
          const len = Math.hypot(x1 - x0, z1 - z0);
          const n = Math.max(1, Math.round(len / 2.3));
          for(let i = 0; i <= n; i++){
            const f = i / n, px = x0 + (x1 - x0) * f, pz = z0 + (z1 - z0) * f;
            if(isSouth && Math.abs(px - cx) < openHalf - .4) continue; // 台阶口不立望柱
            const post = new THREE.Mesh(postG, postM);
            post.position.set(px, topY + .48, pz); bg.add(post);
            const cap = new THREE.Mesh(capG, postM);
            cap.position.set(px, topY + 1.0, pz); bg.add(cap);
          }
          for(let i = 0; i < n; i++){
            const f = (i + .5) / n, px = x0 + (x1 - x0) * f, pz = z0 + (z1 - z0) * f;
            if(isSouth && Math.abs(px - cx) < openHalf) continue;      // 台阶口不设栏板
            const segLen = len / n - .36;
            const ang = Math.atan2(z1 - z0, x1 - x0);
            const rail = new THREE.Mesh(railG, railM);
            rail.scale.x = segLen; rail.position.set(px, topY + .88, pz); rail.rotation.y = -ang; bg.add(rail);
            const panel = new THREE.Mesh(panelG, railM);
            panel.scale.x = segLen; panel.position.set(px, topY + .4, pz); panel.rotation.y = -ang; bg.add(panel);
          }
        }
        run(cx - hw, cz - hd, cx + hw, cz - hd, false); // 北
        run(cx - hw, cz + hd, cx + hw, cz + hd, true);  // 南（中央留台阶口）
        run(cx - hw, cz - hd, cx - hw, cz + hd, false); // 西
        run(cx + hw, cz - hd, cx + hw, cz + hd, false); // 东
        return lmMerged(bg);
      }
      g.add(balustrade(0, 0, 45.4, 31.4, 4.9, 7.6));       // 一层台顶栏杆（南口宽 15.2 对台阶）
      g.add(balustrade(0, -3, 33.4, 21.4, 8.55, 5.6));     // 二层台顶栏杆（南口宽 11.2 对台阶）
      // ---------- 临江宽台阶（南向 +Z，下到广场/水边）：广场→一层 10 级、一层→二层 8 级 ----------
      for(let i = 0; i < 10; i++){
        g.add(lmBox(14, 4.2 - i * .42, .62, i % 2 ? granite : graniteDk, 0, .7, 17.3 + i * .62));
      }
      for(let i = 0; i < 8; i++){
        g.add(lmBox(10, 3.65 - i * .456, .62, i % 2 ? graniteDk : granite, 0, 4.9, 9.3 + i * .62));
      }
      // 台阶两侧垂带（斜压石条，随阶而下）
      [-7.35, 7.35].forEach(x => {
        const cheek = lmBox(.8, .5, 7.6, stoneTrim, x, 0, 20.2);
        cheek.position.y = 2.6; cheek.rotation.x = .59; g.add(cheek);
      });
      // ---------- 台顶小亭（蓝灰瓦双层檐 + 米白墙 + 红褐柱，形制独立） ----------
      const pav = new THREE.Group(); pav.position.set(0, 8.55, -3);
      const cream = lmFacade({ base:"#e6dbc4", cols:5, rows:2, lit:.55, seed:131 });
      const colM = lmMat("#7a3b2a", { rough:.7 });
      const tileM = lmMat("#3d5470", { rough:.6, metal:.15 });
      const gold = lmMat("#c9a227", { rough:.45, metal:.5 });
      pav.add(lmBox(11, .6, 9, graniteDk, 0, 0, 0));                    // 亭基
      pav.add(facadeBox(7.6, 2.6, 5.6, cream, tileM, null, 0, .6, 0));  // 亭身
      [[-3.6, -2.6], [3.6, -2.6], [-3.6, 2.6], [3.6, 2.6]].forEach(pt =>
        pav.add(lmCyl(.26, .26, 2.6, colM, pt[0], .6, pt[1], 10)));     // 四角柱
      pav.add(lmBox(10.6, .4, 8.6, lmMat("#57451f", { emissive:"#ffca7a", ei:.9 }), 0, 3.2, 0)); // 檐下灯带
      pav.add(lmRoof(11.8, 9.6, 2.5, tileM, 0, 3.6, 0));                 // 下层檐
      pav.add(facadeBox(5.2, 1.4, 3.8, cream, tileM, null, 0, 5.5, 0));  // 上层亭身
      pav.add(lmRoof(7.2, 5.8, 2.1, tileM, 0, 6.9, 0));                  // 上层檐（攒尖收顶）
      pav.add(lmCyl(.14, .26, 1.1, gold, 0, 8.9, 0));
      pav.add(lmSph(.42, gold, 0, 10.1, 0));                             // 宝顶
      g.add(pav);
      // ---------- 石灯（台阶口两侧一对）+ 广场四角灯柱 ----------
      const lampM = lmMat("#3d3a33", { emissive:"#ffca7a", ei:1.3 });
      [-8.6, 8.6].forEach(x => {
        g.add(lmBox(1.1, .5, 1.1, graniteDk, x, .7, 19.6));
        g.add(lmCyl(.16, .2, 2.6, lmMat("#4a4d4a", { rough:.8 }), x, 1.2, 19.6, 8));
        g.add(lmBox(.9, .7, .9, lampM, x, 3.8, 19.6));
      });
      [[-40, -26], [40, -26], [-40, 26], [40, 26]].forEach(p => {
        g.add(lmCyl(.22, .3, 5.2, lmMat("#4a4d4a", { rough:.8 }), p[0], .7, p[1], 8));
        g.add(lmSph(.62, lampM, p[0], 6.4, p[1]));
      });
      // ---------- 通关雪盖：两层台面 + 亭基台面 + 亭顶双檐（注册后随 finaleDone 显隐） ----------
      g.add(snowSlab(46.6, 32.6, 0, 4.92, 0));
      g.add(snowSlab(34.6, 22.6, 0, 8.57, -3));
      g.add(snowSlab(10.8, 8.8, 0, 9.17, -3));
      pav.add(snowRoofCap(11.8 * .92, 9.6 * .92, 1.35, 0, 4.75, 0));
      pav.add(snowRoofCap(7.2 * .92, 5.8 * .92, 1.15, 0, 7.85, 0));
      return g;
    }

    /* ----- 黄兴路步行街：黄兴铜像（人物立像 + 高基座）+ 步行街牌坊门楼 ----- */
    function buildHuangXingModel(){
      const g = new THREE.Group();
      const stone = lmMat("#9aa1a6", { rough:.95 });
      const stoneD = lmMat("#7b838a", { rough:.95 });
      const bronze = lmMat("#7c5a2e", { rough:.42, metal:.65, emissive:"#2a1a05", ei:.35 });
      g.add(lmBox(12, .8, 12, stoneD, 0, 0, 0));
      g.add(lmBox(7.8, 4.6, 7.8, stone, 0, .8, 0));
      g.add(lmBox(5.8, 2.8, 5.8, stoneD, 0, 5.4, 0));
      g.add(lmBox(3.6, 1.9, .25, lmMat("#5a4020", { emissive:"#ffb45e", ei:.55 }), 0, 2.4, -3.95));
      const f = new THREE.Group(); f.position.y = 8.2;
      f.add(lmCyl(.52, .62, 3.3, bronze, -.85, 0, 0));
      f.add(lmCyl(.52, .62, 3.3, bronze, .85, 0, .3));
      f.add(lmCyl(1.95, 2.5, 2.1, bronze, 0, 3.1, 0));
      f.add(lmCyl(1.45, 1.95, 2.9, bronze, 0, 5.1, 0));
      const armR = lmCyl(.4, .46, 2.7, bronze, -1.95, 5.2, 0); armR.rotation.z = .25; f.add(armR);
      const foreR = lmCyl(.36, .4, 2.1, bronze, -2.55, 6.3, -.95); foreR.rotation.x = 1.15; f.add(foreR);
      const armL = lmCyl(.4, .46, 2.9, bronze, 1.95, 5, 0); armL.rotation.z = -.2; f.add(armL);
      f.add(lmSph(1.02, bronze, 0, 8.6, 0, .92, 1.05, .98));
      g.add(f);
      const arch = new THREE.Group(); arch.position.set(0, 0, -20);
      const wood = lmMat("#8c3b2a", { rough:.8 });
      const gold = lmMat("#c9a227", { rough:.5, metal:.4, emissive:"#4a3200", ei:.5 });
      arch.add(lmBox(1.7, 11.5, 1.7, wood, -7.6, 0, 0));
      arch.add(lmBox(1.7, 11.5, 1.7, wood, 7.6, 0, 0));
      arch.add(lmBox(18.6, 1.7, 2.1, wood, 0, 8.6, 0));
      arch.add(lmBox(13.6, 1.5, 1.9, wood, 0, 11.3, 0));
      arch.add(lmRoof(15.5, 3.2, 2, gold, 0, 12.05, 0));
      const signTex = new THREE.CanvasTexture(lmCanvas(512, 96, x => {
        x.fillStyle = "#7e1f16"; x.fillRect(0, 0, 512, 96);
        x.fillStyle = "#ffd98f"; x.font = "700 50px 'PingFang SC','Microsoft YaHei',sans-serif";
        x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("黄兴路步行街", 256, 52);
      }));
      if(THREE.SRGBColorSpace) signTex.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) signTex.encoding = THREE.sRGBEncoding;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2, .5),
        new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color("#ffdf9e"), emissiveIntensity: .5, roughness:.7 }));
      sign.position.set(0, 9.45, -1.2);
      arch.add(sign);
      g.add(arch);
      return g;
    }

    /* ----- 杜甫江阁：四层仿唐主阁，朱红柱、青黑瓦多层飞檐、每层亮窗（旧帧建模，正面朝西临江的总转角见 LM_FRAME_ROT） ----- */
    function buildDuFuModel(){
      const g = new THREE.Group();
      const wallM = lmFacade({ base:"#e6dbc4", cols:9, rows:3, lit:.55, seed:71 });
      const colM = lmMat("#a33327", { rough:.7 });
      const roofM = lmMat("#33506e", { rough:.6, metal:.15 });
      const eaveM = lmMat("#57451f", { emissive:"#ffca7a", ei:.95 });
      const gold = lmMat("#c9a227", { rough:.45, metal:.5 });
      g.add(lmBox(38, 1.6, 26, lmMat("#6b6156", { rough:1 }), 0, 0, 0));
      g.add(snowSlab(37, 25, 0, 1.62, 0)); // 【通关雪盖】石台基顶面
      // upper 收纳台基之上的四层阁身：公开模型「门楼」加载成功后替换 upper（石台基保留）
      const upper = new THREE.Group();
      let y = 1.6, w = 27, d = 18;
      for(let i = 0; i < 4; i++){
        upper.add(facadeBox(w, 4.4, d, wallM, colM, null, 0, y, 0));
        // 【精细化】每层四角朱红立柱 + 前后回廊栏杆薄板
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(cn => {
          upper.add(lmCyl(.24, .24, 4.4, colM, cn[0] * (w / 2 - .5), y, cn[1] * (d / 2 - .5), 8));
        });
        [-1, 1].forEach(sz => {
          upper.add(lmBox(w * .82, .42, .3, colM, 0, y + 3.35, sz * (d / 2 + .18)));
        });
        upper.add(lmBox(w + 6, .5, d + 6, eaveM, 0, y + 4.35, 0));
        upper.add(lmRoof(w + 7.5, d + 7.5, 3.1, roofM, 0, y + 4.6, 0));
        // 【通关雪盖】压在每层屋顶上半部的薄白锥盖（GLB 替换 upper 时随旧件移除，替换件另补）
        upper.add(snowRoofCap((w + 7.5) * .92, (d + 7.5) * .92, 1.6, 0, y + 4.6 + 1.45, 0));
        y += 5.7; w -= 3.6; d -= 2.5;
      }
      upper.add(lmCyl(.16, .3, 2.8, gold, 0, y - 1.4, 0));
      upper.add(lmSph(.55, gold, 0, y + 1.6, 0));
      g.add(upper);
      g.userData.glbSlot = { obj: upper, parent: g, pos: [0, 1.6, 0] };
      return g;
    }

    /* ----- 天心阁：古城墙台基（垛口）+ 墙上三座阁楼 ----- */
    function buildTianxinModel(){
      const g = new THREE.Group();
      const wallSide = lmFacade({ base:"#8a765c", cols:22, rows:4, lit:.16, seed:83 });
      const wallTop = lmMat("#6e5c46", { rough:1 });
      const cream = lmFacade({ base:"#e6dbc4", cols:6, rows:2, lit:.6, seed:89 });
      const roofM = lmMat("#7d5130", { rough:.65 });
      g.add(facadeBox(62, 9.5, 13.5, wallSide, wallTop, null, 0, 0, 0));
      g.add(lmBox(63, .7, 14.5, wallTop, 0, 9.5, 0));
      // 【精细化】城墙南北两面扶壁收边（等距竖带，压住大面墙的单调）
      const buttressM = lmMat("#77644c", { rough:1 });
      for(let bx = -24; bx <= 24; bx += 12){
        g.add(lmBox(1.3, 9.5, .55, buttressM, bx, 0, 6.85));
        g.add(lmBox(1.3, 9.5, .55, buttressM, bx, 0, -6.85));
      }
      // 【通关雪盖】城墙顶面薄白板（阁楼之间露出的墙顶走道）
      g.add(snowSlab(61, 12.6, 0, 10.22, 0));
      const cren = lmMat("#7a6752", { rough:1 });
      for(let x = -29; x <= 29; x += 4.1){
        g.add(lmBox(2.2, 1.5, .95, cren, x, 10.2, -6.4));
        g.add(lmBox(2.2, 1.5, .95, cren, x, 10.2, 6.4));
      }
      function pavilion(x, w, d, h1, h2){
        const p = new THREE.Group();
        const colM2 = lmMat("#a33327", { rough:.7 });
        p.add(facadeBox(w, h1, d, cream, roofM, null, 0, 0, 0));
        // 【精细化】阁身四角红柱 + 屋顶雪盖（主阁为 GLB 槽位，替换时随旧件移除）
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(cn => {
          p.add(lmCyl(.2, .2, h1, colM2, cn[0] * (w / 2 - .45), 0, cn[1] * (d / 2 - .45), 8));
        });
        p.add(lmRoof(w + 4.5, d + 4.5, 2.9, roofM, 0, h1, 0));
        p.add(snowRoofCap((w + 4.5) * .92, (d + 4.5) * .92, 1.55, 0, h1 + 1.3, 0));
        if(h2){
          p.add(facadeBox(w * .62, h2, d * .68, cream, roofM, null, 0, h1 + 2.2, 0));
          p.add(lmRoof(w * .62 + 4, d * .68 + 4, 2.6, roofM, 0, h1 + 2.2 + h2, 0));
          p.add(snowRoofCap((w * .62 + 4) * .92, (d * .68 + 4) * .92, 1.4, 0, h1 + 2.2 + h2 + 1.15, 0));
        }
        p.position.set(x, 10.2, 0);
        return p;
      }
      const pc = pavilion(0, 14.5, 10.5, 4.6, 3.8);
      g.add(pc);
      // GLB 升级槽位：公开模型「双檐大殿」加载成功后替换中央主阁（城墙台基与两侧小阁保留）
      g.userData.glbSlot = { obj: pc, parent: g, pos: [0, 10.2, 0] };
      g.add(pavilion(-21, 10.5, 8.5, 3.8, 0));
      g.add(pavilion(21, 10.5, 8.5, 3.8, 0));
      const lampM = lmMat("#7e1f16", { emissive:"#ff5d43", ei:1.1 });
      [-5.5, 5.5, -25, 25].forEach(x => g.add(lmSph(.55, lampM, x, 13.6, -6.2)));
      return g;
    }

    /* ----- 岳麓山·爱晚亭：双层飞檐小亭（红柱绿瓦）+ 红枫，立在山体绿地上 ----- */
    function buildYueluModel(){
      const g = new THREE.Group();
      const green = lmMat("#1d4630", { rough:1 });
      const hill = lmSph(24, green, 0, -1.5, 0, 1.22, .34, .98);
      g.add(hill);
      const p = new THREE.Group(); p.position.y = 6.3;
      const red = lmMat("#b0402c", { rough:.7 });
      const tile = lmMat("#2e7d5b", { rough:.6 });
      const warm = lmMat("#7a4a30", { emissive:"#ffb45e", ei:.85 });
      p.add(lmBox(9, .55, 7.4, lmMat("#8d8578", { rough:1 }), 0, 0, 0));
      [[-3, -2.4], [3, -2.4], [-3, 2.4], [3, 2.4]].forEach(pt => p.add(lmCyl(.3, .3, 3.1, red, pt[0], .55, pt[1])));
      p.add(lmBox(5.9, 2.7, 4.5, warm, 0, .55, 0));
      p.add(lmRoof(10.6, 8.4, 2.8, tile, 0, 3.65, 0));
      p.add(lmBox(4.3, 1.8, 3.4, red, 0, 5.8, 0));
      p.add(lmRoof(7.6, 6, 2.4, tile, 0, 7.6, 0));
      p.add(lmSph(.45, lmMat("#c9a227", { rough:.5, metal:.4 }), 0, 10.3, 0));
      g.add(p);
      // GLB 升级槽位：公开模型「水上亭」加载成功后替换这座程序化小亭（山体/红枫保留）；
      // GLB 基座略沉入山体（亭桩入土），故替换件落点比程序化亭基座低 0.7m
      g.userData.glbSlot = { obj: p, parent: g, pos: [0, 5.6, 0] };
      const trunkM = lmMat("#5b4630", { rough:1 });
      const mapleM = lmMat("#c23b2a", { rough:.9, emissive:"#4d0f06", ei:.5 });
      const maple2 = lmMat("#e2574c", { rough:.9, emissive:"#571708", ei:.5 });
      [[-14, 4.6, 7], [15, 4.4, -5], [10, 4.2, 11]].forEach((t, i) => {
        g.add(lmCyl(.24, .34, 2.4, trunkM, t[0], t[1], t[2]));
        g.add(lmSph(2.7, i % 2 ? maple2 : mapleM, t[0], t[1] + 3.6, t[2], 1, .82, 1));
        g.add(lmSph(1.9, i % 2 ? mapleM : maple2, t[0] + 1.6, t[1] + 2.7, t[2] + .8, 1, .8, 1));
      });
      return g;
    }

    /* ----- 湖南博物院：主体大楼 + 中央倾斜屋顶/棺椁造型屋面 + 立面窗带 ----- */
    function buildBowuyuanModel(){
      const g = new THREE.Group();
      const side = lmFacade({ base:"#9a8a76", cols:24, rows:5, lit:.38, seed:97 });
      const front = lmFacade({ base:"#9a8a76", cols:24, rows:5, lit:.38, seed:101, door:true });
      const bronze = lmMat("#6d573c", { rough:.55, metal:.35 });
      const bronzeD = lmMat("#52402a", { rough:.6, metal:.3 });
      const roofM = lmMat("#3a3230", { rough:.95 });
      g.add(facadeBox(78, 16, 40, side, roofM, front, 0, 0, 0));
      g.add(facadeBox(17, 9, 32, side, roofM, null, -47, 0, 2));
      g.add(facadeBox(17, 9, 32, side, roofM, null, 47, 0, 2));
      const slope = lmBox(64, 3.4, 37, bronze, -2, 16, 0); slope.rotation.x = .17; g.add(slope);
      const wedge = lmBox(30, 6.5, 21, bronzeD, -8, 18.6, -1); wedge.rotation.x = .17; g.add(wedge);
      g.add(lmBox(15, 4.5, 16, bronzeD, 14, 17.5, 2));
      g.add(lmBox(20, .7, 5, lmMat("#8a97a5", { rough:.4, metal:.5 }), 0, 5.4, -21.5));
      // 【精细化】正立面竖向铜鳍（避开中央大门）+ 入口前台阶
      [-30, -15, 15, 30].forEach(fx => g.add(lmBox(.6, 15, .5, bronzeD, fx, 0, -20.2)));
      g.add(lmBox(26, .45, 5.5, lmMat("#8a7a64", { rough:.9 }), 0, 0, -23.2));
      // 【通关雪盖】倾斜铜屋面与楔体顶各压一层薄白板（随斜面同角度）
      const slopeCap = lmBox(63, .8, 36, snowMat(), -2, 19.1, 0);
      slopeCap.rotation.x = .17; g.add(regSnowCap(slopeCap));
      const wedgeCap = lmBox(29, .7, 20, snowMat(), -8, 24.9, -1);
      wedgeCap.rotation.x = .17; g.add(regSnowCap(wedgeCap));
      return g;
    }

    /* ----- 开福寺：山门 + 主殿金色重檐 + 红墙，成组为一个整体 ----- */
    function buildKaifuModel(){
      const g = new THREE.Group();
      const redF = lmFacade({ base:"#b0402c", cols:9, rows:3, lit:.6, seed:103 });
      const redDk = lmMat("#6e2a1e", { rough:.95 });
      const gold = lmMat("#d9a441", { rough:.45, metal:.35, emissive:"#4d3405", ei:.55 });
      g.add(lmBox(46, 1, 34, redDk, 0, 0, 0));
      // inner 收纳台基之上的全部程序化建筑：公开模型「双檐大殿 + 门楼」组合
      // 加载成功后整体替换 inner（台基保留），任一文件失败则整组保留程序化版
      const inner = new THREE.Group();
      inner.add(facadeBox(15, 5, 6.5, redF, gold, null, 0, 1, -10.5));
      inner.add(lmRoof(18.5, 9.5, 3.2, gold, 0, 6, -10.5));
      inner.add(facadeBox(21, 7, 13, redF, gold, null, 0, 1, 4.5));
      // 【精细化】主殿基座收边 + 山门前一对石灯（与内院灯笼同语言）
      inner.add(lmBox(21.8, .5, 13.8, redDk, 0, .78, 4.5));
      [-6.8, 6.8].forEach(lx => {
        inner.add(lmCyl(.14, .18, 1.9, redDk, lx, 1, -14.6, 8));
        inner.add(lmSph(.34, lmMat("#7e1f16", { emissive:"#ff5d43", ei:1.2 }), lx, 3.15, -14.6));
      });
      inner.add(lmBox(27.5, .5, 18.5, lmMat("#57451f", { emissive:"#ffca7a", ei:.9 }), 0, 7.9, 4.5));
      inner.add(lmRoof(27, 18.5, 3.8, gold, 0, 8.2, 4.5));
      inner.add(facadeBox(13.5, 4.5, 8.5, redF, gold, null, 0, 11, 4.5));
      inner.add(lmRoof(19, 13.5, 3.4, gold, 0, 15.5, 4.5));
      inner.add(facadeBox(10, 4.5, 8, redF, gold, null, -16.5, 1, 6));
      inner.add(lmRoof(13, 11, 2.8, gold, 0, 5.5, 6));
      inner.add(facadeBox(10, 4.5, 8, redF, gold, null, 16.5, 1, 6));
      inner.add(lmRoof(13, 11, 2.8, gold, 0, 5.5, 6));
      const lampM = lmMat("#7e1f16", { emissive:"#ff5d43", ei:1.2 });
      inner.add(lmSph(.6, lampM, -9.5, 4.4, -13.6));
      inner.add(lmSph(.6, lampM, 9.5, 4.4, -13.6));
      // 【通关雪盖】山门/主殿/上层殿/两侧配殿的金瓦屋顶各压一顶薄白锥盖
      // + 台基顶面雪板（GLB 替换 inner 时随旧件移除，替换件另补）
      inner.add(snowRoofCap(18.5 * .92, 9.5 * .92, 1.7, 0, 7.5, -10.5));
      inner.add(snowRoofCap(27 * .92, 18.5 * .92, 2.0, 0, 9.9, 4.5));
      inner.add(snowRoofCap(19 * .92, 13.5 * .92, 1.8, 0, 17.0, 4.5));
      inner.add(snowRoofCap(13 * .92, 11 * .92, 1.5, -16.5, 6.8, 6));
      inner.add(snowRoofCap(13 * .92, 11 * .92, 1.5, 16.5, 6.8, 6));
      g.add(snowSlab(45, 33, 0, 1.02, 0));
      g.add(inner);
      g.userData.glbSlot = { obj: inner, parent: g };
      return g;
    }

    /* ----- 梅溪湖大剧院：扎哈式三片花瓣壳体 + 壳面基座光带 ----- */
    function buildMeixiModel(){
      const g = new THREE.Group();
      const pearl = lmMat("#e3ecf4", { rough:.32, metal:.12, emissive:"#26313d", ei:.35 });
      const pod = lmCyl(31, 33, 1.6, lmMat("#5d6a76", { rough:.9 }), 0, 0, 0, 28);
      pod.scale.z = .74; g.add(pod);
      const domeGeo = new THREE.SphereGeometry(1, 34, 20, 0, Math.PI * 2, 0, Math.PI / 2);
      // 雪冠几何：与壳体同一单位球面的顶部球冠（θ≤0.62），同缩放同位姿
      // 贴合时与壳面完全重合（放大 1.5% 防 z-fight），不存在悬空边缘
      const capGeo = new THREE.SphereGeometry(1, 34, 8, 0, Math.PI * 2, 0, .62);
      function petal(sx, sy, sz, x, z, rz, rx){
        const m = new THREE.Mesh(domeGeo, pearl);
        m.scale.set(sx, sy, sz); m.position.set(x, 1.2, z);
        m.rotation.z = rz || 0; m.rotation.x = rx || 0;
        // 【通关雪盖】花瓣壳顶薄白雪冠（通关后才显示）
        const cap = new THREE.Mesh(capGeo, snowMat());
        cap.scale.set(sx * 1.015, sy * 1.015, sz * 1.015);
        cap.position.copy(m.position);
        cap.rotation.z = rz || 0; cap.rotation.x = rx || 0;
        g.add(regSnowCap(cap));
        return m;
      }
      g.add(petal(24, 30, 15, -4, 0, .26, 0));
      g.add(petal(18, 23, 12.5, 15, 3, -.3, 0));
      g.add(petal(12.5, 15, 9.5, -19, 5, .16, 0));
      const ringM = lmMat("#2c3e50", { emissive:"#7fe3ff", ei:1 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1, .028, 8, 48), ringM);
      ring.rotation.x = Math.PI / 2; ring.scale.set(25.5, 16.5, 1); ring.position.set(-4, 1.9, 0);
      g.add(ring);
      g.add(lmBox(15, 4.6, 2.2, lmMat("#31435c", { emissive:"#ffca7a", ei:.7 }), 2, 1.2, -19.5));
      // 【精细化】入口门斗上方雨棚薄板 + 壳面基座第二道光环（与基座光带同语言、更细）
      g.add(lmBox(17, .45, 4.6, lmMat("#42556b", { rough:.5, metal:.3 }), 2, 6.1, -19.8));
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 8, 48), ringM);
      ring2.rotation.x = Math.PI / 2; ring2.scale.set(27.5, 18, 1); ring2.position.set(-4, 1.15, 0);
      g.add(ring2);
      return g;
    }

    /* ----- 世界之窗：发光摩天轮（学伦敦之眼的粉光呈现）+ 缩小版埃菲尔铁塔 ----- */
    function buildShijieModel(){
      const g = new THREE.Group();
      const pink = lmMat("#4a1030", { emissive:"#ff5da2", ei:1.5, rough:.5 });
      const pink2 = lmMat("#3d2a10", { emissive:"#ffb45e", ei:1.1, rough:.5 });
      const steel = lmMat("#8d99a6", { rough:.5, metal:.5 });
      g.add(lmBox(22, 1, 11, lmMat("#5d6a76", { rough:.9 }), -16, 0, 0));
      const wheel = new THREE.Group(); wheel.position.set(-16, 0, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(15.5, .5, 10, 44), pink); rim.position.y = 17; wheel.add(rim);
      const rim2 = new THREE.Mesh(new THREE.TorusGeometry(11.5, .26, 8, 38), pink); rim2.position.y = 17; wheel.add(rim2);
      for(let i = 0; i < 6; i++){
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 29.5, 6), pink);
        sp.position.y = 17; sp.rotation.z = i * Math.PI / 3; wheel.add(sp);
      }
      wheel.add(lmSph(1.35, pink2, 0, 17, 0));
      const cabCols = ["#ff5da2", "#ffd94d", "#5dd6ff", "#ff8ac2"];
      for(let i = 0; i < 12; i++){
        const a = i / 12 * Math.PI * 2;
        const cm = lmMat("#33162a", { emissive: cabCols[i % 4], ei:1.25, rough:.5 });
        wheel.add(lmSph(.95, cm, Math.cos(a) * 15.5, 17 + Math.sin(a) * 15.5, 0));
      }
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 18.4, 8), steel);
      legL.position.set(-3.3, 8.6, 0); legL.rotation.z = -.365; wheel.add(legL);
      const legR = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 18.4, 8), steel);
      legR.position.set(3.3, 8.6, 0); legR.rotation.z = .365; wheel.add(legR);
      g.add(wheel);
      const towerM = lmMat("#d8c9a3", { rough:.55, metal:.3, emissive:"#4a3a10", ei:.45 });
      // towerG 收纳程序化小铁塔（组原点在塔基中心）：公开模型「Low Poly Eiffel
      // Tower」加载成功后整组替换（摩天轮保留），失败则保留这座程序化塔
      const towerG = new THREE.Group(); towerG.position.set(17, 0, 0);
      const low = lmCyl(2.4, 5.6, 17, towerM, 0, 0, 0, 4); low.rotation.y = Math.PI / 4; towerG.add(low);
      towerG.add(lmBox(8.6, 1.3, 8.6, towerM, 0, 17, 0));
      towerG.add(lmBox(9.2, .4, 9.2, pink2, 0, 18.3, 0));
      const up = lmCyl(1.1, 2.7, 11, towerM, 0, 18.5, 0, 4); up.rotation.y = Math.PI / 4; towerG.add(up);
      towerG.add(lmBox(5, 1.1, 5, towerM, 0, 29.5, 0));
      towerG.add(lmCyl(.16, .9, 7, towerM, 0, 30.6, 0));
      towerG.add(lmSph(.55, lmMat("#571f16", { emissive:"#ff3b30", ei:1.4 }), 0, 38.4, 0));
      g.add(towerG);
      g.userData.glbSlot = { obj: towerG, parent: g, pos: [17, 0, 0] };
      return g;
    }

    /* 本轮全量推广：10 个地标全部用插件层真模型（试点 IFS + 橘子洲已验收的
       同一标准：贴图/灯光/正确朝向/手性自检）。单个模型构建失败时只回退
       该地标到 fill-extrusion 兜底（enableBaseFallback 按 baseFallbackIds
       动态生成），不影响其余 9 个。 */
    const LM_BUILDERS = { ifs: buildIFSModel, juzizhou: buildWentianModel,
      buxingjie: buildHuangXingModel, dufu: buildDuFuModel, tianxin: buildTianxinModel,
      yuelu: buildYueluModel, bowuyuan: buildBowuyuanModel, kaifu: buildKaifuModel,
      meixi: buildMeixiModel, shijie: buildShijieModel };
    /* 帧转换（绕 Y 轴的纯旋转，行列式 +1、不镜像）：IFS / 橘子洲直接按插件帧
       建模（+X 东 / +Y 上 / +Z 南、正面朝 +Z），转角 0；其余 8 个沿用旧帧
       建模（+Z 北、正面 -Z 朝南），转 π 后正面落到 +Z（南）；杜甫江阁在
       旧帧里已按正面朝西定版（旧 LM_YAW π/2 换算到插件帧），总转角 π/2。 */
    const LM_FRAME_ROT = { ifs: 0, juzizhou: 0, dufu: Math.PI / 2 };
    function lmFrameRot(id){ return LM_FRAME_ROT[id] != null ? LM_FRAME_ROT[id] : Math.PI; }
    /* ---------- 试点模型引擎：@dvt3d/maplibre-three-plugin 1.7.1 ----------
       MapScene 封装了相机同步与 custom layer（图层 id 固定 map_scene_layer），
       不再手写投影矩阵。模型经 Creator.createRTCGroup([lng,lat]) 锚定，组内
       单位=米（缩放取插件的 projectedUnitsPerMeter）。坐标轴（three 0.178 按
       插件源码复算）：RTC 默认旋转 (π/2, π, 0) 下，插件局部 +X=东、+Y=上、
       +Z=南，本身即右手系。IFS / 橘子洲直接按插件帧建模（+X 东 /
       +Y 上 / +Z 南、正面朝 +Z）；其余 8 个旧帧模型经包装组纯旋转转换
       （见 LM_FRAME_ROT），全链路不含任何负行列式变换——早先用
       scale.z=-1 校正组虽对齐了轴向，却把模型整体镜像（IFS 裙楼招牌文字
       反读、左右互换），已彻底移除。建模后执行一次性手性自检（见
       addLandmark3DLayer）：断言每个模型变换链行列式为正，并核对不对称
       标记点（雨棚只在裙楼南侧、KAWS 居双塔之间、
       T1 西塔 / T2 东塔与 OSM 占地一致）；任一不过 → 不置 added，
       交给看门狗切兜底，绝不带着镜像上真机。
       lm3d 健康状态供看门狗判断：added=MapScene 建成且模型已挂入；
       renders 由 MapScene 的 postRender 事件累计；mapRenders 为地图自身
       render 次数（地图在画而插件 0 渲染 = 不健康）；buildErrors/renderErrors
       分别累计整体自检与引擎创建异常，failed 记录逐地标构建失败（只回退
       该地标），全程只计数不外抛。 */
    const PLUGIN_LAYER_ID = "map_scene_layer";
    const lm3d = { added:false, renders:0, mapRenders:0, renderErrors:0, buildErrors:0,
                   fallbackOn:false, scene:null, groups:[], models:{}, failed:{}, selfCheck:null };
    /* ============================================================
       公开 CC0 模型升级（本轮新增）：在程序化模型之上再挂一层公开建模
       资源，全部文件加载成功才替换对应槽位，失败一律保留程序化版——
       升级层与插件层健康判定、看门狗完全解耦，绝不因 GLB 出问题空屏。
       资源（全部 CC0 1.0，构建时下载打包进 assets/models/，运行时不热链）：
       · 3dassets.dev「Imperial China Palace and Garden」CC0 模型包：
         Water Pavilion（水上亭）→ 爱晚亭；Ceremonial Hall（双檐大殿）→
         开福寺主殿 / 天心阁主阁；Gate Tower（门楼）→ 开福寺山门 / 杜甫江阁阁身。
       · mint.gg「Low Poly Eiffel Tower」（CC0）→ 世界之窗小铁塔。
       四个文件已用 three 0.178 的 GLTFLoader 离线逐个验证可解析（包围盒与
       官方标注一致）；归一化按包围盒等比缩放 + 水平居中 + 落地（min.y=0），
       朝向按包内约定（正面 +Z）旋到本地正面（-Z，纯旋转不镜像），并做
       夜景适配（有贴图者以贴图作 emissiveMap 透暖光，无贴图者整体提亮 +
       暖色微自发光）。摩天轮、黄兴像、博物院、梅溪湖、橘子洲、IFS 无
       合适公开模型，保持程序化版本（同样已按 LM_SCALE 放大）。
       ============================================================ */
    const LM_GLB = {
      yuelu:   { parts: [ { file:"assets/models/pavilion.glb", fitH:11.5, rotY:Math.PI } ] },
      kaifu:   { parts: [ { file:"assets/models/hall.glb", fitW:25, pos:[0,1,5], rotY:Math.PI },
                          { file:"assets/models/gate.glb", fitW:15, pos:[0,1,-11], rotY:Math.PI } ] },
      dufu:    { parts: [ { file:"assets/models/gate.glb", fitH:23, rotY:Math.PI } ] },
      tianxin: { parts: [ { file:"assets/models/hall.glb", fitW:16.5, rotY:Math.PI } ] },
      shijie:  { parts: [ { file:"assets/models/eiffel.glb", fitH:36, rotY:0 } ] },
    };
    const lmGlb = { status: {} };
    window.__lmGlbStatus = lmGlb.status; // 供自检/验收读取：各地标 loading/ok/fail/skipped
    function glbNightAdapt(root){
      root.traverse(o => {
        if(!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        mats.forEach(m => {
          try{
            if(m.map){ // 有贴图：贴图作自发光图，夜里整栋透暖光
              m.emissiveMap = m.map;
              m.emissive = new THREE.Color("#ffca7a");
              m.emissiveIntensity = .5;
              // 全金属材质在无环境贴图的场景里会发黑，压低金属度/粗糙度保住漫反射
              if(m.metalness > .6) m.metalness = .25;
              if(m.roughness > .9) m.roughness = .65;
            } else if(m.color){ // 无贴图平色材质：整体提亮 + 暖色微自发光
              m.color.multiplyScalar(1.12);
              if(m.emissive){ m.emissive = new THREE.Color("#ff9a3c"); m.emissiveIntensity = .16; }
            }
          }catch(e){}
        });
      });
    }
    function normalizeGlb(scene, part){
      // 等比归一化：按 fitH/fitW 缩放，水平居中、落地（包围盒 min.y → 0），
      // 再按 rotY 转向（绕竖轴纯旋转，行列式 +1，不镜像）
      const box = new THREE.Box3().setFromObject(scene);
      const size = box.getSize(new THREE.Vector3());
      let s = 1;
      if(part.fitH && size.y > 0) s = part.fitH / size.y;
      else if(part.fitW && size.x > 0) s = part.fitW / size.x;
      const inner = new THREE.Group();
      inner.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
      inner.add(scene);
      const holder = new THREE.Group();
      holder.add(inner);
      holder.scale.setScalar(s);
      if(part.rotY) holder.rotation.y = part.rotY;
      return holder;
    }
    function upgradeLandmarkGlb(lm){
      const cfg = LM_GLB[lm.id];
      if(!cfg || !window.GLTFLoader || !window.THREE) return;
      const model = lm3d.models[lm.id];
      const slot = model && model.userData.glbSlot;
      if(!slot || !slot.parent || !slot.obj) return;
      lmGlb.status[lm.id] = "loading";
      const loader = new window.GLTFLoader();
      Promise.all(cfg.parts.map(p => Promise.resolve()
        .then(() => loader.loadAsync(p.file))
        .then(g => ({ p: p, scene: g.scene }))))
        .then(loaded => {
          if(lm3d.fallbackOn){ lmGlb.status[lm.id] = "skipped"; return; } // 兜底已接管，不再替换
          const all = new THREE.Group();
          loaded.forEach(item => {
            glbNightAdapt(item.scene);
            const h = normalizeGlb(item.scene, item.p);
            const pos = item.p.pos || slot.pos || [0, 0, 0];
            h.position.set(pos[0], pos[1], pos[2]);
            all.add(h);
          });
          // 【通关雪盖·GLB 版】程序化雪盖是槽位旧件的子节点、随旧件一起被
          // 移除，这里按每个替换件的包围盒补：顶部一层薄白板，高件在约
          // 58% 高处再补一层（对应下层屋顶）。只给亭阁类地标补（铁塔不补）
          if(["dufu", "tianxin", "kaifu", "yuelu"].indexOf(lm.id) >= 0){
            try{
              all.updateMatrixWorld(true);
              all.children.slice().forEach(h => {
                const bb = new THREE.Box3().setFromObject(h);
                const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
                if(!(sy > 3 && sx > 2)) return;
                const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
                all.add(snowSlab(sx * .52, sz * .55, cx, bb.max.y - .14, cz, .18));
                if(sy > 9) all.add(snowSlab(sx * .72, sz * .75, cx, bb.min.y + sy * .58, cz, .18));
              });
            }catch(e){}
          }
          slot.parent.remove(slot.obj);
          slot.parent.add(all);
          lmGlb.status[lm.id] = "ok";
        })
        .catch(() => { lmGlb.status[lm.id] = "fail"; }); // 失败：程序化模型原样保留
    }

    /* 地面光池：泛光灯打在地标脚下地面的柔和光晕（径向渐变贴地圆盘，
       加色混合、无描边——是光落在地上的效果，不是高亮圈） */
    let lmPoolTex = null;
    function lmGlowPool(lm){
      if(!lmPoolTex){
        const cv = lmCanvas(256, 256, x => {
          const g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
          g.addColorStop(0, "rgba(255,199,116,.85)");
          g.addColorStop(.45, "rgba(255,178,96,.38)");
          g.addColorStop(.75, "rgba(255,160,80,.12)");
          g.addColorStop(1, "rgba(255,150,70,0)");
          x.fillStyle = g; x.fillRect(0, 0, 256, 256);
        });
        lmPoolTex = new THREE.CanvasTexture(cv);
      }
      const fp = LM_FOOT[lm.id]; if(!fp) return null;
      const R = Math.max(fp.w, fp.d) * lmScale(lm.id) * .68;
      const m = new THREE.Mesh(new THREE.CircleGeometry(R, 36),
        new THREE.MeshBasicMaterial({ map: lmPoolTex, transparent: true, opacity: .55,
          depthWrite: false, blending: THREE.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = .4;
      m.renderOrder = -1;
      return m;
    }
    /* ---------- 通关雪顶（本轮新增） ----------
       地标雪盖：薄白顶件在建模时就挂进各模型并注册在 lmSnowCaps，
       visible 只跟 finaleDone 走——通关前一律隐藏、模型本体一像素
       不变；通关后由 applySnowGround（life.js）顺路调 syncLandmarkSnow
       点亮（grandFinale 与已集齐状态进页都会走 applySnowGround）。
       GLB 升级件替换掉的程序化部件，其雪盖是槽位子节点、随旧件一起
       被移除；替换件的雪盖在 upgradeLandmarkGlb 里按包围盒另补。 */
    const lmSnowCaps = [];
    let lmSnowMat = null;
    function snowMat(){
      if(!lmSnowMat) lmSnowMat = new THREE.MeshStandardMaterial({ color:"#eef3fa", roughness:.95, metalness:0,
        emissive:"#8fa8c8", emissiveIntensity:.22 });
      return lmSnowMat;
    }
    function regSnowCap(obj){
      obj.visible = finaleDone; // 异步补建（GLB 替换件）时按当时状态定显隐
      lmSnowCaps.push(obj);
      return obj;
    }
    function snowSlab(w, d, x, y, z, h){ // 薄白顶板：y 为底面高，h 默认 .14
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h || .14, d), snowMat());
      m.position.set(x || 0, (y || 0) + (h || .14) / 2, z || 0);
      return regSnowCap(m);
    }
    function snowRoofCap(w, d, h, x, y, z){ // 压在四坡屋顶上半部的薄白锥盖（与 lmRoof 同形制）
      return regSnowCap(lmRoof(w, d, h, snowMat(), x, y, z));
    }
    function syncLandmarkSnow(){
      for(let i = 0; i < lmSnowCaps.length; i++) lmSnowCaps[i].visible = finaleDone;
    }
    /* 小件合并（栏杆/台阶等阵列件用）：走参数工厂同款的顶点色烘焙合并，
       失败回退未合并的原始组——与 mergeTreeGroup 同一兜底约定 */
    function lmMerged(group){
      try{ const m = mergeTreeGroup(group); if(m) return m; }catch(e){}
      return group;
    }
    function addLandmark3DLayer(){
      if(lm3d.added || lm3d.fallbackOn || !navMap || !window.THREE || !window.MTP) return;
      if(lm3d.scene) return; // 已构建过一轮：看门狗重试时不重复建场景/模型，避免双份模型
      let scene = null;
      try{
        scene = new MTP.MapScene(navMap);
        scene.addLight(new THREE.HemisphereLight(0xc4d6f5, 0x2a2118, 1.3));
        scene.addLight(new THREE.AmbientLight(0x9db1cc, .5));
        const sun = new THREE.DirectionalLight(0xffe2b0, 1.3);
        // 插件世界帧为 (西,南,上)，与旧手写层的 (东,南,上) 帧 x 轴反向，
        // 光源 x 分量取负以保持与上一版一致的受光方向
        sun.position.set(-.3, .12, .6);
        sun.target.position.set(-.79, .37, 0);
        scene.addLight(sun); scene.addLight(sun.target);
      }catch(e){ lm3d.renderErrors++; return; }
      lm3d.scene = scene;
      try{ scene.on("postRender", ()=>{ lm3d.renders++; }); }catch(e){}
      try{ navMap.on("render", ()=>{ lm3d.mapRenders++; }); }catch(e){}
      LM.forEach(lm => {
        const build = LM_BUILDERS[lm.id];
        if(!build) return;
        // 逐地标隔离：单个模型构建/挂载失败只标记 failed（兜底按它补位），
        // 不计入全局 buildErrors、不连累其余 9 个
        let model = null;
        try{ model = build(); }catch(e){ lm3d.failed[lm.id] = true; }
        if(!model){ lm3d.failed[lm.id] = true; return; }
        try{
          const rtc = MTP.Creator.createRTCGroup([lm.lng, lm.lat]);
          try{ const pool = lmGlowPool(lm); if(pool) rtc.add(pool); }catch(e){}
          // 本轮整体放大：除 IFS 外 9 个地标在模型外套一层等比缩放组
          // （绕地面锚点均匀缩放，占地与高度同涨；正系数缩放行列式为正，
          // 不影响手性自检）。GLB 升级件挂在 model 内部，同样被这层放大覆盖。
          let root = model;
          const ms = lmScale(lm.id);
          if(ms !== 1){
            const sg = new THREE.Group();
            sg.scale.setScalar(ms);
            sg.add(model);
            root = sg;
          }
          const rot = lmFrameRot(lm.id);
          if(rot){
            // 旧帧模型经包装组纯旋转转到插件帧（行列式 +1，无镜像校正组）
            const wrap = new THREE.Group();
            wrap.rotation.y = rot;
            wrap.add(root);
            rtc.add(wrap);
          } else {
            rtc.add(root); // IFS / 橘子洲已按插件帧建模，直接挂入
          }
          scene.addObject(rtc);
          lm3d.groups.push(rtc);
          lm3d.models[lm.id] = model;
        }catch(e){ lm3d.failed[lm.id] = true; }
      });
      // 真模型已建成的地标从兜底数据里摘除（兜底源若已先行创建）
      try{ refreshBaseFallback(); }catch(e){}
      /* ---------- 手性 + 朝向一次性自检（本轮新增，离线验算的运行时复核） ----------
         1) 行列式：每个模型从自身到 RTC 锚点的整条变换链，局部矩阵
            行列式逐个验正——链上只要有一处负值即存在镜像（文字反读）；
         2) 不对称标记点：IFS 雨棚 z 必须在裙楼中心以南（+Z 侧）、KAWS 必须
            居于 T1（西）与 T2（东）之间、T1 在 T2 以西（与 OSM 占地一致）。
         （橘子洲问天台为轴对称台体、无朝向标记点，只走行列式一条。） */
      try{
        const chk = { detMin: Infinity, ok: true, notes: [] };
        lm3d.groups.forEach(gr => {
          gr.updateMatrixWorld(true);
          gr.traverse(o => {
            if(o.matrix){ const d = o.matrix.determinant(); if(d < chk.detMin) chk.detMin = d; }
          });
        });
        if(!(chk.detMin > 0)){ chk.ok = false; chk.notes.push("negative-determinant"); }
        const im = lm3d.models.ifs;
        if(im && im.userData.chk){
          const c = im.userData.chk;
          if(!(c.t1x < c.t2x)){ chk.ok = false; chk.notes.push("ifs-tower-order"); }
          if(!(c.canopyZ > c.podiumZ)){ chk.ok = false; chk.notes.push("ifs-canopy-not-south"); }
          if(!(c.kawsX > c.t1x && c.kawsX < c.t2x)){ chk.ok = false; chk.notes.push("ifs-kaws-not-between"); }
        }
        chk.detMin = Math.round(chk.detMin * 1000) / 1000;
        lm3d.selfCheck = chk;
        if(window.console && console.info) console.info("[lm3d] 手性/朝向自检", chk);
        if(!chk.ok) lm3d.buildErrors++;
      }catch(e){ lm3d.buildErrors++; }
      if(lm3d.buildErrors > 0) return; // 建模/自检有异常：不置 added，交给看门狗切兜底
      lm3d.added = true;
      // 通关彩蛋建筑与地标共用同一插件场景（独立 try，失败不影响地标健康判定）
      try{ buildEggModels(); eggPlaceAll(); eggInitHooks(); }catch(e){}
      // 通关圣诞氛围的 3D 部分（十棵树/巨树/道具）同场景预建，visible 由
      // finaleDone 决定——通关前全部隐藏、地图上不留痕迹（独立 try）
      try{ buildXmasModels(); xmasPlaceAll(); }catch(e){}
      [600, 1800, 3600].forEach(ms => setTimeout(ensurePluginLayerOrder, ms));
      // 公开模型升级（异步、逐地标独立）：不阻塞、不参与上面的健康判定
      try{ LM.forEach(lm => upgradeLandmarkGlb(lm)); }catch(e){}
    }
    /* 插件图层默认加在所有图层最上方；把它挪到名字标注层之下，
       保证 10 个地标名字永远压在模型之上、不会被塔身挡住。 */
    function ensurePluginLayerOrder(){
      if(!navMap || lm3d.fallbackOn || !lm3d.scene) return;
      try{
        if(!navMap.getLayer(PLUGIN_LAYER_ID) || !navMap.getLayer("lm-labels")) return;
        const layers = (navMap.getStyle() && navMap.getStyle().layers) || [];
        const pi = layers.findIndex(l => l.id === PLUGIN_LAYER_ID);
        const li = layers.findIndex(l => l.id === "lm-labels");
        if(pi >= 0 && li >= 0 && pi > li) lm3d.scene.layerBeforeTo("lm-labels");
      }catch(e){}
    }

    /* ============================================================
       兜底模型：fill-extrusion 分部件模型（上一版已验证可显示的方案）
       Three 自定义图层在真机上不健康时由看门狗自动启用，保证 10 个地标
       永远有模型可见。部件按地标招牌形象拆分、逐件配色（玻璃蓝塔身 /
       花岗岩石材 / 金瓦 / 红墙 / 珍珠白花瓣壳 / 粉色摩天轮等），带基座高度，
       与 Three 版共用同一锚点坐标与同一套占地剔除。
       部件格式 r: [dx米, dy米, 宽, 深, 基座高, 顶高, 颜色]；c: [dx, dy, 半径, 基座高, 顶高, 颜色]
       ============================================================ */
    const LM_PARTS = {
      ifs: { r: [
        [0, 6, 142, 84, 0, 21, "#5d7186"], [-4, 2, 112, 62, 21, 30, "#54687f"],
        [-33, -8, 46, 46, 0, 235, "#7d94ab"], [-33, -8, 41, 41, 235, 352, "#7590a9"], [-33, -8, 36, 36, 352, 430, "#7e99b3"], [-33, -8, 20, 20, 430, 452, "#e8c96a"],
        [33, -14, 40, 40, 0, 164, "#6f879f"], [33, -14, 36, 36, 164, 246, "#7590a9"], [33, -14, 31, 31, 246, 293, "#7e99b3"], [33, -14, 17, 17, 293, 315, "#e8c96a"] ] },
      juzizhou: { r: [
        [0, 0, 96, 70, 0, .7, "#8f979e"],
        [0, 0, 48, 34, .7, 1.5, "#b3a29b"], [0, 0, 46, 32, 1.5, 4.9, "#c9bab2"],
        [0, -20, 14, 7, 0, 2.4, "#b3a29b"],
        [0, 3, 36, 24, 4.9, 5.6, "#b3a29b"], [0, 3, 34, 22, 5.6, 8.55, "#c9bab2"],
        [0, 3, 11, 9, 8.55, 9.15, "#b3a29b"], [0, 3, 7.6, 5.6, 9.15, 11.75, "#e6dbc4"],
        [0, 3, 11.8, 9.6, 11.75, 13.4, "#3d5470"], [0, 3, 5.2, 3.8, 13.4, 14.8, "#e6dbc4"],
        [0, 3, 7.2, 5.8, 14.8, 16.4, "#3d5470"], [0, 3, 1.2, 1.2, 16.4, 17.6, "#c9a227"] ] },
      buxingjie: { r: [
        [0, 0, 12, 12, 0, .8, "#7b838a"], [0, 0, 7.8, 7.8, .8, 5.4, "#9aa1a6"],
        [0, 0, 5.8, 5.8, 5.4, 8.2, "#7b838a"], [0, 0, 3.4, 3.4, 8.2, 15.5, "#a8742f"],
        [0, 0, 2, 2, 15.5, 17.6, "#a8742f"],
        [-7.6, -20, 1.7, 1.7, 0, 11.5, "#a03c2a"], [7.6, -20, 1.7, 1.7, 0, 11.5, "#a03c2a"],
        [0, -20, 18.6, 2.1, 8.6, 10.3, "#a03c2a"], [0, -20, 13.6, 1.9, 11.3, 12.8, "#a03c2a"],
        [0, -20, 15.5, 3.2, 12.8, 14.4, "#d9a441"] ] },
      dufu: { r: [
        [0, 0, 38, 26, 0, 1.6, "#6b6156"],
        [0, 0, 27, 18, 1.6, 6, "#e6dbc4"], [0, 0, 34.5, 25.5, 6, 7.6, "#33506e"],
        [0, 0, 23.4, 15.5, 7.3, 11.7, "#e6dbc4"], [0, 0, 30.9, 23, 11.7, 13.3, "#33506e"],
        [0, 0, 19.8, 13, 13, 17.4, "#e6dbc4"], [0, 0, 27.3, 20.5, 17.4, 19, "#33506e"],
        [0, 0, 16.2, 10.5, 18.7, 23.1, "#e6dbc4"], [0, 0, 23.7, 18, 23.1, 24.7, "#33506e"],
        [0, 0, 1.6, 1.6, 24.7, 28, "#c9a227"] ] },
      tianxin: { r: [
        [0, 0, 62, 13.5, 0, 9.5, "#8a765c"], [0, 0, 63, 14.5, 9.5, 10.2, "#6e5c46"],
        [0, 0, 14.5, 10.5, 10.2, 14.8, "#e6dbc4"], [0, 0, 19, 15, 14.8, 16.6, "#7d5130"],
        [0, 0, 9, 7, 16.6, 20.4, "#e6dbc4"], [0, 0, 13, 11, 20.4, 22.2, "#7d5130"],
        [-21, 0, 10.5, 8.5, 10.2, 14, "#e6dbc4"], [-21, 0, 15, 13, 14, 15.8, "#7d5130"],
        [21, 0, 10.5, 8.5, 10.2, 14, "#e6dbc4"], [21, 0, 15, 13, 14, 15.8, "#7d5130"] ] },
      yuelu: { r: [
        [0, 0, 9, 7.4, 5, 5.6, "#8d8578"], [0, 0, 5.9, 4.5, 5.6, 8.3, "#a0522d"],
        [0, 0, 10.6, 8.4, 8.3, 10.1, "#2e7d5b"], [0, 0, 4.3, 3.4, 10.1, 11.9, "#b0402c"],
        [0, 0, 7.6, 6, 11.9, 13.5, "#2e7d5b"] ],
        c: [ [0, 0, 26, 0, 5, "#1d4630"],
             [-14, 7, 3.2, 5, 9.5, "#c23b2a"], [15, -5, 3.2, 5, 9.5, "#e2574c"], [10, 11, 2.8, 5, 9, "#c23b2a"] ] },
      bowuyuan: { r: [
        [0, 0, 78, 40, 0, 16, "#9a8a76"], [-47, 2, 17, 32, 0, 9, "#8a7a64"], [47, 2, 17, 32, 0, 9, "#8a7a64"],
        [-2, 0, 64, 37, 16, 19.5, "#6d573c"], [-8, -1, 30, 21, 19.5, 24, "#52402a"],
        [14, 2, 15, 16, 19.5, 23, "#52402a"] ] },
      kaifu: { r: [
        [0, 0, 46, 34, 0, 1, "#6e2a1e"],
        [0, -10.5, 15, 6.5, 1, 6, "#b0402c"], [0, -10.5, 18.5, 9.5, 6, 8.6, "#d9a441"],
        [0, 4.5, 21, 13, 1, 8, "#b0402c"], [0, 4.5, 27, 18.5, 8, 10, "#d9a441"],
        [0, 4.5, 13.5, 8.5, 8, 12.5, "#b0402c"], [0, 4.5, 19, 13.5, 12.5, 15, "#d9a441"],
        [-16.5, 6, 10, 8, 1, 5.5, "#b0402c"], [-16.5, 6, 13, 11, 5.5, 7.6, "#d9a441"],
        [16.5, 6, 10, 8, 1, 5.5, "#b0402c"], [16.5, 6, 13, 11, 5.5, 7.6, "#d9a441"] ] },
      meixi: { r: [ [2, -19.5, 15, 2.2, 1.2, 5.8, "#31435c"] ],
        c: [ [0, 0, 28, 0, 1.6, "#5d6a76"],
             [-4, 0, 17, 1.6, 24, "#dfe9f2"], [15, 3, 13, 1.6, 18, "#d3e0ec"], [-19, 5, 9.5, 1.6, 12, "#e8eff6"] ] },
      shijie: { r: [
        [-16, 0, 22, 11, 0, 1, "#5d6a76"], [-16, 0, 33, 2, 1, 34, "#ff5da2"],
        [-16, 0, 4.5, 4.5, 15, 19.5, "#ffb45e"],
        [17, 0, 9, 9, 0, 10, "#d8c9a3"], [17, 0, 6.5, 6.5, 10, 19, "#d8c9a3"],
        [17, 0, 4, 4, 19, 27, "#d8c9a3"], [17, 0, 1.6, 1.6, 27, 33.5, "#d8c9a3"] ] }
    };
    function circlePoly(lng, lat, dxM, dyM, rM){
      const c = offsetLngLat(lng, lat, dxM, dyM);
      const pts = [];
      for(let i = 0; i <= 28; i++){
        const a = i / 28 * Math.PI * 2;
        pts.push(offsetLngLat(c[0], c[1], Math.cos(a) * rM, Math.sin(a) * rM));
      }
      return pts;
    }
    // 兜底部件色提亮：与真模型的泛光处理对齐（夜里被灯洗亮的浅色石面）
    function brightHex(hex, f){
      const n = parseInt(hex.slice(1), 16);
      const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
      return "#" + ((1 << 24) + (Math.round(r) << 16) + (Math.round(g) << 8) + Math.round(b)).toString(16).slice(1);
    }
    function lmFallbackData(onlyIds){
      const feats = [];
      LM.forEach(lm => {
        if(onlyIds && onlyIds.indexOf(lm.id) < 0) return;
        const spec = LM_PARTS[lm.id]; if(!spec) return;
        const fs = lmScale(lm.id); // 兜底部件与真模型同系数放大（偏移/尺寸/基座高/顶高一并缩放）
        (spec.r || []).forEach(p => {
          feats.push({ type:"Feature",
            geometry:{ type:"Polygon", coordinates:[ rectPoly(lm.lng, lm.lat, p[2] * fs, p[3] * fs, 0, p[0] * fs, p[1] * fs) ] },
            properties:{ b:p[4] * fs, h:p[5] * fs, c:brightHex(p[6], 1.24) } });
        });
        (spec.c || []).forEach(p => {
          feats.push({ type:"Feature",
            geometry:{ type:"Polygon", coordinates:[ circlePoly(lm.lng, lm.lat, p[0] * fs, p[1] * fs, p[2] * fs) ] },
            properties:{ b:p[3] * fs, h:p[4] * fs, c:brightHex(p[5], 1.24) } });
        });
      });
      return { type:"FeatureCollection", features: feats };
    }
    /* 兜底模式下的地面光晕：只给当前走 extrusion 的地标（真模型地标用 three 光池，
       两者互斥不叠加）；数据随 refreshBaseFallback 一起刷新 */
    function lmGlowData(){
      let ids = baseFallbackIds();
      if(lm3d.fallbackOn) ids = LM.map(l => l.id);
      return { type:"FeatureCollection",
        features: LM.filter(l => ids.indexOf(l.id) >= 0).map(lm => ({ type:"Feature",
          geometry:{ type:"Point", coordinates:[lm.lng, lm.lat] }, properties:{ id: lm.id } })) };
    }
    function ensureLmGlowLayer(){
      if(!navMap || !mapOK) return;
      try{
        if(!navMap.getSource("lm-glow")){
          navMap.addSource("lm-glow", { type:"geojson", data: lmGlowData() });
        } else {
          navMap.getSource("lm-glow").setData(lmGlowData());
        }
        if(!navMap.getLayer("lm-glow")){
          const before = navMap.getLayer("lm-fallback-3d") ? "lm-fallback-3d"
            : (navMap.getLayer("lm-labels") ? "lm-labels" : undefined);
          navMap.addLayer({ id:"lm-glow", type:"circle", source:"lm-glow",
            paint:{ "circle-radius":["interpolate",["linear"],["zoom"],11,34,14,62,17,120],
              "circle-color":"#ffbe6e", "circle-opacity":.34, "circle-blur":1 } }, before);
        }
      }catch(e){}
    }
    const LM_PILOT_IDS = ["ifs", "juzizhou"];
    /* 非试点 8 个地标的兜底模型：只给「当前没有插件真模型」的地标生成
       （baseFallbackIds 动态计算）——真模型建成后自动从兜底数据摘除、
       单个模型构建失败时自动补位，每个地标永远有且只有一个模型。
       试点两个走 enableExtrusionFallback 的应急源，不在此列。 */
    function baseFallbackIds(){
      return LM.filter(l => LM_PILOT_IDS.indexOf(l.id) < 0 && !lm3d.models[l.id]).map(l => l.id);
    }
    function refreshBaseFallback(){
      if(!navMap || !navMap.getSource("lm-fallback")) return;
      try{ navMap.getSource("lm-fallback").setData(lmFallbackData(baseFallbackIds())); }catch(e){}
      try{ if(navMap.getSource("lm-glow")) navMap.getSource("lm-glow").setData(lmGlowData()); }catch(e){}
    }
    let baseFallbackOn = false;
    function enableBaseFallback(){
      if(baseFallbackOn || !navMap || !mapOK) return;
      baseFallbackOn = true;
      try{
        if(!navMap.getSource("lm-fallback")){
          navMap.addSource("lm-fallback", { type:"geojson",
            data: lmFallbackData(baseFallbackIds()) });
        }
        if(!navMap.getLayer("lm-fallback-3d")){
          const before = navMap.getLayer("lm-labels") ? "lm-labels" : undefined;
          navMap.addLayer({ id:"lm-fallback-3d", type:"fill-extrusion", source:"lm-fallback",
            paint:{ "fill-extrusion-color":["get","c"], "fill-extrusion-height":["get","h"],
              "fill-extrusion-base":["get","b"], "fill-extrusion-opacity":.97,
              "fill-extrusion-vertical-gradient": true } }, before);
        }
      }catch(e){}
      ensureLmGlowLayer();
    }
    /* 应急兜底：只有看门狗判定插件模型层整体不健康时才启用——
       非试点 8 个恢复常驻兜底全量数据（见上），IFS / 橘子洲走下面的
       应急源，保证 10 个地标永不空屏。 */
    function enableExtrusionFallback(){
      if(lm3d.fallbackOn || !navMap || !mapOK) return;
      lm3d.fallbackOn = true;
      // 摘掉不健康的插件模型，避免它日后恢复时与兜底模型重叠穿插：
      // 先把试点模型移出 MapScene 世界（几何随之释放），再尝试摘图层——
      // 插件若在下一帧把空图层补加回来，场景里已无模型、渲染为空，无害。
      try{ lm3d.groups.forEach(g => { try{ lm3d.scene.removeObject(g); }catch(e){} }); }catch(e){}
      lm3d.groups = [];
      // 插件模型全数摘除后，非试点 8 个的常驻兜底要恢复全量数据
      lm3d.models = {};
      try{ enableBaseFallback(); refreshBaseFallback(); }catch(e){}
      try{ if(navMap.getLayer(PLUGIN_LAYER_ID)) navMap.removeLayer(PLUGIN_LAYER_ID); }catch(e){}
      try{
        if(!navMap.getSource("lm-pilot-fallback")){
          navMap.addSource("lm-pilot-fallback", { type:"geojson", data: lmFallbackData(LM_PILOT_IDS) });
        }
        if(!navMap.getLayer("lm-pilot-fallback-3d")){
          const before = navMap.getLayer("lm-labels") ? "lm-labels" : undefined;
          navMap.addLayer({ id:"lm-pilot-fallback-3d", type:"fill-extrusion", source:"lm-pilot-fallback",
            paint:{ "fill-extrusion-color":["get","c"], "fill-extrusion-height":["get","h"],
              "fill-extrusion-base":["get","b"], "fill-extrusion-opacity":.97,
              "fill-extrusion-vertical-gradient": true } }, before);
        }
      }catch(e){}
      ensureLmGlowLayer();
      // 彩蛋建筑在兜底模式下改走 extrusion 版本（通关前 sync 内部会自行跳过）
      try{ syncEggFallback(); }catch(e){}
      // 通关圣诞氛围的 3D 部分在兜底模式下同样改走 extrusion 版本
      try{ syncXmasFallback(); }catch(e){}
      try{ navMap.triggerRepaint(); }catch(e){}
    }

    /* ---------- 运行时看门狗：模型与名字的自动自检 + 兜底 ----------
       地图 load 后分两次检查（4.5s / 9.5s），全程静默，不给用户弹任何错误：
       · 插件试点层未建成 → 补建一次；
       · 名字层缺失 → 重建；仍缺失 → HTML Marker 标注；
       · 热区缺失 → 重建；
       · 插件层未建成 / 图层未出现 / postRender 一次都没触发（地图在画而插件
         没画）/ 引擎或整体自检报错 → 全部地标切 extrusion 兜底（8 个走
         常驻兜底源恢复全量、2 个试点走应急源）；单个模型构建失败不触发
         本条，它在 addLandmark3DLayer 里已被逐地标隔离、由常驻兜底补位。 */
    let lmWatchStarted = false, lmGraceUsed = false;
    function scheduleLmWatchdog(){
      if(lmWatchStarted) return;
      lmWatchStarted = true;
      setTimeout(()=>{ if(!lm3d.fallbackOn && !lm3d.added) addLandmark3DLayer(); }, 2200);
      const check = () => {
        if(!mapOK || !navMap) return;
        if(!navMap.getLayer("lm-labels") && !htmlLabelsOn){
          buildLabelLayer();
          if(!navMap.getLayer("lm-labels")) buildHtmlLabels();
        }
        if(!navMap.getLayer("lm-hit")) buildHitLayer();
        ensurePluginLayerOrder();
        if(lm3d.fallbackOn) return;
        const layerOn = !!navMap.getLayer(PLUGIN_LAYER_ID);
        const healthy = !!window.MTP && !!window.THREE && lm3d.added && layerOn &&
          lm3d.renders > 0 && lm3d.renderErrors === 0 && lm3d.buildErrors === 0;
        if(healthy) return;
        // 插件已建成但 postRender 还没触发过：先给一次重绘宽限，下一轮再判
        if(lm3d.added && lm3d.renders === 0 && lm3d.renderErrors === 0 &&
           lm3d.buildErrors === 0 && !lmGraceUsed){
          lmGraceUsed = true;
          try{ navMap.triggerRepaint(); }catch(e){}
          return;
        }
        enableExtrusionFallback();
      };
      setTimeout(check, 4500);
      setTimeout(check, 9500);
    }

    