"use strict";
/* ============================================================
       大结局：全图变身圣诞雪夜
       ============================================================ */
    let finaleDone = false;
    /* 大结局编排（仅「本局刚集齐第 10 棵」触发一次；已集齐状态重新进页
       只恢复庆典氛围，不重演飞行——见初始化处 finaleDone 的直接赋值）：
       雪夜变身 → 镜头平滑飞到橘子洲上方（用户定版视角：洲在左、湘江
       横贯、隔江望杜甫江阁/天心阁）→ 到位后盛放烟花约 10 秒 → 烟花
       开始 3 秒后信封出现在屏幕中央 → 盛放结束烟花转低频余兴不断档 */
    const FW_VIEW = { center:[112.962, 28.186], zoom:14.0, pitch:55, bearing:-6 };
    function lockMapGestures(lock){
      if(!mapOK || !navMap) return;
      try{
        ["dragPan","scrollZoom","touchZoomRotate","doubleClickZoom","boxZoom","keyboard","dragRotate","touchPitch"]
          .forEach(h => { if(navMap[h]) lock ? navMap[h].disable() : navMap[h].enable(); });
      }catch(e){}
    }
    function startGrandShow(){
      const now = performance.now();
      life.showUntil = now + 10000;          // 盛放约 10 秒
      life.showNext = now;                   // 立刻第一发
      life.showSeq = 0;
      life.nextFw = now + 15000;             // 盛放收尾后转低频余兴（12–20 秒一发）
      setTimeout(showEnvelope, 3000);        // 烟花开始 3 秒后，信封出现在屏幕中央
    }
    function finaleFlyToShow(){
      let begun = false;
      const begin = () => { if(begun) return; begun = true; lockMapGestures(false); startGrandShow(); };
      if(mapOK && navMap){
        lockMapGestures(true);               // 飞行期间锁住地图手势，防误触打断
        let ended = false;
        const onEnd = () => { if(ended) return; ended = true; begin(); };
        try{
          navMap.once("moveend", onEnd);
          navMap.flyTo({ center: FW_VIEW.center, zoom: FW_VIEW.zoom, pitch: FW_VIEW.pitch,
            bearing: FW_VIEW.bearing, duration: 2500, curve: 1.25, essential: true });
        }catch(e){ onEnd(); }
        setTimeout(onEnd, 3400);             // 兜底：moveend 万一不来也不卡住编排
      } else {
        begin();                             // 无地图（兜底模式）时直接进烟花+信封
      }
    }
    function grandFinale(){
      if(finaleDone) return;
      finaleDone = true;
      try{ bgmOnFinale(); }catch(e){} // 背景音乐在此刻交叉淡化切到欢快版
      document.body.classList.add("finale-on");
      try{ activateEggs(); }catch(e){} // 通关彩蛋建筑在此刻才出现在地图上
      try{ activateXmas(); }catch(e){} // 通关圣诞氛围（十棵树回地图/巨树/道具/积雪配色）同一刻亮相，飞镜途中巨树已点亮
      try{ applySnowGround(); }catch(e){}
      const hint = $("#mapHint");
      if(hint) hint.textContent = "✦ 圣诞快乐！整座长沙都为你亮起来了";
      if(mapOK && navMap){
        try{
          if(navMap.getLayer("road-glow")) navMap.setPaintProperty("road-glow", "line-opacity", .65);
        }catch(e){}
      }
      setSnowLevel(225, .95);
      toast("🎉 10 棵圣诞树集齐！长沙变成圣诞雪夜啦");
      finaleFlyToShow();
      /* 不要在这里 scrollIntoView：CTA 本就绝对定位在可视区内，而在
         position:fixed + overflow:hidden 的全屏壳里，scrollIntoView 会在
         移动端 WebView 里把整个页面平移出去（右侧/底部留黑边、内容被裁），
         且壳内无滚动可恢复。 */
    }

    /* ---------- snow（只在集齐 10 棵树后才飘：收集阶段地图纯净无雪） ---------- */
    const snowCv = $("#snowCanvas"), sctx = snowCv.getContext("2d");
    let snowFlakes = [], snowRunning = false;
    let snowCount = 130, snowAlpha = .92;
    function sizeSnow(){
      snowCv.width = innerWidth; snowCv.height = innerHeight;
    }
    function makeFlake(){
      // 大小分层：近景大片（约 38%）个头大、落得快、横漂明显；远景小片
      // 细碎慢落——两层同屏才有纵深，不再是均匀一层米粒
      const near = Math.random() < .38;
      return { x: Math.random()*snowCv.width, y: Math.random()*snowCv.height,
        r: near ? 2.1 + Math.random()*1.6 : .8 + Math.random()*1.3,
        v: near ? 1.1 + Math.random()*1.2 : .45 + Math.random()*.7,
        ph: Math.random()*6.28, sw: .4+Math.random()*.9, near: near };
    }
    function startSnow(){
      if(snowRunning) return;
      if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      snowRunning = true;
      snowCv.classList.add("on");
      sizeSnow();
      snowFlakes = Array.from({length:snowCount}, makeFlake);
      (function loop(t){
        if(!snowRunning) return;
        sctx.clearRect(0,0,snowCv.width,snowCv.height);
        // 微风横漂：全局缓变风（周期约 40 秒）+ 每片自身摆动，近景片受风更明显
        const wind = .22 + .3 * Math.sin(t * .00016);
        snowFlakes.forEach(f=>{
          f.y += f.v; f.ph += .012;
          f.x += Math.sin(f.ph)*f.sw*.5 + wind * f.r * .35;
          if(f.y > snowCv.height+6){ f.y = -6; f.x = Math.random()*snowCv.width; }
          if(f.x > snowCv.width + 6) f.x = -6;
          if(f.x < -6) f.x = snowCv.width + 6;
        });
        // 两遍绘制：远景片先以低透明垫底，近景片再以全透明压上（纵深）
        sctx.fillStyle = "rgba(255,255,255," + (snowAlpha * .68) + ")";
        snowFlakes.forEach(f=>{ if(f.near) return; sctx.beginPath(); sctx.arc(f.x, f.y, f.r, 0, 6.29); sctx.fill(); });
        sctx.fillStyle = "rgba(255,255,255," + snowAlpha + ")";
        snowFlakes.forEach(f=>{ if(!f.near) return; sctx.beginPath(); sctx.arc(f.x, f.y, f.r, 0, 6.29); sctx.fill(); });
        requestAnimationFrame(loop);
      })();
    }
    /* 调雪量/浓度：只由 grandFinale（及已集齐状态进图时）以 225 片、
       alpha .95 调用（本轮在原 150 片基础上加密约 50%）。已运行时只
       增删雪花，不重启循环。 */
    function setSnowLevel(n, a){
      snowCount = n; snowAlpha = a;
      if(!snowRunning){ startSnow(); return; }
      while(snowFlakes.length < n) snowFlakes.push(makeFlake());
      if(snowFlakes.length > n) snowFlakes.length = n;
    }
    addEventListener("resize", ()=>{ if(snowRunning) sizeSnow(); });

    /* ============================================================
       通关彩蛋建筑 ×3：蓝湾国际广场 + 威哥的菜 + 坛子李自助烤肉（潮宗街店）
       共同规则：只在集齐 10 棵树（finaleDone）后出现——通关前模型
       不可见、气泡不挂载、占地不剔除、地名标注不建层，地图上不留
       任何痕迹；通关后模型、地名标注（与地标 lm-labels 同款）、气泡
       同步出现。模型整体放大（EGG_SCALE）并带与地标同款的夜晚泛光
       （立面洗光渐变 + 窗光自发光 + 脚下地面光池）。建模走现有 three 插件层（与地标同一场景、
       同一插件帧：+X 东 / +Y 上 / +Z 南，正面朝 +Z），造型方法参照
       已引进的参数工厂与地标建模约定（lmFacade/glassFacade/lmBox）。
       落点先吸附到锚点附近最近的真实建筑 footprint 质心（运行时查
       buildings-3d 已渲染特征），吸附不到就落在锚点坐标上。
       插件层整体不健康切兜底时，彩蛋改走 fill-extrusion 版本
       （syncEggFallback），第 8 层亮带在兜底里是独立的分层部件。
       气泡为 DOM 覆盖层（#eggBubbles），随地图 render 事件按投影
       锚定，只在 zoom≥18 且建筑在画面内时显示，缩回低 zoom 即隐藏。
       ============================================================ */
    const EGG_DEFS = [
      { id:"lanwan", kind:"tower", name:"蓝湾国际", anchor:[112.9785, 28.1645], snapR:170,
        foot:{ w:64, d:52 }, bubbleH:25.5, bubbleDy:-8, people:3, setW:252,
        lines:["没了佳佳，我们的工作效率降低了一万倍。",
               "我志明真真是有眼无珠，亏待了佳佳。"] },
      { id:"weige", kind:"restaurant", name:"威哥的菜", anchor:[112.986, 28.156], snapR:230,
        foot:{ w:30, d:24 }, bubbleH:1.6, bubbleDy:-7, people:2, setW:196,
        lines:["佳佳真是金牌运营，太牛逼了。"] },
      { id:"tanzili", kind:"restaurant", name:"坛子李自助烤肉", anchor:[112.9735, 28.2095], snapR:150,
        foot:{ w:30, d:24 }, bubbleH:1.6, bubbleDy:-7, people:2, setW:216,
        lines:["佳佳大美妞，什么时候来我们这里玩呀。"] }
    ];
    /* 整体放大（与地标 LM_SCALE 同法：模型外套等比缩放组，占地剔除、
       兜底部件、光池半径、气泡锚高一并按系数缩放）：蓝湾是高层，取
       1.45 避免与邻楼穿模；威哥是小餐馆，取上限 1.6 保证看得清。 */
    const EGG_SCALE = { lanwan: 1.45, weige: 1.6, tanzili: 1.6 };
    function eggScale(id){ return EGG_SCALE[id] || 1; }
    const egg3d = { built:false, roots:{}, groups:{}, pools:{}, pos:{}, snapped:{}, snapTries:0, hooks:false };
    EGG_DEFS.forEach(e => { egg3d.pos[e.id] = e.anchor; });

    /* 第 8 层整层亮带材质：暖光窗格纹理（竖向分格 + 每扇窗亮度微差），
       map 与 emissiveMap 同图同种子，保证整层一眼可辨 */
    function eggLitBandMat(seed){
      const draw = x => {
        const rnd = mulberry(seed);
        x.fillStyle = "#3a2c18"; x.fillRect(0, 0, 256, 64);
        for(let c = 0; c < 16; c++){
          const l = .82 + rnd() * .3;
          x.fillStyle = "rgb(" + Math.round(255 * l) + "," + Math.round(196 * l) + "," + Math.round(118 * l) + ")";
          x.fillRect(c * 16 + 1.5, 5, 13, 54);
        }
      };
      const mk = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
        if(THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; else if(THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; };
      return new THREE.MeshStandardMaterial({ map: mk(lmCanvas(256, 64, draw)), emissiveMap: mk(lmCanvas(256, 64, draw)),
        emissive: new THREE.Color("#ffb45e"), emissiveIntensity: 2.2, roughness: .4, metalness: .1 });
    }
    function buildLanwanModel(){
      // 蓝湾国际广场：32 层板塔结合写字楼 + 4 层裙楼（层高 3.4m，总高
      // 108.8m），造型参照 IFS 的双体量+裙楼构成。深色玻璃幕墙、零星
      // 窗光压到约 4%；全楼只有第 8 层整层亮暖光——第 8 层位于裙楼
      // 之上塔身第 4 层（基高 23.8m、顶高 27.2m），用整圈略外凸的
      // 亮带几何单独建模，不依赖贴图行数对齐。
      const g = new THREE.Group();
      const FH = 3.4, POD_H = FH * 4, TWR_H = FH * 28; // 裙楼 4 层 + 塔身 28 层 = 32 层
      const roofM = lmMat("#1d2735", { rough:.95 });
      const stripM = lmMat("#3d4c61", { emissive:"#9fc8ee", ei:.75 });
      const podSide = lmFacade({ base:"#3d4c61", cols:14, rows:4, lit:.3, seed:71, glass:true });
      const podFront = lmFacade({ base:"#46586c", cols:14, rows:4, lit:.42, seed:73, glass:true, door:true });
      g.add(facadeBox(46, POD_H, 34, podSide, roofM, podFront, 0, 0, 0, 1));
      // 裙楼基座一圈暖色上洗光带（与地标基座灯带同语言：是泛光灯打亮的
      // 立面受光，不是开窗灯；塔身窗光仍压在约 4%，第 8 层依然是全楼唯一亮层）
      g.add(lmBox(46.7, .55, 34.7, lmMat("#6b5836", { emissive:"#ffca7a", ei:1.15 }), 0, .12, 0));
      const slabM = glassFacade({ base:"#2c3d55", cols:9, rows:28, lit:.04, seed:79 });
      const pointM = glassFacade({ base:"#31435c", cols:6, rows:28, lit:.04, seed:83 });
      g.add(facadeBox(28, TWR_H, 15, slabM, roofM, null, -8, POD_H, 0, 1));  // 板楼（西）
      g.add(facadeBox(16, TWR_H, 17, pointM, roofM, null, 14, POD_H, 0, 1)); // 点式塔楼（东）
      // 第 8 层亮带：整圈外凸 .7m，板楼与塔楼各绕一圈
      const bandM = eggLitBandMat(89);
      const bandY = POD_H + FH * 3; // 第 8 层基高 = 23.8m
      g.add(lmBox(28.7, FH, 15.7, bandM, -8, bandY, 0));
      g.add(lmBox(16.7, FH, 17.7, bandM, 14, bandY, 0));
      // 顶部收头：一圈极弱的冷白轮廓线，不抢第 8 层的戏
      g.add(lmBox(28.8, .8, 15.8, stripM, -8, POD_H + TWR_H - .8, 0));
      g.add(lmBox(16.8, .8, 17.8, stripM, 14, POD_H + TWR_H - .8, 0));
      return g;
    }
    function buildWeigeModel(){
      // 威哥的菜：程序化临街小餐馆——一层暖光店面 + 二层砖墙 + 红雨棚 +
      // 门口红灯笼；全店不出现任何文字/招牌。店面朝 +Z（南）。
      const g = new THREE.Group();
      const roofM = lmMat("#33291f", { rough:.95 });
      const shopM = lmFacade({ base:"#6e4f36", cols:7, rows:1, lit:.85, seed:97, glass:true, door:true });
      const sideM = lmFacade({ base:"#77573c", cols:4, rows:1, lit:.5, seed:101 });
      // 夜晚泛光提亮（与地标同款）：店面窗光自发光拉强、二层砖墙次之——
      // lmFacade 的洗光渐变本就在贴图里，这里只提 emissive 强度
      shopM.emissiveIntensity = 1.45; sideM.emissiveIntensity = 1.2;
      g.add(facadeBox(15, 3.4, 10.5, sideM, roofM, shopM, 0, 0, 0, 1));
      // 店面基座一道暖光带（泛光灯洗在门脸下沿的受光，同地标基座灯带）
      g.add(lmBox(13.2, .3, .28, lmMat("#6b5836", { emissive:"#ffca7a", ei:1.2 }), 0, .18, 5.32));
      const upM = lmFacade({ base:"#86644a", cols:6, rows:2, lit:.55, seed:103 });
      const upSideM = lmFacade({ base:"#7d5c3d", cols:4, rows:2, lit:.4, seed:107 });
      upM.emissiveIntensity = 1.25; upSideM.emissiveIntensity = 1.15;
      g.add(facadeBox(15, 5.2, 10.5, upSideM, roofM, upM, 0, 3.4, 0, 1));
      g.add(lmBox(15.9, .7, 11.4, roofM, 0, 8.6, 0));                        // 屋顶压边
      g.add(lmBox(12.5, 1.1, 8.6, lmMat("#2e2a33", { rough:.9 }), 0, 9.3, 0)); // 退台瓦顶
      // 红雨棚：斜搭在店面之上、向南探出（前端下倾）
      const awn = lmBox(13.5, .22, 3.4, lmMat("#8e2f26", { rough:.7 }), 0, 3.15, 6.6);
      awn.rotation.x = .3;
      g.add(awn);
      // 门口红灯笼 ×3：红球 + 金色小盖，暖自发光
      const lantM = new THREE.MeshStandardMaterial({ color:"#c22e20", emissive:"#ff5a2a", emissiveIntensity:1.15, roughness:.55 });
      const capM = lmMat("#d9a83c", { metal:.6, rough:.35 });
      [-5.6, 0, 5.6].forEach(x => {
        g.add(lmSph(.55, lantM, x, 2.45, 6.9));
        g.add(lmCyl(.2, .26, .22, capM, x, 3.0, 6.9, 8));
      });
      return g;
    }
    function buildTanziliModel(){
      // 坛子李自助烤肉（潮宗街店）：与威哥的菜同规格的临街餐馆小楼——
      // 一层暖光店面 + 二层砖墙 + 深色雨棚，门口摆一口标志性的大陶坛子
      // （坛腹 + 短颈 + 坛盖，无任何文字）。店面朝 +Z（南）。
      const g = new THREE.Group();
      const roofM = lmMat("#2f2721", { rough:.95 });
      const shopM = lmFacade({ base:"#74522f", cols:7, rows:1, lit:.88, seed:109, glass:true, door:true });
      const sideM = lmFacade({ base:"#7d5a39", cols:4, rows:1, lit:.5, seed:113 });
      shopM.emissiveIntensity = 1.45; sideM.emissiveIntensity = 1.2;
      g.add(facadeBox(15, 3.4, 10.5, sideM, roofM, shopM, 0, 0, 0, 1));
      g.add(lmBox(13.2, .3, .28, lmMat("#6b5836", { emissive:"#ffca7a", ei:1.2 }), 0, .18, 5.32));
      const upM = lmFacade({ base:"#8a6847", cols:6, rows:2, lit:.55, seed:127 });
      const upSideM = lmFacade({ base:"#81603e", cols:4, rows:2, lit:.4, seed:131 });
      upM.emissiveIntensity = 1.25; upSideM.emissiveIntensity = 1.15;
      g.add(facadeBox(15, 5.2, 10.5, upSideM, roofM, upM, 0, 3.4, 0, 1));
      g.add(lmBox(15.9, .7, 11.4, roofM, 0, 8.6, 0));                        // 屋顶压边
      g.add(lmBox(12.5, 1.1, 8.6, lmMat("#2e2a33", { rough:.9 }), 0, 9.3, 0)); // 退台瓦顶
      // 深色雨棚：斜搭在店面之上、向南探出（前端下倾）
      const awn = lmBox(13.5, .22, 3.4, lmMat("#4a3421", { rough:.7 }), 0, 3.15, 6.6);
      awn.rotation.x = .3;
      g.add(awn);
      // 门口大陶坛子：深褐釉陶——鼓腹（压扁球体）+ 短颈 + 坛盖，立在门前
      // 右侧；釉面带一点暖色自发光，夜里被门脸泛光照亮、一眼可认
      const jarM = new THREE.MeshStandardMaterial({ color:"#5a3a22", emissive:"#3a1e08", emissiveIntensity:.55, roughness:.38, metalness:.05 });
      const jarTrimM = lmMat("#8a6a35", { metal:.35, rough:.5 });
      g.add(lmSph(1.05, jarM, 5.1, 1.0, 6.9, 1, .95, 1));                    // 坛腹
      g.add(lmCyl(.52, .68, .5, jarM, 5.1, 1.85, 6.9, 16));                  // 短颈
      g.add(lmCyl(.62, .62, .16, jarTrimM, 5.1, 2.32, 6.9, 16));             // 坛盖
      g.add(lmSph(.16, jarTrimM, 5.1, 2.55, 6.9));                           // 盖钮
      // 坛子旁再添一盏暖灯，把陶坛轮廓从夜色里烘出来
      g.add(lmSph(.3, new THREE.MeshStandardMaterial({ color:"#ffb45e", emissive:"#ff9c3c", emissiveIntensity:1.6, roughness:.5 }), 3.6, 2.3, 6.9));
      return g;
    }
    function buildEggModels(){
      if(egg3d.built || !window.THREE) return;
      egg3d.built = true;
      EGG_DEFS.forEach(egg => {
        try{ egg3d.roots[egg.id] = egg.kind === "tower" ? buildLanwanModel()
          : egg.id === "tanzili" ? buildTanziliModel() : buildWeigeModel(); }
        catch(e){ egg3d.roots[egg.id] = null; }
      });
    }
    /* 地面光池：与地标 lmGlowPool 同一张径向渐变贴图、同参数——泛光灯
       落在模型脚下地面的柔和光晕（加色混合、无描边，不是光圈） */
    function eggGlowPool(egg){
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
      const R = Math.max(egg.foot.w, egg.foot.d) * eggScale(egg.id) * .68;
      const m = new THREE.Mesh(new THREE.CircleGeometry(R, 36),
        new THREE.MeshBasicMaterial({ map: lmPoolTex, transparent: true, opacity: .55,
          depthWrite: false, blending: THREE.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = .4;
      m.renderOrder = -1;
      m.visible = finaleDone; // 与模型同步：通关前不留任何痕迹
      return m;
    }
    function eggPlaceAll(){
      if(!lm3d.scene || lm3d.fallbackOn || !window.MTP) return;
      EGG_DEFS.forEach(egg => {
        const root = egg3d.roots[egg.id];
        if(!root) return;
        try{
          if(egg3d.groups[egg.id]){ try{ lm3d.scene.removeObject(egg3d.groups[egg.id]); }catch(e){} }
          const rtc = MTP.Creator.createRTCGroup(egg3d.pos[egg.id]);
          try{ const pool = eggGlowPool(egg); rtc.add(pool); egg3d.pools[egg.id] = pool; }catch(e){}
          root.visible = finaleDone; // 通关前模型不存在
          // 整体放大：模型外套一层等比缩放组（绕地面锚点均匀缩放，
          // 正系数行列式为正，不影响手性），与地标 LM_SCALE 同法
          const es = eggScale(egg.id);
          if(es !== 1){
            const sg = new THREE.Group();
            sg.scale.setScalar(es);
            sg.add(root);
            rtc.add(sg);
          } else {
            rtc.add(root);
          }
          lm3d.scene.addObject(rtc);
          egg3d.groups[egg.id] = rtc;
        }catch(e){}
      });
    }
    /* 落点吸附：锚点附近（屏幕 ±320px）真实建筑 footprint 质心中取最近
       的一个，距离须在 snapR 内；吸附不到返回 null、保持锚点坐标 */
    function eggSnapPos(egg){
      if(!mapOK || !navMap || !navMap.getLayer("buildings-3d")) return null;
      try{
        const pt = navMap.project(egg.anchor);
        const R = 320;
        const feats = navMap.queryRenderedFeatures([[pt.x - R, pt.y - R], [pt.x + R, pt.y + R]], { layers:["buildings-3d"] });
        let best = null, bestD = Infinity;
        feats.forEach(f => {
          const c = featureCentroid(f); if(!c) return;
          const d = Math.hypot((c[0] - egg.anchor[0]) * 111320 * Math.cos(egg.anchor[1] * Math.PI / 180),
                               (c[1] - egg.anchor[1]) * 111320);
          if(d < bestD){ bestD = d; best = c; }
        });
        if(best && bestD <= egg.snapR) return best;
      }catch(e){}
      return null;
    }
    function eggSnapRetry(force){
      // 通关后位置锁定，避免当着用户面挪楼；force 只在通关激活那一刻用
      if(!force && (finaleDone || egg3d.snapTries > 14)) return;
      let moved = false;
      EGG_DEFS.forEach(egg => {
        if(egg3d.snapped[egg.id]) return;
        const pos = eggSnapPos(egg);
        if(pos){ egg3d.snapped[egg.id] = true; egg3d.pos[egg.id] = pos; moved = true; }
      });
      if(!force) egg3d.snapTries++;
      if(moved) eggPlaceAll();
    }
    function eggInitHooks(){
      if(egg3d.hooks || !navMap) return;
      egg3d.hooks = true;
      try{ navMap.on("moveend", () => { eggSnapRetry(false); }); }catch(e){}
      try{ navMap.on("render", layoutEggBubbles); }catch(e){}
    }
    /* 兜底模式（插件层不健康）下的彩蛋 extrusion 版本：第 8 层亮带是
       独立分层部件（base/height 卡在第 8 层），餐馆是一层暖光 + 二层体量 */
    function eggFallbackData(){
      const feats = [];
      EGG_DEFS.forEach(egg => {
        const pos = egg3d.pos[egg.id] || egg.anchor;
        const es = eggScale(egg.id); // 兜底部件与真模型同系数放大（偏移/尺寸/基座高/顶高一并缩放）
        // 部件色提亮与地标兜底同系数（brightHex 1.24），与真模型的泛光观感对齐；
        // 第 8 层亮带本就是全亮暖色，不再提亮，保证它仍是全楼唯一亮层、一眼可辨
        const add = (dx, dy, w, d, b, h, c, raw) => feats.push({ type:"Feature",
          geometry:{ type:"Polygon", coordinates:[ rectPoly(pos[0], pos[1], w * es, d * es, 0, dx * es, dy * es) ] },
          properties:{ b: b * es, h: h * es, c: raw ? c : brightHex(c, 1.24) } });
        if(egg.kind === "tower"){
          add(0, 0, 46, 34, 0, 13.6, "#46586c");
          add(-8, 0, 28, 15, 13.6, 108.8, "#54687f");
          add(14, 0, 16, 17, 13.6, 108.8, "#5d7186");
          add(-8, 0, 28.8, 15.8, 23.8, 27.2, "#ffca7a", true);
          add(14, 0, 16.8, 17.8, 23.8, 27.2, "#ffca7a", true);
        } else {
          add(0, 0, 15, 10.5, 0, 3.4, "#c98a4a");
          add(0, 0, 15, 10.5, 3.4, 8.6, "#7d5c3d");
          add(0, 0, 15.9, 11.4, 8.6, 9.3, "#3a2f28");
          // 坛子李：门口大陶坛子在兜底里是一个门前小方块（dy 负 = 南侧门前）
          if(egg.id === "tanzili") add(5.1, -6.9, 2.0, 2.0, 0, 2.1, "#8a5a30");
        }
      });
      return { type:"FeatureCollection", features: feats };
    }
    function syncEggFallback(){
      if(!finaleDone || !lm3d.fallbackOn || !navMap || !mapOK) return;
      try{
        if(!navMap.getSource("egg-fallback")){
          navMap.addSource("egg-fallback", { type:"geojson", data: eggFallbackData() });
        } else {
          navMap.getSource("egg-fallback").setData(eggFallbackData());
        }
        if(!navMap.getLayer("egg-fallback-3d")){
          const before = navMap.getLayer("lm-labels") ? "lm-labels" : undefined;
          navMap.addLayer({ id:"egg-fallback-3d", type:"fill-extrusion", source:"egg-fallback",
            paint:{ "fill-extrusion-color":["get","c"], "fill-extrusion-height":["get","h"],
              "fill-extrusion-base":["get","b"], "fill-extrusion-opacity":.97,
              "fill-extrusion-vertical-gradient": true } }, before);
        }
        // 兜底模式的地面光晕：与地标 lm-glow 同款 circle 柔光（模糊光池、
        // 非描边），和真模型模式的 three 光池互斥不叠加
        if(!navMap.getSource("egg-glow")){
          navMap.addSource("egg-glow", { type:"geojson", data: eggGlowData() });
        } else {
          navMap.getSource("egg-glow").setData(eggGlowData());
        }
        if(!navMap.getLayer("egg-glow")){
          navMap.addLayer({ id:"egg-glow", type:"circle", source:"egg-glow",
            paint:{ "circle-radius":["interpolate",["linear"],["zoom"],11,34,14,62,17,120],
              "circle-color":"#ffbe6e", "circle-opacity":.34, "circle-blur":1 } }, "egg-fallback-3d");
        }
      }catch(e){}
      try{ syncEggLabels(); }catch(e){}
    }
    function eggGlowData(){
      return { type:"FeatureCollection",
        features: EGG_DEFS.map(egg => ({ type:"Feature",
          geometry:{ type:"Point", coordinates: egg3d.pos[egg.id] || egg.anchor },
          properties:{ id: egg.id } })) };
    }
    /* ---------- 彩蛋气泡（DOM 覆盖层）：小人 + 说话气泡 ---------- */
    const eggBubbleEls = {};
    function buildEggBubbles(){
      const host = document.getElementById("eggBubbles");
      if(!host || host.childNodes.length) return;
      const cols = ["#e2574c", "#5b8fd6", "#f2b544"];
      EGG_DEFS.forEach(egg => {
        const set = document.createElement("div");
        set.className = "egg-bubble-set";
        set.style.width = egg.setW + "px";
        egg.lines.forEach((ln, i) => {
          const b = document.createElement("div");
          b.className = "egg-bub" + (egg.lines.length > 1 ? (i % 2 ? " alt-r" : " alt-l") : "");
          b.textContent = ln;
          set.appendChild(b);
        });
        const ppl = document.createElement("div");
        ppl.className = "egg-people";
        let ph = "";
        for(let i = 0; i < egg.people; i++){
          ph += '<svg width="13" height="20" viewBox="0 0 13 20" aria-hidden="true"><circle cx="6.5" cy="3.4" r="2.9" fill="#ffd9a0"/><path d="M6.5 6.4c-3 0-4.6 1.8-4.6 4.6V19h2.7v-5.2h3.8V19h2.7v-8c0-2.8-1.6-4.6-4.6-4.6z" fill="' + cols[i % 3] + '"/></svg>';
        }
        ppl.innerHTML = ph;
        set.appendChild(ppl);
        host.appendChild(set);
        eggBubbleEls[egg.id] = set;
      });
    }
    function layoutEggBubbles(){
      if(!finaleDone || !mapOK || !navMap){
        Object.keys(eggBubbleEls).forEach(id => eggBubbleEls[id].classList.remove("on"));
        return;
      }
      buildEggBubbles();
      let zoom = 0, pitch = 52;
      try{ zoom = navMap.getZoom(); pitch = navMap.getPitch(); }catch(e){}
      const shell = document.getElementById("mapShell");
      const W = shell ? shell.clientWidth : innerWidth, H = shell ? shell.clientHeight : innerHeight;
      // 竖直高度换算：h 米在当前 zoom/pitch 下的屏幕上移像素 ≈ h / mpp × sin(pitch)
      const mpp = 156543.03 * Math.cos(28.2 * Math.PI / 180) / Math.pow(2, zoom || 18);
      const sinP = Math.sin(pitch * Math.PI / 180);
      EGG_DEFS.forEach(egg => {
        const el = eggBubbleEls[egg.id]; if(!el) return;
        if(zoom < 18){ el.classList.remove("on"); return; } // 只在放大到最大档时冒出来
        const pos = egg3d.pos[egg.id] || egg.anchor;
        const es = eggScale(egg.id); // 气泡锚点随放大后的模型走：蓝湾仍锚在第 8 层高度（25.5m × 系数 = 亮带中心）
        const anch = offsetLngLat(pos[0], pos[1], 0, egg.bubbleDy * es); // 锚到建筑南立面外侧
        let pt = null;
        try{ pt = navMap.project(anch); }catch(e){}
        if(!pt || pt.x < -90 || pt.x > W + 90 || pt.y < -30 || pt.y > H + 30){ el.classList.remove("on"); return; }
        const upPx = egg.bubbleH * es / mpp * sinP;
        el.style.transform = "translate(" + pt.x.toFixed(1) + "px," + (pt.y - upPx).toFixed(1) + "px) translate(-50%,-100%)";
        el.classList.add("on");
      });
    }
    /* ---------- 彩蛋地名标注：与 10 个地标的 lm-labels 完全同款 ----------
       同字体（跟随底图 symbol 层字体）、同字号/锚点/描边；独立源
       egg-points（锚点 = 吸附后的彩蛋落点），只在通关后由 activateEggs /
       syncEggFallback 调用同步——通关前不建源不建层，地图上不留痕迹。
       symbol 层建不起来时退回 HTML Marker（.lm-maplabel，与地标兜底同类名）。 */
    function eggPointsData(){
      return { type:"FeatureCollection",
        features: EGG_DEFS.map(egg => ({ type:"Feature",
          geometry:{ type:"Point", coordinates: egg3d.pos[egg.id] || egg.anchor },
          properties:{ id: egg.id, name: egg.name } })) };
    }
    const eggLabelObjs = {};
    let eggHtmlLabelsOn = false;
    function buildEggHtmlLabels(){
      if(eggHtmlLabelsOn || !navMap || !window.maplibregl) return;
      eggHtmlLabelsOn = true;
      EGG_DEFS.forEach(egg => {
        try{
          const el = document.createElement("div");
          el.className = "lm-maplabel";
          el.textContent = egg.name;
          const mk = new maplibregl.Marker({ element: el, anchor: "top", offset: [0, 16] })
            .setLngLat(egg3d.pos[egg.id] || egg.anchor).addTo(navMap);
          eggLabelObjs[egg.id] = { el: el, mk: mk };
        }catch(e){}
      });
    }
    function syncEggLabels(){
      if(!finaleDone || !navMap || !mapOK) return;
      try{
        if(!navMap.getSource("egg-points")){
          navMap.addSource("egg-points", { type:"geojson", data: eggPointsData() });
        } else {
          navMap.getSource("egg-points").setData(eggPointsData());
        }
        if(!navMap.getLayer("egg-labels")){
          const layers = (navMap.getStyle() && navMap.getStyle().layers) || [];
          const fontLayer = layers.find(l => l.type === "symbol" && l.layout && l.layout["text-font"]);
          const labelFont = fontLayer ? fontLayer.layout["text-font"] : ["Noto Sans Bold"];
          navMap.addLayer({ id:"egg-labels", type:"symbol", source:"egg-points",
            layout:{ "text-field":["get","name"], "text-font": labelFont, "text-size":13.5,
              "text-anchor":"top", "text-offset":[0, 1.5], "text-allow-overlap": true, "text-ignore-placement": true },
            paint:{ "text-color":"#ffffff", "text-halo-color":"rgba(5,10,24,.88)", "text-halo-width":1.8 } });
        }
      }catch(e){}
      // symbol 层最终仍不在（与地标名字层同款兜底逻辑）：退回 HTML Marker
      try{ if(!navMap.getLayer("egg-labels")) buildEggHtmlLabels(); }catch(e){}
    }
    /* 通关激活：先吸附落点再清占地（占地一旦剔除，质心数据源就没了）；
       本局集齐（grandFinale）与已集齐状态进页（初始化恢复）都走这里 */
    function activateEggs(){
      try{ eggSnapRetry(true); }catch(e){}
      try{ buildEggModels(); eggPlaceAll(); }catch(e){}
      EGG_DEFS.forEach(egg => {
        const root = egg3d.roots[egg.id];
        if(root) root.visible = true;
        const pool = egg3d.pools[egg.id];
        if(pool) pool.visible = true; // 地面光池与模型同一刻出现
      });
      try{ syncEggFallback(); }catch(e){}
      try{ syncEggLabels(); }catch(e){} // 地名标注随彩蛋一起出现
      try{ eggInitHooks(); }catch(e){}
      try{ scheduleClear(); }catch(e){}
      layoutEggBubbles();
    }

    /* ============================================================
       通关圣诞氛围 · 3D 部分：十棵收集树回地图 + 五一广场巨型圣诞树
       + 雪人/驯鹿点缀道具。与彩蛋建筑同一总闸门（finaleDone）：通关
       前模型 visible=false、占地不剔除、兜底不建源，地图上不留任何
       痕迹；集齐第 10 棵的终幕一开始（activateXmas）全部亮相——巨树
       在飞往橘子洲看烟花的途中就已点亮、全景里能看到。
       模型全部走参数工厂的合并几何低模：收集树是 buildTree3D 成品的
       克隆（与缩略图/解锁展台共用同一份几何与材质，克隆只共享几何
       不新增绘制批次量级）；巨树/道具在本节内按同法现搭现合并。
       插件层不健康切兜底时改走 fill-extrusion 版本（syncXmasFallback）。
       ============================================================ */
    const XMAS_TREE_SCALE = 3.0; // 收集树回地图的放大系数（本地高 ≈10.6 → 约 32m，与放大后的地标同量级）
    const XMAS_TREE_SPOTS = { // 地标 id -> [dx米(东), dy米(北)]：建筑旁的空地/底座边，不遮主体、不压热区中心
      juzizhou:[48,-38], yuelu:[34,14], bowuyuan:[36,-42], kaifu:[-34,-24],
      shijie:[-44,-28], ifs:[64,-48], buxingjie:[30,34], dufu:[38,-18],
      tianxin:[-38,22], meixi:[44,-34]
    };
    const GIANT_POS = [112.9725, 28.1970]; // 五一广场中心空地：IFS 西北、黄兴像东北，与两者都不穿模
    const GIANT_SCALE = 17;                // 巨树本地高 ≈11.3 → 约 192m，全城最高的圣诞树
    const XMAS_PROPS = [ // 点缀道具：橘子洲草坪 + 爱晚亭附近各一雪人一驯鹿
      { kind:"snowman",  lm:"juzizhou", off:[-30, 62],  ry:.5 },
      { kind:"reindeer", lm:"juzizhou", off:[26, 74],   ry:-.7 },
      { kind:"snowman",  lm:"yuelu",    off:[-30, -16], ry:-.4 },
      { kind:"reindeer", lm:"yuelu",    off:[26, -26],  ry:.8 }
    ];
    const xmas3d = { built:false, treeRoots:{}, treeGroups:{}, treePos:{},
                     giantRoot:null, giantGroup:null, propRoots:[], propGroups:[], propPos:{}, poolList:[] };
    function xmasPool(R){
      // 与地标 lmGlowPool 同一张径向渐变贴图、同参数（加色柔光，非光圈）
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
      const m = new THREE.Mesh(new THREE.CircleGeometry(R, 36),
        new THREE.MeshBasicMaterial({ map: lmPoolTex, transparent: true, opacity: .5,
          depthWrite: false, blending: THREE.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = .4;
      m.renderOrder = -1;
      m.visible = finaleDone; // 与模型同步：通关前不留任何痕迹
      return m;
    }
    function buildGiantTree(){
      // 五一广场巨型圣诞树：与收集树同一轮廓/材质语言的放大版——四层
      // 树冠 + 红/金双色密球 + 螺旋暖光串灯 + 三圈水平光环 + 树顶大星，
      // 石质圆台底座外一圈小礼物盒。本地高 ≈11.3，挂载时 ×GIANT_SCALE
      const rnd = mulberry(20251225);
      const g = new THREE.Group();
      const folA = t3Fol("#2e7d46"), folB = t3Fol("#226636");
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.9, 4.3, .7, 20), lmMat("#4a4238", { rough:.9 }));
      base.position.y = .35; g.add(base);
      const giftCols = ["#c22e20", "#d9a83c", "#2a5f9e", "#e8e2d2", "#2e7d46"];
      for(let i = 0; i < 9; i++){
        const a = i / 9 * Math.PI * 2 + .3, R = 3.55, s = .55 + rnd() * .4;
        const box = new THREE.Mesh(new THREE.BoxGeometry(s, s * .78, s),
          new THREE.MeshStandardMaterial({ color: giftCols[i % 5], roughness:.55, emissive: giftCols[i % 5], emissiveIntensity:.14 }));
        box.position.set(Math.cos(a) * R, .39 + s * .39, Math.sin(a) * R);
        box.rotation.y = rnd() * 1.2;
        g.add(box);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * .8, s * .18), t3Gold(.3));
        rib.position.copy(box.position); rib.rotation.y = box.rotation.y; g.add(rib);
      }
      g.add(lmCyl(.26, .38, 2.0, lmMat("#5a3a20", { rough:.95 }), 0, 1.2, 0, 8));
      const tiers = crownProfile("classic");
      tiers.forEach((tr, i) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tr.r, tr.h, 12), i % 2 ? folB : folA);
        cone.position.y = tr.cy; g.add(cone);
        // 【挂霜】每层树冠压一顶薄白雪帽（巨树只在通关后出现，直接建成带霜版）
        const cap = new THREE.Mesh(new THREE.ConeGeometry(tr.r * .55, tr.h * .34, 12),
          new THREE.MeshStandardMaterial({ color:"#f4f7fb", roughness:1, flatShading:true }));
        cap.position.y = tr.cy + tr.h * .3; g.add(cap);
      });
      const topY = Math.max.apply(null, tiers.map(tr => tr.cy + tr.h / 2));
      const ballGeo = new THREE.SphereGeometry(1, 12, 9);
      [["#c22e20", 26, .17], ["#eec95e", 24, .16]].forEach(set => {
        const mat = t3Ball(set[0]);
        for(let i = 0; i < set[1]; i++){
          const tr = tiers[Math.floor(rnd() * tiers.length)];
          const f = .06 + rnd() * .74, a = rnd() * Math.PI * 2;
          const rr = tr.r * (1 - f) * .97;
          const b = new THREE.Mesh(ballGeo, mat);
          b.scale.setScalar(set[2]);
          b.position.set(Math.cos(a) * rr, tr.cy - tr.h / 2 + f * tr.h - set[2] * .35, Math.sin(a) * rr);
          g.add(b);
        }
      });
      // 多层串灯：螺旋暖光点（密）+ 三圈水平光环带灯
      const lightM = new THREE.MeshStandardMaterial({ color:"#ffe2ae", emissive:"#ffc46b", emissiveIntensity:2.9, roughness:.4 });
      const yBot = tiers[0].cy - tiers[0].h / 2 + .5, yTop = topY - 1.0;
      for(let i = 0; i <= 110; i++){
        const f = i / 110, a = f * Math.PI * 2 * 3.2 + .6;
        const y = yBot + (yTop - yBot) * f;
        const rr = radiusAt(tiers, y) + .15;
        const b = new THREE.Mesh(ballGeo, lightM);
        b.scale.setScalar(.09);
        b.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
        g.add(b);
      }
      [3.6, 5.6, 7.6].forEach(y => {
        const rr = radiusAt(tiers, y) + .22;
        if(rr < .6) return;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, .05, 8, 40), t3Gold(.5));
        ring.position.y = y; ring.rotation.x = Math.PI / 2; g.add(ring);
        for(let i = 0; i < 14; i++){
          const a = i / 14 * Math.PI * 2;
          const b = new THREE.Mesh(ballGeo, lightM);
          b.scale.setScalar(.1);
          b.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
          g.add(b);
        }
      });
      // 树顶大星 + 发光星芯
      const star = starMesh(1.05, .46, .26, t3Gold(.65));
      star.position.y = topY + .55; g.add(star);
      const core = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8),
        new THREE.MeshStandardMaterial({ color:"#ffe9a8", emissive:"#ffca4d", emissiveIntensity:2.6 }));
      core.position.y = topY + .55; g.add(core);
      let finalG = g;
      try{
        const merged = mergeTreeGroup(g);
        if(merged && validateTree3D(merged, 90)) finalG = merged;
      }catch(e){ /* 保留原始组 */ }
      return finalG;
    }
    function buildSnowman(){
      // 低模雪人：三团雪球 + 煤眼 + 胡萝卜鼻 + 红围巾 + 树枝手臂（合并几何）
      const g = new THREE.Group();
      const snowM = new THREE.MeshStandardMaterial({ color:"#eef3f8", roughness:.85, flatShading:true, emissive:"#5a708c", emissiveIntensity:.18 });
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(.95, 12, 9), snowM); b1.position.y = .85; b1.scale.y = .88; g.add(b1);
      // 【挂霜】脚下再围一圈压扁雪丘，与地面雪面衔接
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), snowM);
      mound.position.y = .02; mound.scale.y = .3; g.add(mound);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(.66, 12, 9), snowM); b2.position.y = 2.0; g.add(b2);
      const b3 = new THREE.Mesh(new THREE.SphereGeometry(.46, 12, 9), snowM); b3.position.y = 2.95; g.add(b3);
      const coalM = lmMat("#14181f", { rough:.6 });
      [[-.16, 3.05], [.16, 3.05]].forEach(p => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), coalM);
        e.position.set(p[0], p[1], .42); g.add(e);
      });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(.09, .5, 8),
        new THREE.MeshStandardMaterial({ color:"#e07b2a", roughness:.6 }));
      nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.92, .62); g.add(nose);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(.4, .11, 8, 18),
        new THREE.MeshStandardMaterial({ color:"#c22e20", roughness:.7, emissive:"#7e1408", emissiveIntensity:.3 }));
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 2.62; g.add(scarf);
      const armM = lmMat("#5a3a20", { rough:.95 });
      [-1, 1].forEach(s => {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 1.15, 6), armM);
        arm.position.set(s * .78, 2.15, 0); arm.rotation.z = s * 1.05; g.add(arm);
      });
      let out = g;
      try{ const m = mergeTreeGroup(g); if(m) out = m; }catch(e){}
      return out;
    }
    function buildReindeer(){
      // 低模驯鹿：方身 + 斜颈 + 鹿角 + 红鼻子（鲁道夫）+ 红围巾（合并几何）
      const g = new THREE.Group();
      const furM = new THREE.MeshStandardMaterial({ color:"#8a5f3a", roughness:.9, flatShading:true, emissive:"#2a1a0c", emissiveIntensity:.25 });
      const darkM = lmMat("#5f4126", { rough:.9 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, .85, .72), furM); body.position.y = 1.25; g.add(body);
      // 【挂霜】背顶与头顶各压一层薄白雪（道具只在通关后出现，直接建成带霜版）
      const frostM = new THREE.MeshStandardMaterial({ color:"#f4f7fb", roughness:1, flatShading:true });
      const backFrost = new THREE.Mesh(new THREE.BoxGeometry(1.55, .07, .6), frostM);
      backFrost.position.y = 1.71; g.add(backFrost);
      const headFrost = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .3), frostM);
      headFrost.position.set(1.18, 2.46, 0); g.add(headFrost);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(.42, .85, .4), furM);
      neck.position.set(.85, 1.85, 0); neck.rotation.z = -.5; g.add(neck);
      const head = new THREE.Mesh(new THREE.BoxGeometry(.62, .36, .36), furM); head.position.set(1.18, 2.25, 0); g.add(head);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8),
        new THREE.MeshStandardMaterial({ color:"#ff5040", emissive:"#ff2a1a", emissiveIntensity:2.2, roughness:.4 }));
      nose.position.set(1.52, 2.22, 0); g.add(nose);
      const antM = lmMat("#d8c9a3", { rough:.7 });
      [-1, 1].forEach(s => {
        const a1 = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .62, 6), antM);
        a1.position.set(1.08, 2.62, s * .16); a1.rotation.x = s * .5; a1.rotation.z = -.25; g.add(a1);
        const a2 = new THREE.Mesh(new THREE.CylinderGeometry(.028, .04, .4, 6), antM);
        a2.position.set(1.0, 2.78, s * .3); a2.rotation.x = s * .9; a2.rotation.z = .35; g.add(a2);
      });
      [[.55, .24], [.55, -.24], [-.55, .24], [-.55, -.24]].forEach(p => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .055, .95, 6), darkM);
        leg.position.set(p[0], .48, p[1]); g.add(leg);
      });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 6), furM); tail.position.set(-.92, 1.45, 0); g.add(tail);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(.3, .09, 8, 16),
        new THREE.MeshStandardMaterial({ color:"#c22e20", roughness:.7, emissive:"#7e1408", emissiveIntensity:.3 }));
      scarf.position.set(.92, 1.98, 0); scarf.rotation.y = Math.PI / 2; scarf.rotation.x = .5; g.add(scarf);
      let out = g;
      try{ const m = mergeTreeGroup(g); if(m) out = m; }catch(e){}
      return out;
    }
    function buildXmasModels(){
      if(xmas3d.built || !window.THREE) return;
      xmas3d.built = true;
      LM.forEach(lm => {
        try{
          const src = buildTree3D(lm.tree); // 参数工厂成品：主题/造型/配色与收集树完全一致
          if(!src) return;
          const cl = src.clone(true); // 克隆进地图场景，几何/材质共享；原件留给缩略图与解锁展台
          cl.rotation.y = (lm.tree * 1.37) % 6.28; // 每棵朝向略不同
          // 【通关挂霜】给原本没有雪帽的树（spec.snow<.3）在克隆上逐层补
          // 薄白雪帽（与 buildTree3D 自带雪帽同形制同位置公式，已带雪帽
          // 的树跳过防重合 z-fight）；克隆只在通关后可见，挂霜随克隆
          // 一起显隐，缩略图/展台用的原件一像素不动
          try{
            const spec = TREE3D[lm.tree];
            if(spec && !(spec.snow >= .3)){
              const tiers = crownProfile(spec.crown);
              const hs = spec.h || 1;
              tiers.forEach(tr => {
                const cap = new THREE.Mesh(new THREE.ConeGeometry(tr.r * .55, tr.h * .34, 10),
                  new THREE.MeshStandardMaterial({ color:"#f4f7fb", roughness:1, flatShading:true }));
                cap.position.y = hs * (tr.cy + tr.h * .3);
                cl.add(cap);
              });
            }
          }catch(e){}
          xmas3d.treeRoots[lm.id] = cl;
        }catch(e){}
      });
      try{ xmas3d.giantRoot = buildGiantTree(); }catch(e){ xmas3d.giantRoot = null; }
      XMAS_PROPS.forEach((p, i) => {
        try{ xmas3d.propRoots[i] = p.kind === "snowman" ? buildSnowman() : buildReindeer(); }
        catch(e){ xmas3d.propRoots[i] = null; }
      });
    }
    function xmasPlaceAll(){
      if(!lm3d.scene || lm3d.fallbackOn || !window.MTP) return;
      const place = (root, pos, scale, poolR) => {
        if(!root) return null;
        try{
          const rtc = MTP.Creator.createRTCGroup(pos);
          if(poolR){ try{ const pool = xmasPool(poolR); rtc.add(pool); xmas3d.poolList.push(pool); }catch(e){} }
          root.visible = finaleDone; // 通关前模型不存在
          if(scale !== 1){
            const sg = new THREE.Group();
            sg.scale.setScalar(scale);
            sg.add(root);
            rtc.add(sg);
          } else rtc.add(root);
          lm3d.scene.addObject(rtc);
          return rtc;
        }catch(e){ return null; }
      };
      LM.forEach(lm => {
        if(xmas3d.treeGroups[lm.id]) return;
        const root = xmas3d.treeRoots[lm.id]; if(!root) return;
        const spot = XMAS_TREE_SPOTS[lm.id]; if(!spot) return;
        const pos = offsetLngLat(lm.lng, lm.lat, spot[0], spot[1]);
        xmas3d.treePos[lm.id] = pos;
        const g = place(root, pos, XMAS_TREE_SCALE, 13);
        if(g) xmas3d.treeGroups[lm.id] = g;
      });
      if(!xmas3d.giantGroup && xmas3d.giantRoot){
        const g = place(xmas3d.giantRoot, GIANT_POS, GIANT_SCALE, 62);
        if(g) xmas3d.giantGroup = g;
      }
      XMAS_PROPS.forEach((p, i) => {
        if(xmas3d.propGroups[i]) return;
        const root = xmas3d.propRoots[i]; if(!root) return;
        const lm = LM.find(l => l.id === p.lm); if(!lm) return;
        const pos = offsetLngLat(lm.lng, lm.lat, p.off[0], p.off[1]);
        xmas3d.propPos[i] = pos;
        root.rotation.y = p.ry || 0;
        const g = place(root, pos, p.kind === "snowman" ? 3 : 3.2, 0);
        if(g) xmas3d.propGroups[i] = g;
      });
    }
    /* 通关激活：本局集齐（grandFinale）与已集齐状态进页（初始化恢复）
       都走这里；场景还没建好时先记下 visible，建好后 xmasPlaceAll 按
       finaleDone 补挂（与彩蛋 activateEggs 同一时序约定） */
    function activateXmas(){
      try{ buildXmasModels(); xmasPlaceAll(); }catch(e){}
      Object.keys(xmas3d.treeRoots).forEach(id => { if(xmas3d.treeRoots[id]) xmas3d.treeRoots[id].visible = true; });
      if(xmas3d.giantRoot) xmas3d.giantRoot.visible = true;
      xmas3d.propRoots.forEach(r => { if(r) r.visible = true; });
      xmas3d.poolList.forEach(p => { p.visible = true; });
      try{ xmasApplyLevel(); }catch(e){}
      try{ applySnowGround(); }catch(e){}
      try{ syncXmasFallback(); }catch(e){}
      try{ scheduleClear(); }catch(e){}
    }
    /* FPS 降级阶梯接入：L2 时先撤点缀道具（雪人/驯鹿）；十棵树与巨树
       是通关证明，不在削减名单里。画布侧的削减（串灯密度/铃铛光轨/
       树形窗/路灯）在 lifeBuildDraws 里按 life.level 分级处理 */
    function xmasApplyLevel(){
      const hide = typeof life !== "undefined" && life.level >= 2;
      xmas3d.propRoots.forEach(r => { if(r) r.visible = finaleDone && !hide; });
    }
    /* 占地剔除清单（clearFootprints 通关后调用）：树/巨树/道具脚下矩形 */
    function xmasClearSpots(){
      const out = [];
      LM.forEach(lm => {
        const s = XMAS_TREE_SPOTS[lm.id];
        if(s) out.push({ pos: offsetLngLat(lm.lng, lm.lat, s[0], s[1]), w: 34, d: 34 });
      });
      out.push({ pos: GIANT_POS, w: 130, d: 130 });
      XMAS_PROPS.forEach(p => {
        const lm = LM.find(l => l.id === p.lm);
        if(lm) out.push({ pos: offsetLngLat(lm.lng, lm.lat, p.off[0], p.off[1]), w: 22, d: 22 });
      });
      return out;
    }
    /* 兜底模式（插件层不健康）下的 extrusion 版本：收集树 = 深绿圆柱 +
       金色小顶，巨树同理放大，雪人 = 白色小圆柱；驯鹿在兜底里省略 */
    function xmasFallbackData(){
      const feats = [];
      const addC = (pos, r, h, c, raw) => feats.push({ type:"Feature",
        geometry:{ type:"Polygon", coordinates:[ circlePoly(pos[0], pos[1], 0, 0, r) ] },
        properties:{ b: 0, h: h, c: raw ? c : brightHex(c, 1.24) } });
      LM.forEach(lm => {
        const spot = XMAS_TREE_SPOTS[lm.id]; if(!spot) return;
        const pos = offsetLngLat(lm.lng, lm.lat, spot[0], spot[1]);
        addC(pos, 8, 30, "#1e5c33"); addC(pos, 2.6, 35, "#e8c96a", true);
      });
      addC(GIANT_POS, 44, 178, "#1e5c33"); addC(GIANT_POS, 7, 192, "#e8c96a", true);
      XMAS_PROPS.forEach(p => {
        if(p.kind !== "snowman") return;
        const lm = LM.find(l => l.id === p.lm); if(!lm) return;
        addC(offsetLngLat(lm.lng, lm.lat, p.off[0], p.off[1]), 3, 9, "#dfe9f2", true);
      });
      return { type:"FeatureCollection", features: feats };
    }
    function syncXmasFallback(){
      if(!finaleDone || !lm3d.fallbackOn || !navMap || !mapOK) return;
      try{
        if(!navMap.getSource("xmas-fallback")){
          navMap.addSource("xmas-fallback", { type:"geojson", data: xmasFallbackData() });
        } else {
          navMap.getSource("xmas-fallback").setData(xmasFallbackData());
        }
        if(!navMap.getLayer("xmas-fallback-3d")){
          const before = navMap.getLayer("lm-labels") ? "lm-labels" : undefined;
          navMap.addLayer({ id:"xmas-fallback-3d", type:"fill-extrusion", source:"xmas-fallback",
            paint:{ "fill-extrusion-color":["get","c"], "fill-extrusion-height":["get","h"],
              "fill-extrusion-base":["get","b"], "fill-extrusion-opacity":.97,
              "fill-extrusion-vertical-gradient": true } }, before);
        }
      }catch(e){}
    }

    /* ============================================================
       信纸上的 3D 圣诞树 (canvas 软件渲染)
       ============================================================ */
    const TC = $("#treeCanvas"), TG = TC.getContext("2d");
    const TW = TC.width, TH = TC.height;
    let rotY = 0.6, rotX = 0.16, zoom = 1, growth = 0, treeRunning = false;
    let draggingTree = false, lastPX = 0, lastPY = 0, idleFrames = 0;
    const pointers = new Map(); let pinchDist = 0;

    const TIERS = [
      { y0:96,  y1:186, r0:32, r1:126 },
      { y0:166, y1:254, r0:27, r1:104 },
      { y0:234, y1:320, r0:21, r1:80 },
      { y0:298, y1:378, r0:12, r1:54 },
    ];
    const ornCols = ["#e23c2e","#f2b544","#ff5d8f","#5dd6ff","#fff3c4","#ff8ac2"];
    const ornaments = [], lightPts = [];
    (function buildOrns(){
      const rnd = mulberry(777);
      TIERS.forEach((t,ti)=>{
        const n = 13 - ti*2;
        for(let i=0;i<n;i++){
          const a = (i/n)*Math.PI*2 + rnd()*0.5;
          const f = 0.25 + rnd()*0.62;
          const r = t.r0 + (t.r1-t.r0)*f;
          const y = t.y0 + (t.y1-t.y0)*f;
          ornaments.push({ a, r, y, c: ornCols[Math.floor(rnd()*ornCols.length)], s: 5.2+rnd()*2.4 });
        }
        for(let i=0;i<12;i++){
          const a = (i/12)*Math.PI*2 + ti*0.35;
          const f = 0.15 + (i%3)*0.33;
          lightPts.push({ a, r: t.r0+(t.r1-t.r0)*f+2, y: t.y0+(t.y1-t.y0)*f, ph: rnd()*6.28, c: ornCols[Math.floor(rnd()*ornCols.length)] });
        }
      });
    })();

    function rotPt(x,y,z){
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      let X = x*cy - z*sy, Z = x*sy + z*cy, Y = y;
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      const Y2 = Y*cx - Z*sx, Z2 = Y*sx + Z*cx;
      return [X, Y2, Z2];
    }
    function proj(x,y,z){
      const [X,Y,Z] = rotPt(x,y,z);
      const f = 620, sc = f/(f+Z) * zoom * growth;
      return [TW/2 + X*sc, 640 - Y*sc, Z, sc];
    }

    function drawTree(now){
      TG.clearRect(0,0,TW,TH);
      const cxS = TW/2, baseY = 640;
      // ground shadow / snow mound on the paper
      const shW = 190*zoom*growth;
      let grd = TG.createRadialGradient(cxS, baseY+16, 8, cxS, baseY+16, shW);
      grd.addColorStop(0,"rgba(120,90,40,.30)"); grd.addColorStop(1,"rgba(120,90,40,0)");
      TG.fillStyle = grd;
      TG.beginPath(); TG.ellipse(cxS, baseY+16, shW, shW*0.20, 0, 0, 6.29); TG.fill();
      TG.fillStyle = "rgba(255,255,255,.85)";
      TG.beginPath(); TG.ellipse(cxS, baseY+8, 150*zoom*growth, 20*zoom*growth, 0, 0, 6.29); TG.fill();

      const items = [];
      const SEG = 16;
      // trunk
      items.push({ z: 0, draw(){
        const a = proj(-13,0,0), b = proj(13,0,0), c = proj(10,104,0), d = proj(-10,104,0);
        TG.fillStyle = "#7c4a21";
        TG.beginPath(); TG.moveTo(a[0],a[1]); TG.lineTo(b[0],b[1]); TG.lineTo(c[0],c[1]); TG.lineTo(d[0],d[1]); TG.closePath(); TG.fill();
      }});
      // foliage cone facets
      TIERS.forEach((t,ti)=>{
        for(let i=0;i<SEG;i++){
          const a0 = (i/SEG)*Math.PI*2, a1 = ((i+1)/SEG)*Math.PI*2;
          const mid = (a0+a1)/2;
          const pts3 = [
            [Math.cos(a0)*t.r0, t.y1, Math.sin(a0)*t.r0],
            [Math.cos(a1)*t.r0, t.y1, Math.sin(a1)*t.r0],
            [Math.cos(a1)*t.r1, t.y0, Math.sin(a1)*t.r1],
            [Math.cos(a0)*t.r1, t.y0, Math.sin(a0)*t.r1],
          ];
          const cen = rotPt(Math.cos(mid)*(t.r0+t.r1)/2, (t.y0+t.y1)/2, Math.sin(mid)*(t.r0+t.r1)/2);
          const nrm = rotPt(Math.cos(mid), 0.55, Math.sin(mid));
          const nl = Math.hypot(nrm[0],nrm[1],nrm[2]) || 1;
          const shade = 0.45 + 0.55*Math.max(0, (nrm[0]*0.45 + nrm[1]*0.55 + nrm[2]*0.72)/nl );
          const snowMix = Math.max(0, (nrm[1]/nl) - 0.28) * 0.9;
          const base = ti%2 ? [30,116,66] : [24,96,54];
          const col = base.map((v,ci)=>{
            const lit = Math.min(255, v*(0.55+shade*0.75) + shade*22);
            return Math.round(lit + (255-lit)*snowMix*(ci===2?0.92:1));
          });
          items.push({ z: cen[2], pts: pts3, fill: `rgb(${col[0]},${col[1]},${col[2]})` });
        }
      });
      // gifts at base
      const gifts = [ {x:-86,z:26,s:34,c:"#d63c2f"}, {x:64,z:40,s:28,c:"#2b7f8a"}, {x:16,z:64,s:24,c:"#f2b544"} ];
      gifts.forEach(gf=>{
        const s = gf.s, x0=gf.x, z0=gf.z;
        const corners = {
          a:[x0,0,z0], b:[x0+s,0,z0], c:[x0+s,0,z0+s], d:[x0,0,z0+s],
          e:[x0,s*0.72,z0], f:[x0+s,s*0.72,z0], g:[x0+s,s*0.72,z0+s], h:[x0,s*0.72,z0+s]
        };
        const P = {}; for(const k in corners) P[k] = proj(...corners[k]);
        const faces = [
          { p:[P.e,P.f,P.g,P.h], col: gf.c, l:1.18, z:(P.e[2]+P.g[2])/2 },
          { p:[P.a,P.b,P.f,P.e], col: gf.c, l:0.92, z:(P.a[2]+P.f[2])/2 },
          { p:[P.b,P.c,P.g,P.f], col: gf.c, l:0.78, z:(P.b[2]+P.g[2])/2 },
          { p:[P.d,P.a,P.e,P.h], col: gf.c, l:0.85, z:(P.d[2]+P.h[2])/2 },
        ];
        faces.forEach(fc=> items.push({ z: fc.z+1, ptsRaw: fc.p, fill: shadeColor(fc.col, fc.l), ribbon: fc.l===1.18 }));
      });
      // ornaments + lights (only as tree grows in)
      if(growth > 0.55){
        const alpha = Math.min(1, (growth-0.55)/0.3);
        ornaments.forEach(o=>{
          const p = proj(Math.cos(o.a)*o.r, o.y, Math.sin(o.a)*o.r);
          items.push({ z: p[2]-2, draw(){
            TG.globalAlpha = alpha;
            TG.fillStyle = o.c;
            TG.beginPath(); TG.arc(p[0], p[1], o.s*p[3], 0, 6.29); TG.fill();
            TG.fillStyle = "rgba(255,255,255,.75)";
            TG.beginPath(); TG.arc(p[0]-o.s*p[3]*0.32, p[1]-o.s*p[3]*0.32, o.s*p[3]*0.3, 0, 6.29); TG.fill();
            TG.globalAlpha = 1;
          }});
        });
      }
      if(growth > 0.8){
        const alpha = Math.min(1, (growth-0.8)/0.2);
        lightPts.forEach(L=>{
          const p = proj(Math.cos(L.a)*L.r, L.y, Math.sin(L.a)*L.r);
          const tw = 0.55 + 0.45*Math.sin(now*0.004 + L.ph);
          items.push({ z: p[2]-3, draw(){
            TG.globalAlpha = alpha*tw;
            TG.fillStyle = L.c;
            TG.shadowColor = L.c; TG.shadowBlur = 13;
            TG.beginPath(); TG.arc(p[0], p[1], 3.4*p[3], 0, 6.29); TG.fill();
            TG.shadowBlur = 0; TG.globalAlpha = 1;
          }});
        });
      }
      // sort & paint
      items.sort((a,b)=> b.z - a.z);
      items.forEach(it=>{
        if(it.draw){ it.draw(); return; }
        const pts = it.ptsRaw || it.pts.map(p=>proj(p[0],p[1],p[2]));
        TG.fillStyle = it.fill;
        TG.beginPath();
        pts.forEach((p,i)=> i? TG.lineTo(p[0],p[1]) : TG.moveTo(p[0],p[1]));
        TG.closePath(); TG.fill();
        if(it.ribbon){
          TG.fillStyle = "rgba(255,217,77,.9)";
          const [tl,tr,br,bl] = pts;
          TG.beginPath();
          TG.moveTo((tl[0]+tr[0])/2-4,(tl[1]+tr[1])/2); TG.lineTo((tl[0]+tr[0])/2+4,(tl[1]+tr[1])/2);
          TG.lineTo((bl[0]+br[0])/2+4,(bl[1]+br[1])/2); TG.lineTo((bl[0]+br[0])/2-4,(bl[1]+br[1])/2);
          TG.closePath(); TG.fill();
        }
      });
      // star topper
      if(growth > 0.35){
        const top = proj(0, 402, 0);
        const R = 21*top[3], r2 = R*0.46;
        const squash = Math.abs(Math.cos(rotY))*0.35 + 0.65;
        TG.save();
        TG.translate(top[0], top[1]);
        TG.scale(squash, 1);
        TG.shadowColor = "#ffd94d"; TG.shadowBlur = 18;
        TG.fillStyle = "#ffd94d";
        TG.beginPath();
        for(let i=0;i<10;i++){
          const ang = -Math.PI/2 + i*Math.PI/5, rad = i%2? r2 : R;
          const px = Math.cos(ang)*rad, py = Math.sin(ang)*rad;
          i? TG.lineTo(px,py) : TG.moveTo(px,py);
        }
        TG.closePath(); TG.fill();
        TG.restore();
      }
      // falling snow inside the letter scene
      TG.fillStyle = "rgba(140,170,200,.5)";
      for(let i=0;i<26;i++){
        const fx = (i*137.5 + now*0.011*(1+i%3)) % TW;
        const fy = (i*89.3 + now*0.03*(1+(i%4)*0.4)) % TH;
        TG.beginPath(); TG.arc(fx, fy, 1.6+(i%3), 0, 6.29); TG.fill();
      }
    }
    function shadeColor(hex, f){
      const n = parseInt(hex.slice(1),16);
      const r = Math.min(255, ((n>>16)&255)*f), g = Math.min(255, ((n>>8)&255)*f), b = Math.min(255, (n&255)*f);
      return `rgb(${r|0},${g|0},${b|0})`;
    }
    function treeLoop(now){
      if(!treeRunning) return;
      if(growth < 1) growth = Math.min(1, growth + 0.0075);
      if(!draggingTree){
        idleFrames++;
        rotY += 0.0042;
      }
      drawTree(now);
      requestAnimationFrame(treeLoop);
    }
    TC.addEventListener("pointerdown", e=>{
      TC.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if(pointers.size === 2){
        const [p1,p2] = [...pointers.values()];
        pinchDist = Math.hypot(p1[0]-p2[0], p1[1]-p2[1]);
      }
      draggingTree = true; idleFrames = 0;
      lastPX = e.clientX; lastPY = e.clientY;
    });
    TC.addEventListener("pointermove", e=>{
      if(!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if(pointers.size === 2){
        const [p1,p2] = [...pointers.values()];
        const d = Math.hypot(p1[0]-p2[0], p1[1]-p2[1]);
        if(pinchDist) zoom = Math.min(1.7, Math.max(0.62, zoom * (d/pinchDist)));
        pinchDist = d;
        return;
      }
      if(!draggingTree) return;
      rotY += (e.clientX - lastPX) * 0.011;
      rotX = Math.min(0.62, Math.max(0.02, rotX + (e.clientY - lastPY) * 0.005));
      lastPX = e.clientX; lastPY = e.clientY;
    });
    const endPointer = e=>{
      pointers.delete(e.pointerId);
      if(pointers.size === 0){ draggingTree = false; pinchDist = 0; }
    };
    TC.addEventListener("pointerup", endPointer);
    TC.addEventListener("pointercancel", endPointer);
    TC.addEventListener("wheel", e=>{
      e.preventDefault();
      zoom = Math.min(1.7, Math.max(0.62, zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
    }, { passive:false });

    /* ============================================================
       信纸上的 3D 圣诞树 · GLB 版（polyfork Village Christmas Tree，
       已打包 assets/models/village-christmas-tree.glb，免费商用）
       与地标同一条 three 0.178 + GLTFLoader 管线加载。生长动画按模型
       命名部件分段：body 材质的横向裁剪面自下而上揭示（树干/栅栏先立
       起 → 树冠层层长出）→ bauble-hang-0..3 依次弹入 → star 最后从
       上方落到树顶。相机在树身约 40% 高度微微仰视的四分之三视角；
       保留拖拽旋转、双指/滚轮缩放、静置自动慢转。模型自带的栅栏与
       礼物按原样使用，不再叠加旧树的礼物盒。
       兜底：GLB 加载失败/超时 → 回退到上面的 canvas 程序化树（视角
       已同步修正为 rotX 0.16），结局不开天窗。
       ============================================================ */
    const GLC = $("#treeGL");
    let glT = null, glRunning = false, glStartT = 0, glClipDone = false;
    let glRotY = 0.6, glCamH = 4.0, glZoom = 1, glDrag = false;
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const easeInOut = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
    const backOut = t => { const c = 1.70158; return 1 + (c + 1)*Math.pow(t - 1, 3) + c*Math.pow(t - 1, 2); };
    const clamp01 = v => Math.min(1, Math.max(0, v));

    function initGLTree(){
      if(glT) return glT;
      if(!window.THREE || !window.GLTFLoader){ glT = { failed:true }; return glT; }
      let renderer;
      try{
        renderer = new THREE.WebGLRenderer({ canvas: GLC, alpha:true, antialias:true });
      }catch(e){ glT = { failed:true }; return glT; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(680, 760, false);
      renderer.localClippingEnabled = true;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 680/760, 0.1, 120);
      scene.add(new THREE.HemisphereLight(0xfff6e2, 0x977950, 1.15));
      const key = new THREE.DirectionalLight(0xffe9c0, 1.7); key.position.set(5, 9, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0xcfe2ff, 0.55); rim.position.set(-6, 4, -5); scene.add(rim);
      const group = new THREE.Group(); scene.add(group);
      // 雪盘 + 纸面柔和投影
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(3.7, 44),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })
      );
      disc.rotation.x = -Math.PI/2; disc.position.y = 0.02; group.add(disc);
      const shCv = document.createElement("canvas"); shCv.width = shCv.height = 128;
      const shX = shCv.getContext("2d");
      const shG = shX.createRadialGradient(64,64,6,64,64,62);
      shG.addColorStop(0,"rgba(110,80,35,.38)"); shG.addColorStop(1,"rgba(110,80,35,0)");
      shX.fillStyle = shG; shX.fillRect(0,0,128,128);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(8.8, 8.8),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCv), transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI/2; shadow.position.y = 0.045; group.add(shadow);
      const clipPlane = new THREE.Plane(new THREE.Vector3(0,-1,0), 0);
      glT = { renderer, scene, camera, group, clipPlane,
              loaded:false, failed:false, star:null, starBaseY:0, baubles:[], clipMats:[] };
      try{
        new window.GLTFLoader().load("assets/models/village-christmas-tree.glb", g=>{
          const model = g.scene;
          const body = model.getObjectByName("village-christmas-tree-body");
          if(body && body.material){
            body.material = body.material.clone();
            body.material.clippingPlanes = [clipPlane];
            glT.clipMats.push(body.material);
          }
          const star = model.getObjectByName("star");
          if(star){ glT.star = star; glT.starBaseY = star.position.y; star.visible = false; }
          for(let i=0;i<4;i++){
            const b = model.getObjectByName("bauble-hang-" + i);
            if(b){ b.visible = false; glT.baubles.push(b); }
          }
          group.add(model);
          glT.loaded = true;
          if(glRunning) resetGLGrowth();
        }, undefined, ()=>{ glT.failed = true; if(glRunning) useCanvasTree(); });
      }catch(e){ glT.failed = true; }
      return glT;
    }
    function resetGLGrowth(){
      if(!glT || !glT.loaded) return;
      glT.clipPlane.constant = 0;
      glT.clipMats.forEach(m=>{ m.clippingPlanes = [glT.clipPlane]; m.needsUpdate = true; });
      if(glT.star) glT.star.visible = false;
      glT.baubles.forEach(b=>{ b.visible = false; });
      glStartT = performance.now(); glClipDone = false;
    }
    function glGrowUpdate(now){
      if(!glT || !glT.loaded) return;
      const t = (now - glStartT) / 1000;
      // body 揭示高度：0–0.8s 树干/栅栏（0→1.25），随后树冠层层长到 8.6
      let h;
      if(t < 0.8) h = 1.25 * easeOut(clamp01(t/0.8));
      else if(t < 2.3) h = 1.25 + (8.6 - 1.25) * easeInOut(clamp01((t - 0.7)/1.6));
      else h = 8.6;
      glT.clipPlane.constant = h;
      if(h >= 8.6 && !glClipDone){
        glClipDone = true;
        glT.clipMats.forEach(m=>{ m.clippingPlanes = null; m.needsUpdate = true; });
      }
      // 彩球挂件 1.6s 起依次弹入
      glT.baubles.forEach((b,i)=>{
        const bt = (t - (1.6 + i*0.16)) / 0.45;
        if(bt <= 0){ b.visible = false; return; }
        b.visible = true;
        b.scale.setScalar(Math.max(0.001, bt >= 1 ? 1 : backOut(bt)));
      });
      // 金星 2.35s 起从上方落到树顶
      if(glT.star){
        const st = (t - 2.35) / 0.65;
        if(st <= 0){ glT.star.visible = false; }
        else{
          glT.star.visible = true;
          const e = st >= 1 ? 1 : backOut(st);
          glT.star.position.y = glT.starBaseY + (1 - e) * 1.7;
          glT.star.scale.setScalar(Math.max(0.05, st >= 1 ? 1 : 0.4 + 0.6*easeOut(st)));
        }
      }
    }
    function glLoop(now){
      if(!glRunning) return;
      if(glT && glT.loaded){
        if(!glDrag) glRotY += 0.0042;
        glGrowUpdate(now);
        glT.group.rotation.y = glRotY;
        const d = 17.2 / glZoom;
        glT.camera.position.set(d * 0.36, glCamH, d * 0.93);
        glT.camera.lookAt(0, glCamH + 0.55, 0);
        glT.renderer.render(glT.scene, glT.camera);
      }
      requestAnimationFrame(glLoop);
    }
    /* GL 画布的拖拽旋转 / 双指缩放（与兜底树同款手势） */
    const glPointers = new Map(); let glPinch = 0, glLastX = 0, glLastY = 0;
    GLC.addEventListener("pointerdown", e=>{
      try{ GLC.setPointerCapture(e.pointerId); }catch(err){}
      glPointers.set(e.pointerId, [e.clientX, e.clientY]);
      if(glPointers.size === 2){
        const [p1,p2] = [...glPointers.values()];
        glPinch = Math.hypot(p1[0]-p2[0], p1[1]-p2[1]);
      }
      glDrag = true; glLastX = e.clientX; glLastY = e.clientY;
    });
    GLC.addEventListener("pointermove", e=>{
      if(!glPointers.has(e.pointerId)) return;
      glPointers.set(e.pointerId, [e.clientX, e.clientY]);
      if(glPointers.size === 2){
        const [p1,p2] = [...glPointers.values()];
        const d = Math.hypot(p1[0]-p2[0], p1[1]-p2[1]);
        if(glPinch) glZoom = Math.min(1.7, Math.max(0.62, glZoom * (d/glPinch)));
        glPinch = d;
        return;
      }
      if(!glDrag) return;
      glRotY += (e.clientX - glLastX) * 0.011;
      glCamH = Math.min(6.4, Math.max(2.4, glCamH - (e.clientY - glLastY) * 0.012));
      glLastX = e.clientX; glLastY = e.clientY;
    });
    const glEndPointer = e=>{
      glPointers.delete(e.pointerId);
      if(glPointers.size === 0){ glDrag = false; glPinch = 0; }
    };
    GLC.addEventListener("pointerup", glEndPointer);
    GLC.addEventListener("pointercancel", glEndPointer);
    GLC.addEventListener("wheel", e=>{
      e.preventDefault();
      glZoom = Math.min(1.7, Math.max(0.62, glZoom * (e.deltaY < 0 ? 1.09 : 0.92)));
    }, { passive:false });

    function useCanvasTree(){
      glRunning = false;
      GLC.hidden = true; TC.hidden = false;
      growth = 0; rotY = 0.6; rotX = 0.16;
      if(!treeRunning){ treeRunning = true; requestAnimationFrame(treeLoop); }
    }
    function startLetterTree(){
      const t = initGLTree();
      if(t && !t.failed){
        GLC.hidden = false; TC.hidden = true;
        glRotY = 0.6; glCamH = 4.0; glZoom = 1;
        if(t.loaded) resetGLGrowth(); else { glStartT = performance.now(); glClipDone = false; }
        glRunning = true;
        requestAnimationFrame(glLoop);
        // 加载兜底：4.5 秒还没加载完就切程序化树，不让信纸开天窗
        setTimeout(()=>{ if(glRunning && glT && !glT.loaded && !glT.failed){ glT.failed = true; useCanvasTree(); } }, 4500);
      } else {
        useCanvasTree();
      }
    }

    /* ---------- 信封 → 信纸 ---------- */
    const letterOverlay = $("#letterOverlay");
    const envelopeStage = $("#envelopeStage"), envelopeEl = $("#envelope");
    let envelopeShown = false, envelopeOpening = false;
    function showEnvelope(){
      if(envelopeShown) return;
      envelopeShown = true;
      envelopeStage.classList.add("show");
      envelopeStage.setAttribute("aria-hidden","false");
    }
    envelopeEl.addEventListener("click", ()=>{
      if(envelopeOpening) return;
      envelopeOpening = true;
      envelopeEl.classList.add("open");
      setTimeout(()=>{
        envelopeStage.classList.add("leave");
        setTimeout(()=>{
          envelopeStage.classList.remove("show","leave");
          envelopeStage.setAttribute("aria-hidden","true");
          letterOverlay.classList.add("open");
          document.body.style.overflow = "hidden";
          startLetterTree();
        }, 480);
      }, 1050);
    });
    $("#letterClose").addEventListener("click", ()=>{
      letterOverlay.classList.remove("open");
      document.body.style.overflow = "";
      treeRunning = false; glRunning = false;
    });


    /* ---------- 地点卡 bottom sheet ---------- */
    let sheetLM = null;
    function openPlaceSheet(lm){
      sheetLM = lm;
      const isDone = done.has(lm.id);
      const tree = TREES[lm.tree];
      $("#placeModel").innerHTML = landmarkModelNight(lm);
      $("#placeName").textContent = lm.name;
      $("#placeSub").textContent = isDone
        ? "这里的小游戏已经完成啦，圣诞树也收进收藏了。再玩一次也可以哦。"
        : "这是长沙夜里最亮的地标之一。完成它的小游戏，就能解锁一棵专属圣诞树。";
      const pt = $("#placeTree");
      pt.classList.toggle("locked", !isDone);
      $("#placeTreeArt").innerHTML = treeArtHTML(lm.tree, 46);
      $("#placeTreeName").textContent = isDone ? tree.name : "？？？ · 神秘圣诞树";
      $("#placeTreeState").textContent = isDone ? "已解锁 · 已收进收藏" : `完成小游戏后解锁 · 来自${lm.name}`;
      const actName = { fireworks:"橘子洲烟花秀", simon:"点灯祈福", coaster:"过山车接轨",
        stack:"叠高楼 · 点屏落层，叠满 12 层", memory:"小吃翻牌 · 配齐 8 对长沙小吃",
        puzzle:"拼图归位 · 点两块交换，拼好江阁夜景", stroke:"一笔画城墙 · 一笔走完所有连线",
        spot:"找不同 · 找出两幅画的 5 处不同", catch:"接住音符 · 滑动花瓣船接满 15 个",
        link:"文物连连看 · 连线不过 2 个拐弯" }[lm.sig || lm.game] || "小游戏";
      $("#placePlayBtn").textContent = isDone ? `再玩一次 · ${actName}` : `开始 · ${actName}`;
      $("#placeSheet").classList.add("open");
    }
    function closePlaceSheet(){
      $("#placeSheet").classList.remove("open");
      sheetLM = null;
    }
    $("#placeClose").addEventListener("click", closePlaceSheet);
    $("#placePlayBtn").addEventListener("click", ()=>{
      if(!sheetLM) return;
      const lm = sheetLM;
      closePlaceSheet();
      openGame(lm);
    });
    $("#placeFlyBtn").addEventListener("click", ()=>{ if(sheetLM) flyToLM(sheetLM); });
    /* ---------- 收藏浮层 ---------- */
    function toggleCollection(force){
      const p = $("#collectionPanel");
      const open = typeof force === "boolean" ? force : !p.classList.contains("open");
      p.classList.toggle("open", open);
      if(open) closePlaceSheet();
    }
    $("#collectionBtn").addEventListener("click", ()=> toggleCollection());
    $("#collectionClose").addEventListener("click", ()=> toggleCollection(false));

    