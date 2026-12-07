"use strict";
/* ============================================================
       关卡外壳：10 个地标各一个独立小游戏，全部只用点按 / 滑动
       基础手势完成核心操作（无双击、无长按），命中区大、反馈即时。
       所有小游戏共用 sigWrap 容器、解锁弹窗与 decorState（进度
       按关保留，中途关掉再进来不丢失），通关走 sigComplete →
       showSuccess 的原有解锁圣诞树流程。
       ============================================================ */
    const gameOverlay = $("#gameOverlay");

    function stateFor(lm){
      if(!decorState[lm.id]) decorState[lm.id] = { finished:false, sig:{} };
      return decorState[lm.id];
    }

    const GAME_TIPS = {
      fireworks: "橘子洲的圣诞烟花秀开场啦：照着上方<b>颜色顺序</b>，依次点下面的引线放烟花，点错也没关系。",
      simon: "给开福寺点灯祈福：先看灯笼<b>亮起的顺序</b>，再照着顺序点一遍。点错了就再看一遍，不着急。",
      coaster: "给世界之窗的过山车接轨道：<b>点一点轨道块</b>，它就转 90°。从左边车站出发，把轨道一路接通到右边的小旗子，小车就能跑完全程啦。",
      stack: "给 IFS 叠一座圣诞高楼：楼层会自己左右移动，<b>点一下舞台</b>它就落下来。叠满 <b>12 层</b>双塔的灯就亮啦——落偏了也没关系，接着叠。",
      memory: "步行街小吃翻牌：点开两张牌，<b>配成一对</b>就留下。把 8 对长沙小吃全配齐就过关，翻错了会自己翻回去。",
      puzzle: "杜甫江阁拼图：<b>点两块图</b>，它们就会交换位置。照着右上角的小图，把江阁夜景拼完整。",
      stroke: "天心阁一笔画：从任意一个光点出发，<b>逐个点相邻的光点</b>连线，一笔走完所有连线、同一段不能走两次。点错可以撤销一步。",
      spot: "爱晚亭找不同：左右两幅画有 <b>5 处不一样</b>，点一点你找到的地方，找满 5 处过关。停久了它会悄悄闪一下提示。",
      catch: "梅溪湖接音符：手指在舞台上<b>左右滑动</b>，用花瓣船接住落下来的音符和花瓣，接满 <b>15 个</b>过关。漏掉也没关系。",
      link: "博物院文物连连看：点两张<b>相同的文物牌</b>，中间连线不超过 2 个拐弯就能消除。卡住了点「提示」，没路可走时会自动洗牌。"
    };
    function openGame(lm){
      currentLM = lm;
      gameState = stateFor(lm);
      $("#gamePlace").textContent = lm.name;
      $("#gameMain").style.display = "block";
      $("#successPanel").classList.remove("show");
      $("#gameTip").innerHTML = GAME_TIPS[lm.sig || lm.game] || "";
      openSigGame(lm);
      gameOverlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }
    function closeGame(){
      stopTreeStage();
      stopSig();
      gameOverlay.classList.remove("open");
      document.body.style.overflow = "";
      currentLM = null; gameState = null;
    }

    /* ============================================================
       小游戏分发：三个招牌关（橘子洲烟花秀 / 开福寺灯序祈福 /
       世界之窗过山车接轨）+ 本轮新增七个小游戏（见 openSigGame 分发），
       共用 openGame 外壳、解锁弹窗与 decorState（进度按关保留）。
       无失败惩罚：点错只轻晃或重看一遍，随时可关掉离开。
       ============================================================ */
    let sigCtl = null;
    function stopSig(){
      if(sigCtl){ try{ sigCtl.stop(); }catch(e){} sigCtl = null; }
      const w = $("#sigWrap"); if(w) w.innerHTML = "";
    }
    function sigProg(){
      if(!gameState.sig) gameState.sig = {};
      return gameState.sig;
    }
    function sigComplete(){
      if(!currentLM || !gameState) return;
      if(gameState.finished){ showSuccess(); return; }
      gameState.finished = true;
      burst($("#sigWrap"), 26);
      setTimeout(showSuccess, 850);
    }
    function openSigGame(lm){
      stopSig();
      const wrap = $("#sigWrap");
      if(gameState.finished){
        const emoji = { fireworks:"🎆", simon:"🏮", coaster:"🎢", stack:"🏙️", memory:"🍢",
          puzzle:"🧩", spot:"🔍", stroke:"🖌️", catch:"🎵", link:"🏺" }[lm.sig || lm.game] || "🎄";
        wrap.innerHTML = `<div class="sig-done-box"><div class="big-emoji">${emoji}</div>
          <p>这一关已经完成啦，圣诞树在收藏里等你。</p>
          <button class="sig-big-btn" id="sigAgainBtn" type="button">看看我的圣诞树</button></div>`;
        $("#sigAgainBtn").addEventListener("click", showSuccess);
        return;
      }
      if(lm.sig === "fireworks") openFireworks(lm);
      else if(lm.sig === "simon") openSimon(lm);
      else if(lm.sig === "coaster") openCoaster(lm);
      else if(lm.game === "stack") openStack(lm);
      else if(lm.game === "memory") openMemory(lm);
      else if(lm.game === "puzzle") openPuzzle(lm);
      else if(lm.game === "stroke") openStroke(lm);
      else if(lm.game === "spot") openSpot(lm);
      else if(lm.game === "catch") openCatch(lm);
      else if(lm.game === "link") openLink(lm);
    }

    /* ---------- 橘子洲 · 烟花秀：按提示的颜色顺序点引线 ---------- */
    const FW_FUSES = [
      { n:"金", c:"#ffd94d", bg:"#c9971f" },
      { n:"红", c:"#ff6a55", bg:"#c22e20" },
      { n:"蓝", c:"#5dd6ff", bg:"#2470a8" },
      { n:"绿", c:"#7bc950", bg:"#3d7d2c" },
      { n:"紫", c:"#c39bff", bg:"#6d4fa1" }
    ];
    function openFireworks(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      const SEQ = [0,1,0,2,3,1,4,0];   // 金 红 金 蓝 绿 红 紫 金，共 8 发
      if(prog.fw == null) prog.fw = 0;
      wrap.innerHTML = `
        <div class="sig-stage" id="fwStage">${sceneBG(lm)}
          <div class="fw-seq">${SEQ.map((ci,i)=>`<span class="fw-dot" data-i="${i}"></span>`).join("")}</div>
          <canvas class="fw-canvas" id="fwCanvas"></canvas>
        </div>
        <div class="sig-hint" id="fwHint"></div>
        <div class="fw-fuses">${FW_FUSES.map((f,i)=>`<button class="fw-fuse" type="button" data-c="${i}" style="background:linear-gradient(180deg, ${f.c}, ${f.bg})">${f.n}</button>`).join("")}</div>
        <div class="sig-progress" id="fwProg"></div>`;
      const canvas = $("#fwCanvas"), ctx = canvas.getContext("2d");
      const stage = $("#fwStage");
      let W = 0, H = 0, raf = 0, dead = false, finIv = null;
      const parts = [], rockets = [];
      function sizeCanvas(){
        const r = stage.getBoundingClientRect();
        if(r.width < 10) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = r.width; H = r.height;
        canvas.width = Math.max(2, W * dpr); canvas.height = Math.max(2, H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      /* 粒子模型参照 fireworks-js（crashmax-dev/fireworks-js）：火箭带
         trace 拖尾升空；爆炸粒子各自 decay 衰减、速度阻尼、重力下坠、
         flickering 闪烁，速度按幂分布成不规则球面，lighter 叠加增亮 */
      function launch(ci){
        if(!W) sizeCanvas();
        rockets.push({ x: W * (0.2 + Math.random() * 0.6), y: H + 6,
          vy: -(H * 0.0125 + Math.random() * H * 0.003), targetY: H * (0.14 + Math.random() * 0.2),
          col: FW_FUSES[ci].c, trail: [] });
      }
      function explode(r){
        const n = 64;
        for(let i = 0; i < n; i++){
          const a = Math.random() * Math.PI * 2;
          const sp = .5 + Math.pow(Math.random(), .55) * 3.4;   // 速度幂分布：内慢外快成球
          parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: 1, decay: .005 + Math.random() * .009, ph: Math.random() * 6.28,
            col: Math.random() < .78 ? r.col : "#fff3c4", r: 1.3 + Math.random() * 1.7 });
        }
        for(let i = 0; i < 7; i++){ // 少量长寿星火，拖着细尾慢慢飘落
          const a = Math.random() * Math.PI * 2, sp = .4 + Math.random() * 1.1;
          parts.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - .4,
            life: 1, decay: .0035 + Math.random() * .003, ph: Math.random() * 6.28,
            col: "#ffe9a8", r: 1.1 + Math.random() * .8 });
        }
        parts.push({ x: r.x, y: r.y, vx: 0, vy: 0, life: 1, decay: .03, ph: 0, col: "#fff3c4", r: 3.4 });
      }
      let fwT = 0;
      function tick(){
        if(dead) return;
        fwT += .016;
        if(!W || Math.abs(stage.clientWidth - W) > 2) sizeCanvas();
        if(W){
          ctx.clearRect(0, 0, W, H);
          ctx.globalCompositeOperation = "lighter";
          for(let i = rockets.length - 1; i >= 0; i--){
            const r = rockets[i];
            r.trail.push({ x: r.x, y: r.y });
            if(r.trail.length > 9) r.trail.shift();
            r.y += r.vy; r.vy *= .996;
            r.trail.forEach((tp, ti)=>{ // trace 拖尾：越旧越淡越细
              ctx.globalAlpha = .08 + .5 * (ti / r.trail.length);
              ctx.fillStyle = "#ffca7a";
              ctx.beginPath(); ctx.arc(tp.x, tp.y, .8 + 1.6 * (ti / r.trail.length), 0, 7); ctx.fill();
            });
            ctx.globalAlpha = .95; ctx.fillStyle = "#fff3c4";
            ctx.beginPath(); ctx.arc(r.x, r.y, 2.3, 0, 7); ctx.fill();
            if(r.y <= r.targetY || r.vy > -1.2){ rockets.splice(i, 1); explode(r); }
          }
          for(let i = parts.length - 1; i >= 0; i--){
            const p = parts[i];
            const px = p.x, py = p.y;
            p.x += p.vx; p.y += p.vy;
            p.vx *= .986; p.vy = p.vy * .986 + .03;   // 阻尼（decay）+ 重力下坠
            p.life -= p.decay;
            if(p.life <= 0){ parts.splice(i, 1); continue; }
            const flick = .68 + .32 * Math.sin(fwT * 26 + p.ph * 9) * Math.sin(fwT * 7.3 + p.ph); // flickering
            ctx.strokeStyle = p.col; ctx.globalAlpha = Math.max(0, p.life) * .45 * flick;
            ctx.lineWidth = Math.max(.7, p.r * .75);
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke();   // trace 轨迹线
            ctx.globalAlpha = Math.max(0, p.life) * flick;
            ctx.fillStyle = p.col;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.min(1, p.life + .25), 0, 7); ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
        }
        raf = requestAnimationFrame(tick);
      }
      tick();
      const dots = [...wrap.querySelectorAll(".fw-dot")];
      const hint = $("#fwHint"), progEl = $("#fwProg");
      function refresh(){
        dots.forEach((d,i)=>{
          d.style.background = i < prog.fw ? FW_FUSES[SEQ[i]].c : "rgba(10,18,32,.45)";
          d.classList.toggle("now", i === prog.fw);
        });
        if(prog.fw < SEQ.length){
          hint.innerHTML = `下一发是 <b>${FW_FUSES[SEQ[prog.fw]].n}色</b>烟花，点对应的引线`;
          progEl.textContent = `烟花 ${prog.fw} / ${SEQ.length}`;
        }
      }
      refresh();
      if(prog.fw >= SEQ.length){
        hint.innerHTML = "<b>烟花秀放完啦！</b>";
        progEl.textContent = `烟花 ${SEQ.length} / ${SEQ.length}`;
        finIv = setTimeout(()=>{ finIv = null; if(!dead) sigComplete(); }, 600);
      }
      wrap.querySelectorAll(".fw-fuse").forEach(btn=>{
        btn.addEventListener("click", ()=>{
          if(dead || prog.fw >= SEQ.length) return;
          const ci = +btn.dataset.c;
          if(ci === SEQ[prog.fw]){
            launch(ci);
            prog.fw++;
            refresh();
            if(prog.fw >= SEQ.length){
              hint.innerHTML = "<b>压轴齐放！</b>这场烟花秀，送给最特别的你。";
              progEl.textContent = `烟花 ${SEQ.length} / ${SEQ.length}`;
              let k = 0;
              finIv = setInterval(()=>{
                launch(k % FW_FUSES.length);
                if(++k >= 4){ clearInterval(finIv); finIv = null; sigComplete(); }
              }, 260);
            }
          } else {
            btn.classList.remove("shake"); void btn.offsetWidth; btn.classList.add("shake");
            hint.innerHTML = `这发应该是 <b>${FW_FUSES[SEQ[prog.fw]].n}色</b>哦，再试试`;
          }
        });
      });
      sigCtl = { stop(){ dead = true; cancelAnimationFrame(raf); if(finIv){ clearInterval(finIv); finIv = null; } } };
    }

    /* ---------- 开福寺 · 灯序祈福：Simon 式记忆，点对敲钟 ---------- */
    function playBell(){
      try{
        // 与背景音乐共用同一个 AudioContext（见文末音乐系统），钟声直达
        // destination、音量高于 BGM 总线，两者同时响也不互相打断；
        // 共用上下文不关闭（关掉会把背景音乐一起掐断）
        const ac = getSharedAudioCtx();
        if(!ac) return;
        if(ac.state === "suspended") ac.resume();
        const t0 = ac.currentTime;
        [[392, .5], [1081, .22], [2112, .1]].forEach(([f, g], i)=>{
          const o = ac.createOscillator(), gn = ac.createGain();
          o.type = "sine"; o.frequency.value = f;
          gn.gain.setValueAtTime(0, t0);
          gn.gain.linearRampToValueAtTime(g * .5, t0 + .012);
          gn.gain.exponentialRampToValueAtTime(.0001, t0 + 2.4 - i * .5);
          o.connect(gn); gn.connect(ac.destination);
          o.start(t0); o.stop(t0 + 2.6);
        });
      }catch(e){ /* 静音/无音频环境：只用视觉反馈 */ }
    }
    function openSimon(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(prog.simonRound == null) prog.simonRound = 0;
      if(prog.simonRound >= 3){
        wrap.innerHTML = `<div class="sig-done-box"><div class="big-emoji">🏮</div><p>三轮祈福已经完成啦。</p></div>`;
        const tOut = setTimeout(()=> sigComplete(), 500);
        sigCtl = { stop(){ clearTimeout(tOut); } };
        return;
      }
      const LAMP_COLORS = ["#e23c2e", "#f0a22e", "#3fa7d6", "#2e9e5b", "#ff8ac2"];
      const ROUNDS = [3, 4, 5];
      const seqs = ROUNDS.map((len, r)=>{
        const rnd = mulberry(9000 + r * 37);
        return Array.from({ length: len }, ()=> Math.floor(rnd() * 5));
      });
      wrap.innerHTML = `
        <div class="sig-stage">${sceneBG(lm)}
          <div class="simon-row">${LAMP_COLORS.map((c,i)=>`<div class="simon-lamp" data-i="${i}" role="button" aria-label="灯笼 ${i+1}">${stickerSVG("lantern", c, false)}</div>`).join("")}</div>
        </div>
        <div class="sig-hint" id="smHint"></div>
        <button class="sig-big-btn" id="smReplay" type="button" style="display:none">再看一遍顺序</button>
        <div class="sig-progress" id="smProg"></div>`;
      const lamps = [...wrap.querySelectorAll(".simon-lamp")];
      const hint = $("#smHint"), progEl = $("#smProg"), replayBtn = $("#smReplay");
      let phase = "show", inputIdx = 0, timers = [];
      const later = (fn, ms)=>{ timers.push(setTimeout(fn, ms)); };
      function lightLamp(i, ms){
        lamps[i].classList.add("lit");
        later(()=> lamps[i].classList.remove("lit"), ms || 480);
      }
      function refreshProg(){ progEl.textContent = `祈福进度 · 第 ${Math.min(prog.simonRound + 1, 3)} / 3 轮`; }
      function playSeq(){
        phase = "show"; inputIdx = 0; replayBtn.style.display = "none";
        const seq = seqs[prog.simonRound];
        hint.textContent = `第 ${prog.simonRound + 1} 轮：看好灯笼亮起的顺序…`;
        seq.forEach((li, k)=> later(()=> lightLamp(li, 520), 650 + k * 780));
        later(()=>{ phase = "input"; hint.textContent = "轮到你啦：照着刚才的顺序点灯笼"; replayBtn.style.display = "block"; }, 650 + seq.length * 780 + 150);
      }
      refreshProg();
      lamps.forEach(lamp=>{
        lamp.addEventListener("click", ()=>{
          if(phase !== "input") return;
          const i = +lamp.dataset.i;
          const seq = seqs[prog.simonRound];
          lightLamp(i, 320);
          if(i === seq[inputIdx]){
            inputIdx++;
            if(inputIdx >= seq.length){
              phase = "done";
              replayBtn.style.display = "none";
              prog.simonRound++;
              refreshProg();
              if(prog.simonRound >= ROUNDS.length){
                hint.innerHTML = "<b>三轮祈福完成！</b>开福寺的钟声，为你而鸣。";
                lamps.forEach((l, k)=> later(()=> l.classList.add("lit"), k * 90));
                playBell();
                later(()=> sigComplete(), 1100);
              } else {
                hint.textContent = "全对啦！记住下一轮的顺序…";
                later(playSeq, 1200);
              }
            }
          } else {
            phase = "show";
            lamp.classList.remove("shake"); void lamp.offsetWidth; lamp.classList.add("shake");
            hint.textContent = "顺序不对哦，没关系，再看一遍刚才的顺序";
            later(playSeq, 1000);
          }
        });
      });
      replayBtn.addEventListener("click", ()=>{ if(phase === "input") playSeq(); });
      later(playSeq, 500);
      sigCtl = { stop(){ timers.forEach(clearTimeout); timers = []; } };
    }

    /* ---------- 世界之窗 · 过山车接轨：点轨道块旋转 90°，从车站接通到终点旗帜 ----------
       5 列 × 4 行轨道格（直道 / 弯道两种块），单击旋转 90°，无双击无长按。
       从左侧车站出发、已连通的轨道段实时亮暖金色并有微光流动，玩家随时
       看得清「通到哪了」；接通右侧终点后，小过山车沿轨道跑完全程（爬升慢、
       下冲快），到站后全园灯光庆祝，再走 sigComplete 原有解锁流程。
       布局已经脚本断言验证：初始未通（仅车站格亮）、解法接通且路径 11 格、
       转动诱饵格不破坏解法（多解法可通）、提示指向解法路径上第一块未对准的格。 */
    function openCoaster(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      const COLS = 5, ROWS = 4, CELL = 56, GX = 60, GY = 48;
      const START = 5, EXIT = 19;                    // (1,0) 车站进口格 / (3,4) 终点出口格
      // [类型 S直道 / C弯道, 解法朝向（诱饵格为 null）, 初始朝向]，朝向为顺时针 90° 圈数 0..3
      const BOARD = [
        ["C",null,1],["C",1,2],["S",1,0],["C",2,0],["C",null,3],
        ["S",1,1],   ["C",3,0],["S",null,0],["S",0,1],["C",null,2],
        ["S",null,1],["C",null,0],["C",1,3],["C",3,1],["S",null,0],
        ["C",null,3],["S",null,1],["C",0,2],["S",1,0],["S",1,0]
      ];
      if(!Array.isArray(prog.coaster) || prog.coaster.length !== 20)
        prog.coaster = BOARD.map(b => b[2]);
      const rots = prog.coaster;                     // 进度按关保留，中途退出再进来不丢失
      const disp = rots.map(r => r * 90);            // 显示角度（累计，避免 270°→0° 倒转）
      const DR = [-COLS, 1, COLS, -1];               // 北 / 东 / 南 / 西 的邻居偏移
      const U = [[0,-1],[1,0],[0,1],[-1,0]];         // 四个方向的单位向量
      const ports = (t, r) => t === "S" ? (r % 2 === 0 ? [0,2] : [1,3]) : [r, (r + 1) % 4];
      function compute(){
        const lit = new Set(), parent = new Map();
        if(ports(BOARD[START][0], rots[START]).includes(3)){
          lit.add(START); parent.set(START, { from:-1, dir:3 });
        }
        const q = [...lit];
        while(q.length){
          const cur = q.shift(), r = (cur / COLS) | 0, c = cur % COLS;
          for(const d of ports(BOARD[cur][0], rots[cur])){
            if(d === 0 && r === 0) continue;
            if(d === 2 && r === ROWS - 1) continue;
            if(d === 1 && c === COLS - 1) continue;
            if(d === 3 && c === 0) continue;
            const nb = cur + DR[d];
            if(lit.has(nb)) continue;
            if(ports(BOARD[nb][0], rots[nb]).includes((d + 2) % 4)){
              lit.add(nb); parent.set(nb, { from:cur, dir:(d + 2) % 4 }); q.push(nb);
            }
          }
        }
        return { lit, parent,
          won: lit.has(EXIT) && ports(BOARD[EXIT][0], rots[EXIT]).includes(1) };
      }
      /* ---- 舞台：国潮几何夜景（摩天轮剪影 + 铁塔剪影 + 串灯），中央轨道格 ---- */
      const srnd = mulberry(4242);
      let stars = "";
      for(let i = 0; i < 30; i++)
        stars += `<circle cx="${(srnd() * 400).toFixed(0)}" cy="${(srnd() * 250).toFixed(0)}" r="${(0.8 + srnd() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.25 + srnd() * 0.5).toFixed(2)}"/>`;
      let wheelBulbs = "";
      for(let i = 0; i < 8; i++){
        const a = i * Math.PI / 4;
        wheelBulbs += `<rect class="cst-party-bulb" x="${(30 + 33 * Math.cos(a) - 3.4).toFixed(1)}" y="${(62 + 33 * Math.sin(a) - 3.4).toFixed(1)}" width="6.8" height="6.8" fill="#e8b64c" opacity=".45" style="animation-delay:${(i * 0.07).toFixed(2)}s"/>`;
      }
      let stringBulbs = "";
      const bulbCols = ["#e8503f", "#f2b544", "#3fa7d6", "#7bc950", "#ff8ac2"];
      for(let i = 0; i < 9; i++){
        const bx = 22 + i * 44.5, by = 15 + Math.sin(i * 1.15) * 5 + (i % 2) * 3;
        stringBulbs += `<circle class="cst-party-bulb" cx="${bx.toFixed(0)}" cy="${by.toFixed(0)}" r="3.4" fill="${bulbCols[i % 5]}" opacity=".55" style="animation-delay:${(i * 0.09).toFixed(2)}s"/>`;
      }
      let cells = "";
      for(let i = 0; i < 20; i++){
        const r = (i / COLS) | 0, c = i % COLS;
        const cx = GX + c * CELL + CELL / 2, cy = GY + r * CELL + CELL / 2;
        const d = BOARD[i][0] === "S" ? "M0,-27 V27" : "M0,-27 A27,27 0 0 1 27,0";
        cells += `<g class="cst-cell" data-i="${i}" transform="translate(${cx},${cy})">
          <rect class="cst-frame" x="-27" y="-27" width="54" height="54" rx="9" fill="rgba(10,18,32,.38)" stroke="rgba(253,246,227,.16)" stroke-width="1.4"/>
          <g class="cst-rot" style="transform:rotate(${rots[i] * 90}deg)">
            <rect x="-28" y="-28" width="56" height="56" fill="rgba(0,0,0,0)"/>
            <path d="${d}" fill="none" stroke="#42546e" stroke-width="13" stroke-linecap="round"/>
            <path d="${d}" fill="none" stroke="#8fa5bb" stroke-width="2.6" stroke-dasharray="4.5 5.5" stroke-linecap="round"/>
            <path class="cst-glowp" d="${d}" fill="none" stroke="#ffb62e" stroke-width="13" stroke-linecap="round" opacity="0" style="filter:drop-shadow(0 0 5px rgba(255,182,46,.85))"/>
            <path class="cst-flowp" d="${d}" fill="none" stroke="#fff3c4" stroke-width="3.2" stroke-dasharray="9 23" stroke-linecap="round" opacity="0"/>
          </g>
          <rect class="cst-hit" x="-28" y="-28" width="56" height="56" fill="rgba(0,0,0,0)"/>
          <rect class="cst-hintring" x="-27" y="-27" width="54" height="54" rx="9" fill="none" stroke="#ffd94d" stroke-width="3" opacity="0"/>
        </g>`;
      }
      wrap.innerHTML = `
        <div class="sig-stage" id="cstStage">
          <svg class="cst-svg" viewBox="0 0 400 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs><linearGradient id="cstSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#1d3a6e"/><stop offset=".62" stop-color="#14294d"/><stop offset="1" stop-color="#0d1830"/>
            </linearGradient></defs>
            <rect width="400" height="310" fill="url(#cstSky)"/>
            ${stars}
            <circle cx="316" cy="30" r="13" fill="#f7e3ac"/>
            <path d="M2,12 Q110,32 205,14 T398,12" fill="none" stroke="rgba(253,246,227,.4)" stroke-width="1.6"/>
            ${stringBulbs}
            <g stroke="#8fa5bb" stroke-width="3.4" fill="none" opacity=".5"><circle cx="30" cy="62" r="33"/></g>
            <g stroke="#8fa5bb" stroke-width="1.7" opacity=".5"><path d="M30 29 V95 M-3 62 H63 M7 39 L53 85 M53 39 L7 85"/></g>
            ${wheelBulbs}
            <polygon points="30,95 16,140 44,140" fill="none" stroke="#66727e" stroke-width="4" stroke-linejoin="round" opacity=".55"/>
            <path d="M366 128 C370 96 373 62 375 34 L379 34 C381 62 384 96 388 128 L382 128 C379 98 377 76 377 56 C377 76 375 98 372 128 Z" fill="#77858f" opacity=".6"/>
            <circle class="cst-party-bulb" cx="377" cy="26" r="3.6" fill="#e8b64c" opacity=".5"/>
            <rect x="52" y="40" width="296" height="240" rx="14" fill="rgba(8,15,30,.55)" stroke="rgba(242,181,68,.35)" stroke-width="1.6"/>
            <path d="M20,132 H60" stroke="#42546e" stroke-width="11" stroke-linecap="round"/>
            <path id="cstStubGlow" d="M20,132 H60" stroke="#ffb62e" stroke-width="11" stroke-linecap="round" opacity="0" style="filter:drop-shadow(0 0 5px rgba(255,182,46,.85))"/>
            <g>
              <rect x="7" y="106" width="32" height="27" fill="#22344e" stroke="rgba(242,181,68,.6)" stroke-width="1.4"/>
              <polygon points="3,106 43,106 35,94 11,94" fill="#b3352a"/>
              <rect x="18" y="116" width="10" height="17" fill="#0f1c2c"/>
              <text x="23" y="88" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffd97a">车站</text>
            </g>
            <path d="M340,244 H376" stroke="#42546e" stroke-width="11" stroke-linecap="round"/>
            <path id="cstExitGlow" d="M340,244 H376" stroke="#ffb62e" stroke-width="11" stroke-linecap="round" opacity="0" style="filter:drop-shadow(0 0 5px rgba(255,182,46,.85))"/>
            <line x1="380" y1="216" x2="380" y2="248" stroke="#fdf6e3" stroke-width="2.6"/>
            <polygon points="380,216 397,221.5 380,228" fill="#e8503f"/>
            <ellipse cx="380" cy="249" rx="9" ry="2.6" fill="rgba(0,0,0,.35)"/>
            ${cells}
            <rect y="284" width="400" height="26" fill="#101f36"/>
            <rect y="284" width="400" height="2.4" fill="rgba(242,181,68,.5)"/>
            <g id="cstCar" opacity="0">
              <rect x="-15" y="-15" width="30" height="11" rx="4" fill="#e8503f" stroke="#ffd97a" stroke-width="1.6"/>
              <rect x="-8" y="-22" width="15" height="8" rx="3" fill="#b3352a" stroke="#ffd97a" stroke-width="1.2"/>
              <circle cx="-4" cy="-9.5" r="1.9" fill="#fff3c4"/><circle cx="4" cy="-9.5" r="1.9" fill="#fff3c4"/>
              <circle cx="-9" cy="-1" r="3.6" fill="#2b3442" stroke="#fdf6e3" stroke-width="1.4"/>
              <circle cx="9" cy="-1" r="3.6" fill="#2b3442" stroke="#fdf6e3" stroke-width="1.4"/>
            </g>
          </svg>
        </div>
        <div class="sig-hint" id="cstHint">点一点轨道块转一转，把金线从左边车站接通到右边的小旗子</div>
        <div class="sig-btn-row"><button class="sig-ghost-btn" id="cstHintBtn" type="button">提 示 一 下</button></div>
        <div class="sig-progress" id="cstProg"></div>`;
      const cellEls = [...wrap.querySelectorAll(".cst-cell")];
      const rotEls = [...wrap.querySelectorAll(".cst-rot")];
      const stubGlow = wrap.querySelector("#cstStubGlow"), exitGlow = wrap.querySelector("#cstExitGlow");
      const car = wrap.querySelector("#cstCar");
      const hint = $("#cstHint"), progEl = $("#cstProg"), hintBtn = $("#cstHintBtn");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dead = false, running = false, raf = 0, timers = [];
      const later = (fn, ms) => { timers.push(setTimeout(()=>{ if(!dead) fn(); }, ms)); };
      function clearHintRing(){
        cellEls.forEach(g => {
          const ring = g.querySelector(".cst-hintring");
          ring.setAttribute("opacity", "0"); ring.classList.remove("cst-hintpulse");
        });
      }
      function paint(){
        const st = compute();
        cellEls.forEach((g, i) => {
          const lit = st.lit.has(i);
          g.querySelector(".cst-glowp").setAttribute("opacity", lit ? ".95" : "0");
          const fl = g.querySelector(".cst-flowp");
          fl.setAttribute("opacity", lit ? ".9" : "0");
          fl.classList.toggle("cst-flowdash", lit);
          g.querySelector(".cst-frame").setAttribute("stroke",
            lit ? "rgba(255,205,90,.55)" : "rgba(253,246,227,.16)");
        });
        stubGlow.setAttribute("opacity", st.lit.has(START) ? ".95" : "0");
        exitGlow.setAttribute("opacity", st.won ? ".95" : "0");
        progEl.textContent = st.won ? "轨道接通啦！" : `轨道已点亮 ${st.lit.size} 段`;
        return st;
      }
      /* 小车路径：车站外 → 逐格（进口边中点 → 格心/弧心 → 出口边中点）→ 终点外 */
      function buildCarPts(parent){
        const cellsPath = [];
        let cur = EXIT;
        while(cur !== -1 && cur !== undefined){
          cellsPath.unshift(cur);
          const p = parent.get(cur);
          if(!p) break;
          cur = p.from;
        }
        const center = i => [GX + (i % COLS) * CELL + CELL / 2, GY + ((i / COLS) | 0) * CELL + CELL / 2];
        const pts = [[24, GY + CELL + CELL / 2]];
        cellsPath.forEach((ci, k) => {
          const [cx, cy] = center(ci);
          const inDir = parent.get(ci).dir;
          const outDir = k < cellsPath.length - 1 ? (parent.get(cellsPath[k + 1]).dir + 2) % 4 : 1;
          const inp = [cx + U[inDir][0] * 28, cy + U[inDir][1] * 28];
          let mid;
          if(BOARD[ci][0] === "S") mid = [cx, cy];
          else {
            const k2 = 28 * (1 - Math.SQRT1_2);
            mid = [cx + (U[inDir][0] + U[outDir][0]) * k2, cy + (U[inDir][1] + U[outDir][1]) * k2];
          }
          const outp = [cx + U[outDir][0] * 28, cy + U[outDir][1] * 28];
          pts.push(inp, mid, outp);
        });
        pts.push([384, GY + 3 * CELL + CELL / 2]);
        return pts.filter((p, i) => i === 0 ||
          Math.abs(p[0] - pts[i - 1][0]) > .01 || Math.abs(p[1] - pts[i - 1][1]) > .01);
      }
      function runCar(parent){
        if(dead) return;
        const pts = buildCarPts(parent);
        const segs = [];
        let eff = 0;
        for(let i = 0; i < pts.length - 1; i++){
          const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
          const len = Math.hypot(dx, dy);
          const f = reduced ? 1 : (dy > 2 ? 1.65 : dy < -2 ? 0.55 : 1);   // 下冲快、爬升慢
          segs.push({ len, f, ang: Math.atan2(dy, dx) * 180 / Math.PI });
          eff += len / f;
        }
        const base = eff / (reduced ? 2.2 : 3.1);          // 目标总时长约 3.1 秒
        let seg = 0, dist = 0, ang = 0, last = performance.now();
        car.setAttribute("opacity", "1");
        function frame(now){
          if(dead) return;
          const dt = Math.min(50, now - last); last = now;
          dist += base * segs[seg].f * dt / 1000;
          while(seg < segs.length - 1 && dist >= segs[seg].len){ dist -= segs[seg].len; seg++; }
          const s = segs[seg], t = s.len ? Math.min(1, dist / s.len) : 1;
          const x = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * t;
          const y = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * t;
          const target = reduced ? 0 : Math.max(-40, Math.min(40, s.ang));
          ang += (target - ang) * .18;
          car.setAttribute("transform", `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          if(seg === segs.length - 1 && t >= 1){ party(); return; }
          raf = requestAnimationFrame(frame);
        }
        raf = requestAnimationFrame(frame);
      }
      function party(){
        hint.innerHTML = "<b>到站啦！</b>世界之窗的灯全亮起来了，为你庆祝一下。";
        wrap.querySelectorAll(".cst-party-bulb").forEach(b => {
          b.setAttribute("fill", "#ffd94d"); b.setAttribute("opacity", "1");
          b.classList.add("cst-party-light");
        });
        later(()=> sigComplete(), 1300);
      }
      function onWon(st){
        running = true;
        clearHintRing();
        hint.innerHTML = "<b>接通啦！</b>小过山车出发咯——";
        later(()=> runCar(st.parent), 480);
      }
      cellEls.forEach(g => g.addEventListener("click", ()=>{
        if(dead || running) return;
        const i = +g.dataset.i;
        rots[i] = (rots[i] + 1) % 4;
        disp[i] += 90;
        rotEls[i].style.transform = `rotate(${disp[i]}deg)`;
        clearHintRing();
        const st = paint();
        if(st.won) onWon(st);
      }));
      hintBtn.addEventListener("click", ()=>{
        if(dead || running) return;
        clearHintRing();
        let idx = -1;
        for(let i = 0; i < 20; i++)
          if(BOARD[i][1] != null && rots[i] !== BOARD[i][1]){ idx = i; break; }
        if(idx < 0){
          hint.innerHTML = "轨道都对准啦，就等小车跑完全程！";
          return;
        }
        const ring = cellEls[idx].querySelector(".cst-hintring");
        ring.setAttribute("opacity", "1"); ring.classList.add("cst-hintpulse");
        hint.innerHTML = "试试转一转<b>发光圈圈</b>里的那块轨道";
      });
      const st0 = paint();
      if(st0.won) onWon(st0);   // 上次退出时已接通：进来直接发车庆祝
      sigCtl = { stop(){
        dead = true; cancelAnimationFrame(raf);
        timers.forEach(clearTimeout); timers = [];
      } };
    }

    /* ============================================================
       新增小游戏（本轮替换原贴纸布置关）：玩法规则参照 GitHub 上
       的经典单文件实现（stack / memory-match / swap-puzzle /
       hitohude 一笔画 / spot-difference / catcher / link-match），
       全部只用点按 / 滑动完成核心操作：命中区大、反馈即时、无双击
       无长按、无失败惩罚、无倒计时；进度存 sigProg() 按关保留。
       ============================================================ */

    /* ---------- IFS · 叠高楼：楼层横移，点屏落下，悬空切掉，叠满 12 层 ---------- */
    function openStack(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(!Array.isArray(prog.stack)) prog.stack = [];   // [{x,w}] 已落稳的楼层（% 坐标）
      const TARGET = 12, FH = 6.1, BASE = 4;             // 层高 % / 地面高度 %
      wrap.innerHTML = `
        <div class="sig-stage stack-stage" id="stkStage">
          <div class="stk-twin" aria-hidden="true"><i></i><i></i></div>
          <div class="stk-ground"></div>
          <div class="stk-floors"></div>
          <div class="stk-mover" hidden></div>
        </div>
        <div class="sig-hint" id="stkHint">点一下舞台，落下这一层</div>
        <button class="sig-big-btn" id="stkBtn" type="button">放 下 这 一 层</button>
        <div class="sig-progress" id="stkProg"></div>`;
      const stage = $("#stkStage"), floorsEl = wrap.querySelector(".stk-floors"),
            mover = wrap.querySelector(".stk-mover"),
            hint = $("#stkHint"), progEl = $("#stkProg"), btn = $("#stkBtn");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dead = false, raf = 0, last = performance.now(), celebTimer = null;
      let cur = null;   // {x, w, dir, speed, b, falling, vy}
      function paintFloors(){
        floorsEl.innerHTML = prog.stack.map((f,i)=>
          `<div class="stk-floor" style="left:${f.x}%;width:${f.w}%;bottom:${BASE + i * FH}%"></div>`).join("");
        progEl.textContent = `已叠 ${prog.stack.length} / ${TARGET} 层`;
      }
      function spawn(){
        const top = prog.stack[prog.stack.length - 1];
        const w = top ? top.w : 44;
        const dir = prog.stack.length % 2 ? -1 : 1;
        cur = { x: dir > 0 ? 0 : 100 - w, w, dir,
                speed: (30 + prog.stack.length * 1.5) * (reduced ? .55 : 1),
                b: BASE + prog.stack.length * FH + 13, falling: false, vy: 0 };
        mover.hidden = false;
        paintMover();
      }
      function paintMover(){
        if(!cur) return;
        mover.style.left = cur.x + "%";
        mover.style.width = cur.w + "%";
        mover.style.bottom = cur.b + "%";
      }
      function resolveDrop(){
        const n = prog.stack.length;
        const prev = n ? prog.stack[n - 1] : { x: cur.x, w: cur.w };
        const ox = Math.max(cur.x, prev.x);
        const ow = Math.min(cur.x + cur.w, prev.x + prev.w) - ox;
        if(ow < 4){   // 完全落空：不判死，当前宽度不变，再来一层
          hint.textContent = "差一点点～没关系，再试一层";
          spawn();
          return;
        }
        let w = Math.max(ow, 12);                        // 放宽判定：最细也保留 12%
        let x = Math.min(Math.max(ox + ow / 2 - w / 2, 0), 100 - w);
        prog.stack.push({ x: Math.round(x * 10) / 10, w: Math.round(w * 10) / 10 });
        paintFloors();
        if(prog.stack.length >= TARGET){
          cur = null; mover.hidden = true;
          stage.classList.add("lit");
          hint.innerHTML = "<b>双塔灯光亮起啦！</b>这座圣诞高楼，叠成了。";
          btn.disabled = true;
          celebTimer = setTimeout(()=>{ if(!dead) sigComplete(); }, 1250);
        } else {
          hint.textContent = prog.stack.length >= TARGET - 3 ? "就差最后几层啦，稳住" : "好！点一下舞台，落下这一层";
          spawn();
        }
      }
      function frame(now){
        if(dead) return;
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if(cur){
          if(cur.falling){
            cur.vy += 300 * dt;
            cur.b -= cur.vy * dt;
            const target = BASE + prog.stack.length * FH;
            if(cur.b <= target){ cur.b = target; paintMover(); resolveDrop(); }
            else paintMover();
          } else {
            cur.x += cur.dir * cur.speed * dt;
            if(cur.x <= 0){ cur.x = 0; cur.dir = 1; }
            if(cur.x + cur.w >= 100){ cur.x = 100 - cur.w; cur.dir = -1; }
            paintMover();
          }
        }
        raf = requestAnimationFrame(frame);
      }
      function drop(){
        if(dead || !cur || cur.falling || prog.stack.length >= TARGET) return;
        cur.falling = true; cur.vy = 0;
      }
      stage.addEventListener("pointerdown", drop);
      btn.addEventListener("click", drop);
      paintFloors();
      if(prog.stack.length >= TARGET){
        stage.classList.add("lit");
        hint.innerHTML = "<b>双塔灯光亮起啦！</b>";
        btn.disabled = true;
        celebTimer = setTimeout(()=>{ if(!dead) sigComplete(); }, 700);
      } else {
        spawn();
      }
      raf = requestAnimationFrame(frame);
      sigCtl = { stop(){ dead = true; cancelAnimationFrame(raf); if(celebTimer) clearTimeout(celebTimer); } };
    }

    /* ---------- 黄兴路步行街 · 小吃翻牌配对：4×4，8 对长沙小吃 ---------- */
    const SNACK_ART = {
      doufu: `<path d="M16 56 h68 l-9 24 a6 6 0 0 1 -6 4 h-38 a6 6 0 0 1 -6 -4 z" fill="#33506e"/><rect x="30" y="34" width="15" height="15" rx="3" transform="rotate(-8 37 41)" fill="#2b2b30"/><rect x="48" y="30" width="15" height="15" rx="3" transform="rotate(6 55 37)" fill="#3a3a40"/><rect x="40" y="44" width="15" height="15" rx="3" transform="rotate(-3 47 51)" fill="#232328"/><circle cx="37" cy="41" r="1.8" fill="#8a8a92"/><circle cx="55" cy="37" r="1.8" fill="#9a9aa2"/><circle cx="47" cy="51" r="1.8" fill="#8a8a92"/><path d="M36 22 c-3 -5 3 -7 0 -12 M52 22 c-3 -5 3 -7 0 -12 M66 22 c-3 -5 3 -7 0 -12" stroke="#b9c9de" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
      baba: `<ellipse cx="50" cy="66" rx="27" ry="12" fill="#d9903f"/><ellipse cx="50" cy="52" rx="24" ry="11" fill="#e8a54c"/><ellipse cx="50" cy="39" rx="20" ry="10" fill="#d9903f"/><ellipse cx="43" cy="35" rx="6" ry="3" fill="#f7cf8e"/><ellipse cx="58" cy="49" rx="6" ry="3" fill="#f7cf8e"/><ellipse cx="42" cy="63" rx="6" ry="3" fill="#f7cf8e"/><circle cx="50" cy="24" r="3" fill="#c22e20"/>`,
      xia: `<circle cx="28" cy="32" r="11" fill="#d63c2f"/><circle cx="72" cy="32" r="11" fill="#d63c2f"/><circle cx="28" cy="32" r="5" fill="#e86a5a"/><circle cx="72" cy="32" r="5" fill="#e86a5a"/><path d="M28 26 C36 14 44 10 48 6 M72 26 C64 14 56 10 52 6" stroke="#a02c22" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="58" rx="15" ry="21" fill="#c22e20"/><path d="M37 48 h26 M36 58 h28 M37 68 h26" stroke="#e86a5a" stroke-width="3" stroke-linecap="round"/><polygon points="38,78 62,78 50,90" fill="#d63c2f"/><circle cx="44" cy="38" r="2.6" fill="#2b2b30"/><circle cx="56" cy="38" r="2.6" fill="#2b2b30"/>`,
      naicha: `<rect x="57" y="8" width="7" height="30" rx="3" transform="rotate(14 60 23)" fill="#e8503f"/><path d="M31 28 h38 l-4.5 50 a6 6 0 0 1 -6 5 h-17 a6 6 0 0 1 -6 -5 z" fill="#f7ecd2" stroke="#c9a86a" stroke-width="2.5"/><path d="M33.5 40 h33 l-1.6 20 h-29.8 z" fill="#c98d54"/><circle cx="42" cy="72" r="3.4" fill="#3a2a20"/><circle cx="52" cy="75" r="3.4" fill="#3a2a20"/><circle cx="59" cy="70" r="3.4" fill="#3a2a20"/><path d="M31 28 h38" stroke="#b3352a" stroke-width="4"/>`,
      kaochang: `<line x1="24" y1="82" x2="58" y2="48" stroke="#c9a86a" stroke-width="4" stroke-linecap="round"/><rect x="34" y="22" width="46" height="21" rx="10.5" transform="rotate(38 57 32)" fill="#b5502f"/><path d="M46 24 l6 12 M58 29 l6 12 M70 34 l5 10" stroke="#7e2f16" stroke-width="3" stroke-linecap="round" transform="rotate(8 57 32)"/>`,
      bing: `<circle cx="50" cy="50" r="29" fill="#e8b64c"/><circle cx="50" cy="50" r="29" fill="none" stroke="#c98d2e" stroke-width="3"/><circle cx="50" cy="50" r="20" fill="none" stroke="#d99a26" stroke-width="2" stroke-dasharray="4 5"/><circle cx="40" cy="42" r="2.4" fill="#3d7d2c"/><circle cx="58" cy="38" r="2.4" fill="#3d7d2c"/><circle cx="62" cy="56" r="2.4" fill="#3d7d2c"/><circle cx="44" cy="60" r="2.4" fill="#3d7d2c"/><circle cx="52" cy="48" r="2.4" fill="#3d7d2c"/>`,
      peiliao: `<path d="M20 52 h60 l-7 22 a6 6 0 0 1 -6 4 h-34 a6 6 0 0 1 -6 -4 z" fill="#b3352a"/><ellipse cx="50" cy="50" rx="30" ry="7" fill="#7e2013"/><circle cx="36" cy="48" r="4" fill="#7bc950"/><circle cx="48" cy="46" r="4" fill="#e23c2e"/><circle cx="60" cy="48" r="4" fill="#ffd94d"/><circle cx="42" cy="51" r="3.4" fill="#3d7d2c"/><circle cx="55" cy="51" r="3.4" fill="#ff8ac2"/><path d="M30 84 h40" stroke="#8a5a34" stroke-width="4" stroke-linecap="round"/>`,
      tangshui: `<path d="M18 50 h64 l-8 26 a6 6 0 0 1 -6 4 h-36 a6 6 0 0 1 -6 -4 z" fill="#7fa8c9"/><ellipse cx="50" cy="49" rx="32" ry="7.5" fill="#e8a13c"/><circle cx="38" cy="47" r="5.5" fill="#fff7e8"/><circle cx="52" cy="45" r="5.5" fill="#fff7e8"/><circle cx="63" cy="48" r="5" fill="#fff7e8"/><path d="M62 30 c6 -8 14 -10 20 -8 c-2 7 -8 12 -16 13" fill="#7bc950"/><path d="M28 86 h44" stroke="#5d84a9" stroke-width="4" stroke-linecap="round"/>`
    };
    const SNACK_NAMES = { doufu:"臭豆腐", baba:"糖油粑粑", xia:"口味虾", naicha:"奶茶", kaochang:"烤肠", bing:"葱油饼", peiliao:"配料碗", tangshui:"糖水" };
    function openMemory(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      const IDS = Object.keys(SNACK_ART);
      if(!Array.isArray(prog.memDeck) || prog.memDeck.length !== 16){
        const deck = [...IDS, ...IDS];
        for(let i = deck.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
        prog.memDeck = deck; prog.memDone = [];
      }
      if(!Array.isArray(prog.memDone)) prog.memDone = [];
      wrap.innerHTML = `
        <div class="mem-grid" id="memGrid">${prog.memDeck.map((id,i)=>`
          <button class="mem-card${prog.memDone.includes(i) ? " matched" : ""}" type="button" data-i="${i}" aria-label="小吃牌 ${i+1}">
            <span class="mem-inner">
              <span class="mem-face mem-back">福</span>
              <span class="mem-face mem-front"><svg viewBox="0 0 100 100" aria-hidden="true">${SNACK_ART[id]}</svg><span class="mem-name">${SNACK_NAMES[id]}</span></span>
            </span>
          </button>`).join("")}
        </div>
        <div class="sig-hint" id="memHint">点开两张牌，配成一对</div>
        <div class="sig-progress" id="memProg"></div>`;
      const hint = $("#memHint"), progEl = $("#memProg");
      const cards = [...wrap.querySelectorAll(".mem-card")];
      let openIdx = -1, lock = false, timers = [];
      const later = (fn, ms)=>{ timers.push(setTimeout(fn, ms)); };
      function refresh(){
        progEl.textContent = `已配对 ${prog.memDone.length / 2} / 8 对`;
      }
      refresh();
      if(prog.memDone.length >= 16){
        hint.innerHTML = "<b>8 对小吃全配齐啦！</b>";
        later(()=> sigComplete(), 600);
      }
      cards.forEach(card=>{
        card.addEventListener("click", ()=>{
          const i = +card.dataset.i;
          if(lock || prog.memDone.includes(i) || i === openIdx || card.classList.contains("open")) return;
          card.classList.add("open");
          if(openIdx < 0){ openIdx = i; return; }
          const a = openIdx; openIdx = -1;
          if(prog.memDeck[a] === prog.memDeck[i]){
            prog.memDone.push(a, i);
            cards[a].classList.add("matched"); card.classList.add("matched");
            hint.innerHTML = `<b>${SNACK_NAMES[prog.memDeck[i]]}</b>配对成功！`;
            refresh();
            if(prog.memDone.length >= 16){
              hint.innerHTML = "<b>8 对长沙小吃全配齐啦！</b>步行街的夜宵摊，齐活。";
              later(()=> sigComplete(), 950);
            }
          } else {
            lock = true;
            hint.textContent = "这两张不一样，记住它们的位置";
            later(()=>{ cards[a].classList.remove("open"); card.classList.remove("open"); lock = false; }, 680);
          }
        });
      });
      sigCtl = { stop(){ timers.forEach(clearTimeout); timers = []; } };
    }

    /* ---------- 杜甫江阁 · 拼图归位：3×3，点两块交换 ---------- */
    function jiangeSVG(){
      return `<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="jgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16283f"/><stop offset=".72" stop-color="#2c4a6e"/><stop offset="1" stop-color="#3a5a7d"/></linearGradient>
          <linearGradient id="jgRiv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d4468"/><stop offset="1" stop-color="#0c2237"/></linearGradient>
        </defs>
        <rect width="300" height="232" fill="url(#jgSky)"/>
        <circle cx="240" cy="50" r="19" fill="#f7e3ac"/>
        <circle cx="36" cy="42" r="1.8" fill="#fff" opacity=".8"/><circle cx="88" cy="26" r="1.4" fill="#fff" opacity=".6"/>
        <circle cx="150" cy="36" r="1.6" fill="#fff" opacity=".7"/><circle cx="282" cy="96" r="1.5" fill="#fff" opacity=".6"/>
        <circle cx="58" cy="96" r="1.4" fill="#fff" opacity=".5"/><circle cx="196" cy="22" r="1.3" fill="#fff" opacity=".6"/>
        <polygon points="0,178 52,138 104,172 150,146 208,176 258,142 300,170 300,232 0,232" fill="#122539" opacity=".75"/>
        <rect x="92" y="216" width="116" height="9" fill="#5d2d23"/>
        <rect x="100" y="207" width="100" height="9" fill="#6e3a2c"/>
        <rect x="107" y="166" width="86" height="42" fill="#7e2a1e"/>
        <rect x="119" y="178" width="14" height="24" fill="#ffca7a"/>
        <rect x="167" y="178" width="14" height="24" fill="#ffca7a"/>
        <rect x="143" y="176" width="14" height="32" fill="#38130a"/>
        <polygon points="90,168 210,168 186,142 114,142" fill="#274b63"/>
        <polygon points="90,168 210,168 186,142 114,142" fill="none" stroke="#c9a227" stroke-width="2.4"/>
        <rect x="121" y="116" width="58" height="28" fill="#7e2a1e"/>
        <rect x="141" y="122" width="18" height="16" fill="#ffca7a"/>
        <polygon points="102,118 198,118 178,96 122,96" fill="#274b63"/>
        <polygon points="102,118 198,118 178,96 122,96" fill="none" stroke="#c9a227" stroke-width="2.2"/>
        <polygon points="122,98 178,98 164,78 136,78" fill="#31597a"/>
        <polygon points="122,98 178,98 164,78 136,78" fill="none" stroke="#c9a227" stroke-width="2"/>
        <circle cx="150" cy="70" r="4.5" fill="#ffd94d"/>
        <circle cx="98" cy="174" r="4.6" fill="#e23c2e"/><circle cx="202" cy="174" r="4.6" fill="#e23c2e"/>
        <circle cx="98" cy="174" r="8.5" fill="#ff7a4d" opacity=".28"/><circle cx="202" cy="174" r="8.5" fill="#ff7a4d" opacity=".28"/>
        <rect y="225" width="300" height="75" fill="url(#jgRiv)"/>
        <polygon points="118,232 182,232 172,262 128,262" fill="#7e2a1e" opacity=".16"/>
        <rect x="112" y="240" width="76" height="3.4" rx="1.7" fill="#ffca7a" opacity=".5"/>
        <rect x="126" y="254" width="48" height="3" rx="1.5" fill="#ffca7a" opacity=".38"/>
        <rect x="104" y="270" width="92" height="3" rx="1.5" fill="#8fc6e8" opacity=".3"/>
        <rect x="30" y="246" width="40" height="2.6" rx="1.3" fill="#8fc6e8" opacity=".28"/>
        <rect x="228" y="258" width="46" height="2.6" rx="1.3" fill="#8fc6e8" opacity=".25"/>
        <rect y="292" width="300" height="8" fill="#0a1826"/>
      </svg>`;
    }
    function openPuzzle(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(!Array.isArray(prog.puz) || prog.puz.length !== 9){
        const p = [0,1,2,3,4,5,6,7,8];
        for(let k = 0; k < 16; k++){
          const a = Math.floor(Math.random() * 9); let b = Math.floor(Math.random() * 9);
          if(a === b) b = (b + 1) % 9;
          const t = p[a]; p[a] = p[b]; p[b] = t;
        }
        if(p.every((v,i)=> v === i)){ const t = p[0]; p[0] = p[1]; p[1] = t; }
        prog.puz = p;
      }
      const art = jiangeSVG();
      wrap.innerHTML = `
        <div class="puz-wrap" id="puzWrap">
          <div class="puz-ghost">${art}</div>
          <div class="puz-grid" id="puzGrid">${prog.puz.map((piece,pos)=>`
            <div class="puz-tile" data-pos="${pos}" role="button" aria-label="拼图块 ${pos+1}"><div class="puz-in">${art}</div></div>`).join("")}
          </div>
          <div class="puz-ref">${art}</div>
        </div>
        <div class="sig-hint" id="puzHint">点一块图选中它，再点另一块交换</div>
        <div class="sig-progress" id="puzProg"></div>`;
      const wrapEl = $("#puzWrap"), hint = $("#puzHint"), progEl = $("#puzProg");
      const tiles = [...wrap.querySelectorAll(".puz-tile")];
      let sel = -1, doneT = null;
      function paint(){
        tiles.forEach((tile, pos)=>{
          const piece = prog.puz[pos];
          const inner = tile.firstElementChild;
          inner.style.transform = `translate(${-(piece % 3) * 33.3333}%, ${-Math.floor(piece / 3) * 33.3333}%)`;
          tile.classList.toggle("sel", pos === sel);
        });
        const ok = prog.puz.reduce((n, v, i)=> n + (v === i ? 1 : 0), 0);
        progEl.textContent = `已归位 ${ok} / 9 块`;
        return ok;
      }
      paint();
      if(prog.puz.every((v,i)=> v === i)){
        wrapEl.classList.add("solved");
        hint.innerHTML = "<b>江阁夜景拼好啦！</b>";
        doneT = setTimeout(()=> sigComplete(), 600);
      }
      tiles.forEach(tile=>{
        tile.addEventListener("click", ()=>{
          if(wrapEl.classList.contains("solved")) return;
          const pos = +tile.dataset.pos;
          if(sel < 0){ sel = pos; paint(); return; }
          if(sel === pos){ sel = -1; paint(); return; }
          const t = prog.puz[sel]; prog.puz[sel] = prog.puz[pos]; prog.puz[pos] = t;
          sel = -1;
          const ok = paint();
          if(ok === 9){
            wrapEl.classList.add("solved");
            hint.innerHTML = "<b>江阁夜景拼好啦！</b>临江的灯，照亮了整幅画。";
            doneT = setTimeout(()=> sigComplete(), 950);
          } else {
            hint.textContent = ok >= 6 ? "很接近啦，就差几块" : "点一块图选中它，再点另一块交换";
          }
        });
      });
      sigCtl = { stop(){ if(doneT) clearTimeout(doneT); } };
    }

    /* ---------- 天心阁 · 一笔画城墙（hitohude 规则：边不可重复、沿路回退撤销） ---------- */
    function openStroke(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(!Array.isArray(prog.strokePath)) prog.strokePath = [];
      // 8 个节点：城墙横排 + 两侧城楼 + 阁顶；环线 + 内三角弦线，
      // 每个节点都是偶数度 → 从任意点出发都存在一笔画完的走法，
      // 但中途走错顺序会把自己堵住，得想一步（参照 hitohude 的难度曲线）
      const NODES = [[50,252],[128,252],[206,252],[284,252],[348,192],[292,124],[200,58],[108,124]];
      const EDGES = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0],[1,4],[4,6],[6,1]];
      const edgeKey = (a,b)=> a < b ? a + "-" + b : b + "-" + a;
      const adj = {};
      EDGES.forEach((e,ei)=>{ (adj[e[0]] = adj[e[0]] || []).push([e[1], ei]); (adj[e[1]] = adj[e[1]] || []).push([e[0], ei]); });
      wrap.innerHTML = `
        <div class="sig-stage">
          <svg class="stroke-svg" viewBox="0 0 400 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs><linearGradient id="txSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141f38"/><stop offset="1" stop-color="#2c3a5e"/></linearGradient></defs>
            <rect width="400" height="310" fill="url(#txSky)"/>
            <circle cx="356" cy="36" r="15" fill="#f7e3ac" opacity=".9"/>
            <circle cx="30" cy="52" r="1.6" fill="#fff" opacity=".7"/><circle cx="96" cy="30" r="1.3" fill="#fff" opacity=".5"/>
            <circle cx="250" cy="24" r="1.4" fill="#fff" opacity=".6"/><circle cx="160" cy="66" r="1.2" fill="#fff" opacity=".45"/>
            <polygon points="168,66 232,66 216,44 184,44" fill="#3a2c1c"/>
            <polygon points="184,44 216,44 206,30 194,30" fill="#54401f"/>
            <rect x="8" y="252" width="384" height="46" fill="#232f47"/>
            ${[0,1,2,3,4,5,6,7,8,9].map(i=>`<rect x="${14 + i * 40}" y="238" width="20" height="14" fill="#232f47"/>`).join("")}
            <rect x="8" y="252" width="384" height="4" fill="#c9a227" opacity=".5"/>
            ${EDGES.map((e,ei)=>`<line class="stroke-edge" data-e="${ei}" x1="${NODES[e[0]][0]}" y1="${NODES[e[0]][1]}" x2="${NODES[e[1]][0]}" y2="${NODES[e[1]][1]}"/>`).join("")}
            ${NODES.map((n,i)=>`<circle class="stroke-node" data-n="${i}" cx="${n[0]}" cy="${n[1]}" r="12.5"/>`).join("")}
            ${NODES.map((n,i)=>`<circle class="stroke-hit" data-i="${i}" cx="${n[0]}" cy="${n[1]}" r="27"/>`).join("")}
          </svg>
        </div>
        <div class="sig-hint" id="stHint">点任意一个光点开始，逐个点相邻的光点连线</div>
        <div class="sig-btn-row">
          <button class="sig-ghost-btn" id="stUndo" type="button">撤销一步</button>
          <button class="sig-ghost-btn" id="stReset" type="button">重新开始</button>
        </div>
        <div class="sig-progress" id="stProg"></div>`;
      const hint = $("#stHint"), progEl = $("#stProg");
      const edgeEls = [...wrap.querySelectorAll(".stroke-edge")];
      const nodeEls = [...wrap.querySelectorAll(".stroke-node")];
      let doneT = null;
      function usedSet(){
        const s = new Set();
        const p = prog.strokePath;
        for(let i = 0; i + 1 < p.length; i++) s.add(edgeKey(p[i], p[i + 1]));
        return s;
      }
      function paint(){
        const used = usedSet();
        edgeEls.forEach((el, ei)=>{
          el.classList.toggle("used", used.has(edgeKey(EDGES[ei][0], EDGES[ei][1])));
        });
        const p = prog.strokePath, cur = p.length ? p[p.length - 1] : -1;
        nodeEls.forEach((el, i)=>{
          el.classList.toggle("cur", i === cur);
          el.classList.toggle("start", p.length > 1 && i === p[0]);
        });
        progEl.textContent = `已连 ${used.size} / ${EDGES.length} 段`;
        return used.size;
      }
      function tapNode(i){
        const p = prog.strokePath;
        if(!p.length){ p.push(i); hint.textContent = "出发！沿着虚线点下一个相邻的光点"; paint(); return; }
        const cur = p[p.length - 1];
        if(i === cur) return;
        if(p.length >= 2 && i === p[p.length - 2]){   // 沿原路点回上一个点 = 撤销上一段（hitohude 回退）
          p.pop(); hint.textContent = "退回了一步，换条路试试"; paint(); return;
        }
        const used = usedSet();
        const step = (adj[cur] || []).find(([to])=> to === i);
        if(step && !used.has(edgeKey(cur, i))){
          p.push(i);
          const n = paint();
          if(n >= EDGES.length){
            hint.innerHTML = "<b>一笔走完城墙啦！</b>天心阁的灯，沿着城墙全亮了。";
            doneT = setTimeout(()=> sigComplete(), 1000);
          } else {
            hint.textContent = "连上了，继续点相邻的光点";
          }
        } else {
          const el = nodeEls[i];
          el.classList.remove("shake"); void el.getBoundingClientRect(); el.classList.add("shake");
          hint.textContent = step ? "这一段已经走过啦，同一段不能走两次" : "要沿着虚线走哦：点和当前金点相连的光点";
        }
      }
      wrap.querySelectorAll(".stroke-hit").forEach(h=>{
        h.addEventListener("click", ()=> tapNode(+h.dataset.i));
        h.addEventListener("pointerover", e=>{ if(e.buttons & 1) tapNode(+h.dataset.i); });
      });
      $("#stUndo").addEventListener("click", ()=>{
        const p = prog.strokePath;
        if(!p.length) return;
        p.pop();
        if(!p.length) hint.textContent = "点任意一个光点开始，逐个点相邻的光点连线";
        else hint.textContent = "退回了一步";
        paint();
      });
      $("#stReset").addEventListener("click", ()=>{
        prog.strokePath = [];
        hint.textContent = "重新开始：点任意一个光点出发";
        paint();
      });
      if(paint() >= EDGES.length){
        hint.innerHTML = "<b>一笔走完城墙啦！</b>";
        doneT = setTimeout(()=> sigComplete(), 600);
      }
      sigCtl = { stop(){ if(doneT) clearTimeout(doneT); } };
    }

    /* ---------- 岳麓山 · 爱晚亭找不同：左右两幅，5 处不同 ---------- */
    function aiwanSVG(v){
      // v=0 原图 / v=1 不同版：月亮、右枫叶色、亭下灯笼、亭角金铃、石碑字
      const mapleR = v ? "#e8a13c" : "#d94f30";
      const moon = v
        ? `<circle cx="56" cy="43" r="17" fill="#f7e3ac"/><circle cx="66" cy="37" r="15" fill="#22355c"/>`
        : `<circle cx="56" cy="43" r="17" fill="#f7e3ac"/><circle cx="50" cy="37" r="4" fill="#e8cf8e" opacity=".7"/>`;
      const lantern = v ? "" : `<line x1="160" y1="118" x2="154" y2="128" stroke="#c9a227" stroke-width="2"/><ellipse cx="152" cy="141" rx="8" ry="10" fill="#e23c2e"/><rect x="147" y="129" width="10" height="3.4" fill="#c9a227"/><rect x="147" y="149" width="10" height="3.4" fill="#c9a227"/>`;
      const bell = v ? "" : `<circle cx="268" cy="117" r="5.5" fill="#e8b64c"/><circle cx="268" cy="124" r="2" fill="#b9821e"/><line x1="268" y1="106" x2="268" y2="112" stroke="#c9a227" stroke-width="2"/>`;
      const tabletText = v ? "爱晚" : "爱晚亭";
      return `<svg viewBox="0 0 400 310" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="awSky${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22355c"/><stop offset=".68" stop-color="#5d4460"/><stop offset="1" stop-color="#8a5a44"/></linearGradient></defs>
        <rect width="400" height="310" fill="url(#awSky${v})"/>
        ${moon}
        <circle cx="120" cy="30" r="1.5" fill="#fff" opacity=".6"/><circle cx="300" cy="52" r="1.4" fill="#fff" opacity=".5"/><circle cx="196" cy="20" r="1.3" fill="#fff" opacity=".55"/>
        <polygon points="0,196 70,150 140,188 226,142 310,184 400,152 400,310 0,310" fill="#1a2c44" opacity=".8"/>
        <rect y="238" width="400" height="72" fill="#2f5233"/>
        <polygon points="168,310 200,232 232,310" fill="#7a6a4f"/>
        <g>
          <rect x="66" y="168" width="7" height="66" fill="#4a3220"/>
          <circle cx="52" cy="140" r="21" fill="#c0452c"/><circle cx="86" cy="128" r="24" fill="#d94f30"/><circle cx="70" cy="162" r="19" fill="#b03a24"/>
        </g>
        <g>
          <rect x="330" y="160" width="7" height="72" fill="#4a3220"/>
          <circle cx="312" cy="128" r="21" fill="#c0452c"/><circle cx="320" cy="93" r="23" fill="${mapleR}"/><circle cx="352" cy="140" r="20" fill="#b03a24"/>
        </g>
        <rect x="138" y="216" width="124" height="10" fill="#6e5a44"/>
        <rect x="150" y="168" width="8" height="50" fill="#7e2a1e"/><rect x="196" y="168" width="8" height="50" fill="#7e2a1e"/><rect x="242" y="168" width="8" height="50" fill="#7e2a1e"/>
        <rect x="144" y="164" width="112" height="54" fill="#8a3324" opacity=".55"/>
        <polygon points="126,168 274,168 246,140 154,140" fill="#2e4a3a"/>
        <polygon points="126,168 274,168 246,140 154,140" fill="none" stroke="#c9a227" stroke-width="2.2"/>
        <rect x="166" y="114" width="68" height="28" fill="#8a3324"/>
        <polygon points="148,116 252,116 228,92 172,92" fill="#2e4a3a"/>
        <polygon points="148,116 252,116 228,92 172,92" fill="none" stroke="#c9a227" stroke-width="2"/>
        <circle cx="200" cy="86" r="4.2" fill="#ffd94d"/>
        ${lantern}
        ${bell}
        <g>
          <rect x="69" y="216" width="38" height="54" rx="5" fill="#8d97a3"/>
          <rect x="69" y="216" width="38" height="54" rx="5" fill="none" stroke="#6e7885" stroke-width="2.4"/>
          <text x="88" y="230" text-anchor="middle" font-size="13.5" font-weight="700" fill="#2c3644">${tabletText.split("").map((ch,i)=>`<tspan x="88" dy="${i ? 15 : 0}">${ch}</tspan>`).join("")}</text>
        </g>
        <ellipse cx="306" cy="252" rx="30" ry="11" fill="#24402a"/>
        <ellipse cx="102" cy="266" rx="36" ry="12" fill="#24402a"/>
        <circle cx="316" cy="238" r="4" fill="#e23c2e"/><circle cx="128" cy="252" r="4" fill="#e23c2e"/>
      </svg>`;
    }
    const SPOT_DIFFS = [
      { x:14, y:14, r:11, name:"月亮" },
      { x:80, y:30, r:12, name:"枫叶的颜色" },
      { x:38, y:45, r:10, name:"亭下的灯笼" },
      { x:67, y:39, r:9,  name:"亭角的金铃" },
      { x:22, y:78, r:11, name:"石碑上的字" }
    ];
    function openSpot(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(!Array.isArray(prog.spot)) prog.spot = [];
      wrap.innerHTML = `
        <div class="spot-wrap">
          <div class="spot-panel" data-p="0">${aiwanSVG(0)}</div>
          <div class="spot-panel" data-p="1">${aiwanSVG(1)}</div>
        </div>
        <div class="sig-hint" id="spHint">两幅画有 5 处不一样，点一点你找到的地方</div>
        <div class="sig-progress" id="spProg"></div>`;
      const hint = $("#spHint"), progEl = $("#spProg");
      const panels = [...wrap.querySelectorAll(".spot-panel")];
      let idleTimer = null, doneT = null;
      function addRing(panel, d, cls){
        const r = document.createElement("div");
        r.className = "spot-ring" + (cls ? " " + cls : "");
        r.style.left = d.x + "%"; r.style.top = d.y + "%";
        panel.appendChild(r);
        return r;
      }
      function refresh(){ progEl.textContent = `已找到 ${prog.spot.length} / 5 处`; }
      prog.spot.forEach(di => panels.forEach(p => addRing(p, SPOT_DIFFS[di], "")));
      refresh();
      function armIdleHint(){
        if(idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(()=>{
          const rest = SPOT_DIFFS.map((d,i)=>i).filter(i => !prog.spot.includes(i));
          if(!rest.length) return;
          const d = SPOT_DIFFS[rest[0]];
          const rings = panels.map(p => addRing(p, d, "hinting"));
          setTimeout(()=> rings.forEach(r => r.remove()), 2500);
        }, 25000);
      }
      if(prog.spot.length >= 5){
        hint.innerHTML = "<b>5 处不同全找到啦！</b>";
        doneT = setTimeout(()=> sigComplete(), 600);
      } else armIdleHint();
      panels.forEach(panel=>{
        panel.addEventListener("click", e=>{
          if(prog.spot.length >= 5) return;
          const rect = panel.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width * 100;
          const py = (e.clientY - rect.top) / rect.height * 100;
          const hit = SPOT_DIFFS.findIndex((d, di)=> !prog.spot.includes(di) && Math.hypot(px - d.x, py - d.y) <= d.r + 4);
          if(hit >= 0){
            prog.spot.push(hit);
            panels.forEach(p => addRing(p, SPOT_DIFFS[hit], ""));
            refresh();
            if(prog.spot.length >= 5){
              hint.innerHTML = "<b>5 处不同全找到啦！</b>爱晚亭的枫叶，红得刚刚好。";
              if(idleTimer) clearTimeout(idleTimer);
              doneT = setTimeout(()=> sigComplete(), 1000);
            } else {
              hint.innerHTML = `找到了：<b>${SPOT_DIFFS[hit].name}</b>不一样！还剩 ${5 - prog.spot.length} 处`;
              armIdleHint();
            }
          } else {
            panel.classList.remove("shake"); void panel.offsetWidth; panel.classList.add("shake");
            hint.textContent = "这里两幅图是一样的，再仔细看看";
          }
        });
      });
      sigCtl = { stop(){ if(idleTimer) clearTimeout(idleTimer); if(doneT) clearTimeout(doneT); } };
    }

    /* ---------- 梅溪湖 · 接住音符：滑动花瓣船，接满 15 个 ---------- */
    const CATCH_NOTE = `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="13" cy="30" rx="7" ry="5.2" fill="#ffd94d" transform="rotate(-18 13 30)"/><rect x="18.6" y="5" width="3.4" height="25" rx="1.6" fill="#ffd94d"/><path d="M18.6 5 C26 7 29.5 11.5 29 18 C26.5 12.5 22.5 10.5 18.6 9.8 Z" fill="#ff8ac2"/></svg>`;
    const CATCH_PETAL = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 C29.5 11.5 30.5 24 20 37 C9.5 24 10.5 11.5 20 3Z" fill="#ff9fb8"/><path d="M20 8 C20 16 20 26 20 33" stroke="#e86a8a" stroke-width="1.6" fill="none"/></svg>`;
    const CATCH_BOAT = `<svg viewBox="0 0 100 46" aria-hidden="true"><path d="M4 16 C18 40 82 40 96 16 C78 27 22 27 4 16Z" fill="#e86a8a"/><path d="M4 16 C22 27 78 27 96 16 C84 33 16 33 4 16Z" fill="#d95f7e" opacity=".65"/><ellipse cx="26" cy="13" rx="11" ry="6" fill="#ff9fb8"/><ellipse cx="50" cy="9" rx="12" ry="7" fill="#ffb3c6"/><ellipse cx="74" cy="13" rx="11" ry="6" fill="#ff9fb8"/><circle cx="50" cy="10" r="3" fill="#ffd94d"/></svg>`;
    function openCatch(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      if(prog.catchN == null) prog.catchN = 0;
      const TARGET = 15;
      wrap.innerHTML = `
        <div class="sig-stage catch-stage" id="ctStage">
          <div class="catch-water"></div>
          <div class="catch-basket" id="ctBasket">${CATCH_BOAT}</div>
        </div>
        <div class="sig-hint" id="ctHint">手指在舞台上左右滑动，接住音符和花瓣</div>
        <div class="sig-progress" id="ctProg"></div>`;
      const stage = $("#ctStage"), basket = $("#ctBasket"),
            hint = $("#ctHint"), progEl = $("#ctProg");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dead = false, raf = 0, last = performance.now(), doneT = null;
      let bx = 50, tx = 50, spawnAcc = 0, items = [];
      function refresh(){ progEl.textContent = `已接住 ${prog.catchN} / ${TARGET}`; }
      function paintBasket(){ basket.style.left = bx + "%"; }
      refresh(); paintBasket();
      function spawn(){
        const el = document.createElement("div");
        el.className = "catch-item";
        const note = Math.random() < .62;
        el.innerHTML = note ? CATCH_NOTE : CATCH_PETAL;
        const it = { el, x: 6 + Math.random() * 88, y: -8, vy: (23 + Math.random() * 9) * (reduced ? .8 : 1) };
        el.style.left = it.x + "%"; el.style.top = it.y + "%";
        stage.appendChild(el);
        items.push(it);
      }
      function frame(now){
        if(dead) return;
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        bx += (tx - bx) * Math.min(1, dt * 14);
        paintBasket();
        if(prog.catchN < TARGET){
          spawnAcc += dt;
          if(spawnAcc >= .62){ spawnAcc = 0; spawn(); }
        }
        for(let i = items.length - 1; i >= 0; i--){
          const it = items[i];
          it.y += it.vy * dt;
          if(it.y >= 80 && it.y <= 97 && Math.abs(it.x - bx) <= 11 && prog.catchN < TARGET){
            it.el.remove(); items.splice(i, 1);
            prog.catchN++;
            refresh();
            basket.classList.remove("bump"); void basket.offsetWidth; basket.classList.add("bump");
            if(prog.catchN >= TARGET){
              hint.innerHTML = "<b>接满 15 个啦！</b>梅溪湖的音乐喷泉，为你开场。";
              items.forEach(o => o.el.remove()); items = [];
              doneT = setTimeout(()=>{ if(!dead) sigComplete(); }, 1000);
            } else if(prog.catchN === TARGET - 5){
              hint.textContent = "就差 5 个啦，稳住";
            }
            continue;
          }
          if(it.y > 104){ it.el.remove(); items.splice(i, 1); continue; }
          it.el.style.top = it.y + "%";
        }
        raf = requestAnimationFrame(frame);
      }
      function moveTo(clientX){
        const r = stage.getBoundingClientRect();
        tx = Math.min(93, Math.max(7, (clientX - r.left) / r.width * 100));
      }
      stage.addEventListener("pointerdown", e=> moveTo(e.clientX));
      stage.addEventListener("pointermove", e=>{ if(e.buttons & 1 || e.pointerType === "touch") moveTo(e.clientX); });
      if(prog.catchN >= TARGET){
        hint.innerHTML = "<b>接满 15 个啦！</b>";
        doneT = setTimeout(()=>{ if(!dead) sigComplete(); }, 600);
      }
      raf = requestAnimationFrame(frame);
      sigCtl = { stop(){ dead = true; cancelAnimationFrame(raf); if(doneT) clearTimeout(doneT); } };
    }

    /* ---------- 湖南博物院 · 文物连连看：4×5，连线 ≤2 个拐弯 ---------- */
    const LINK_ART = [
      { n:"青铜鼎", s:`<path d="M13 13 h34 l-5 17 h-24 z" fill="#4f6b57"/><rect x="9" y="9" width="7" height="9" rx="3" fill="#4f6b57"/><rect x="44" y="9" width="7" height="9" rx="3" fill="#4f6b57"/><rect x="10" y="10" width="40" height="4.6" fill="#c9a227"/><rect x="19" y="32" width="5" height="9" fill="#4f6b57"/><rect x="36" y="32" width="5" height="9" fill="#4f6b57"/><circle cx="30" cy="21" r="4" fill="#c9a227" opacity=".8"/>` },
      { n:"帛画", s:`<rect x="17" y="4" width="26" height="38" rx="2" fill="#d9b878"/><rect x="17" y="4" width="26" height="38" rx="2" fill="none" stroke="#8a6a34" stroke-width="2"/><circle cx="30" cy="12" r="4" fill="#c22e20"/><polygon points="30,20 36,34 24,34" fill="#33506e"/><path d="M22 38 q8 -4 16 0" stroke="#7e2a1e" stroke-width="2.2" fill="none"/>` },
      { n:"漆耳杯", s:`<ellipse cx="30" cy="25" rx="19" ry="11" fill="#7e2013"/><ellipse cx="30" cy="23" rx="14" ry="7.5" fill="#a93226"/><path d="M11 22 q-7 -3 -5 -10 M49 22 q7 -3 5 -10" stroke="#c9a227" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="22" rx="8" ry="3.6" fill="#e8b64c" opacity=".75"/>` },
      { n:"瓷壶", s:`<circle cx="29" cy="29" r="12" fill="#7fa8c9"/><path d="M18 24 q-9 2 -7 10 l8 -2 z" fill="#7fa8c9"/><path d="M40 22 q9 4 5 13" stroke="#7fa8c9" stroke-width="4" fill="none"/><rect x="23" y="13" width="12" height="5" rx="2" fill="#5d84a9"/><circle cx="29" cy="11" r="3" fill="#c9a227"/><path d="M20 26 q9 5 18 0" stroke="#dbe9f5" stroke-width="2.4" fill="none"/>` },
      { n:"青铜爵", s:`<path d="M16 10 h26 l-3 16 h-17 z" fill="#5d7a52"/><path d="M16 10 l-6 -4 M16 10 h26 l7 -3" stroke="#5d7a52" stroke-width="3.4" stroke-linecap="round"/><rect x="14" y="8" width="30" height="4" fill="#c9a227"/><path d="M21 26 l-3 13 M29 26 v13 M37 26 l3 13" stroke="#5d7a52" stroke-width="3.6" stroke-linecap="round"/><path d="M42 14 q8 5 3 12" stroke="#5d7a52" stroke-width="3.2" fill="none"/>` },
      { n:"编钟", s:`<path d="M21 12 h18 l4 24 a3 3 0 0 1 -3 3 h-20 a3 3 0 0 1 -3 -3 z" fill="#c9a227"/><rect x="25" y="5" width="10" height="7" rx="3" fill="#a97c1e"/><circle cx="24" cy="20" r="1.9" fill="#8a6410"/><circle cx="30" cy="20" r="1.9" fill="#8a6410"/><circle cx="36" cy="20" r="1.9" fill="#8a6410"/><circle cx="24" cy="28" r="1.9" fill="#8a6410"/><circle cx="30" cy="28" r="1.9" fill="#8a6410"/><circle cx="36" cy="28" r="1.9" fill="#8a6410"/><path d="M19 36 h22" stroke="#8a6410" stroke-width="2.4"/>` },
      { n:"玉璧", s:`<circle cx="30" cy="23" r="16" fill="none" stroke="#7d9b76" stroke-width="9"/><circle cx="30" cy="23" r="16" fill="none" stroke="#a8bf9e" stroke-width="2" stroke-dasharray="3 4"/><circle cx="30" cy="23" r="4.5" fill="#c9a227"/>` },
      { n:"铜镜", s:`<circle cx="30" cy="23" r="16" fill="#b08d4f"/><circle cx="30" cy="23" r="12" fill="#d9c08a"/><circle cx="30" cy="23" r="4" fill="#8a6410"/><path d="M30 9 v-3 M30 40 v-3 M16 23 h-3 M44 23 h-3" stroke="#8a6410" stroke-width="2.4"/><circle cx="23" cy="18" r="1.7" fill="#8a6410"/><circle cx="37" cy="18" r="1.7" fill="#8a6410"/><circle cx="23" cy="28" r="1.7" fill="#8a6410"/><circle cx="37" cy="28" r="1.7" fill="#8a6410"/>` },
      { n:"陶罐", s:`<path d="M21 14 h18 c6 5 8 10 8 16 c0 8 -7 12 -17 12 s-17 -4 -17 -12 c0 -6 2 -11 8 -16z" fill="#a9622c"/><rect x="19" y="9" width="22" height="6" rx="2.6" fill="#8a4f20"/><path d="M15 27 q15 7 30 0" stroke="#7e3f16" stroke-width="2.6" fill="none"/><path d="M17 34 q13 6 26 0" stroke="#7e3f16" stroke-width="2.2" fill="none"/>` },
      { n:"竹简", s:`<rect x="13" y="6" width="7.5" height="34" rx="2" fill="#c9a86a"/><rect x="22" y="6" width="7.5" height="34" rx="2" fill="#bfa055"/><rect x="31" y="6" width="7.5" height="34" rx="2" fill="#c9a86a"/><rect x="40" y="6" width="7.5" height="34" rx="2" fill="#bfa055"/><path d="M10 15 h40 M10 31 h40" stroke="#7e2a1e" stroke-width="2.4"/><path d="M16.5 11 v22 M25.5 11 v22 M34.5 11 v22 M43.5 11 v22" stroke="#8a6a34" stroke-width="1.6"/>` }
    ];
    function openLink(lm){
      const wrap = $("#sigWrap");
      const prog = sigProg();
      const ROWS = 4, COLS = 5, N = ROWS * COLS;
      const rc = i => [Math.floor(i / COLS), i % COLS];
      function segClear(board, r1, c1, r2, c2){   // 含外圈（-1 / ROWS / COLS 为空环道）
        const blocked = (r, c)=> r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] !== -1;
        if(r1 === r2){
          const lo = Math.min(c1, c2), hi = Math.max(c1, c2);
          for(let c = lo + 1; c < hi; c++) if(blocked(r1, c)) return false;
          return true;
        }
        if(c1 === c2){
          const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
          for(let r = lo + 1; r < hi; r++) if(blocked(r, c1)) return false;
          return true;
        }
        return false;
      }
      function cellFree(board, r, c){ return r < 0 || c < 0 || r >= ROWS || c >= COLS || board[r][c] === -1; }
      function findPath(board, a, b){
        const [r1, c1] = rc(a), [r2, c2] = rc(b);
        const P = (r, c)=> [r, c];
        if((r1 === r2 || c1 === c2) && segClear(board, r1, c1, r2, c2)) return [P(r1, c1), P(r2, c2)];
        // 一个拐弯
        if(cellFree(board, r1, c2) && segClear(board, r1, c1, r1, c2) && segClear(board, r1, c2, r2, c2))
          return [P(r1, c1), P(r1, c2), P(r2, c2)];
        if(cellFree(board, r2, c1) && segClear(board, r1, c1, r2, c1) && segClear(board, r2, c1, r2, c2))
          return [P(r1, c1), P(r2, c1), P(r2, c2)];
        // 两个拐弯：沿 a 的整行 / 整列找中转点（可走到外圈环道）
        for(let c = -1; c <= COLS; c++){
          if(c === c1) continue;
          const isB1 = (r1 === r2 && c === c2);
          if(!isB1 && !cellFree(board, r1, c)) continue;
          if(!segClear(board, r1, c1, r1, c)) continue;
          if(isB1) return [P(r1, c1), P(r2, c2)];
          if(c === c2 && segClear(board, r1, c, r2, c2)) return [P(r1, c1), P(r1, c), P(r2, c2)];
          if(!cellFree(board, r2, c)) continue;
          if(segClear(board, r1, c, r2, c) && segClear(board, r2, c, r2, c2))
            return [P(r1, c1), P(r1, c), P(r2, c), P(r2, c2)];
        }
        for(let r = -1; r <= ROWS; r++){
          if(r === r1) continue;
          const isB1 = (r === r2 && c1 === c2);
          if(!isB1 && !cellFree(board, r, c1)) continue;
          if(!segClear(board, r1, c1, r, c1)) continue;
          if(isB1) return [P(r1, c1), P(r2, c2)];
          if(r === r2 && segClear(board, r, c1, r2, c2)) return [P(r1, c1), P(r, c1), P(r2, c2)];
          if(!cellFree(board, r, c2)) continue;
          if(segClear(board, r, c1, r, c2) && segClear(board, r, c2, r2, c2))
            return [P(r1, c1), P(r, c1), P(r, c2), P(r2, c2)];
        }
        return null;
      }
      function toGrid(board1d){
        const g = [];
        for(let r = 0; r < ROWS; r++){ g.push(board1d.slice(r * COLS, r * COLS + COLS)); }
        return g;
      }
      function anyMove(board1d){
        const g = toGrid(board1d);
        for(let i = 0; i < N; i++){
          if(board1d[i] < 0) continue;
          for(let j = i + 1; j < N; j++){
            if(board1d[j] === board1d[i] && findPath(g, i, j)) return [i, j];
          }
        }
        return null;
      }
      function shuffledPairs(){
        const arr = [];
        for(let t = 0; t < 10; t++){ arr.push(t, t); }
        for(let i = arr.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
        return arr;
      }
      if(!Array.isArray(prog.link) || prog.link.length !== N){
        let b = shuffledPairs(), tries = 0;
        while(!anyMove(b) && tries++ < 40) b = shuffledPairs();
        prog.link = b;
      }
      wrap.innerHTML = `
        <div class="link-wrap">
          <div class="link-board" style="position:relative">
            <div class="link-grid" id="lkGrid"></div>
            <svg class="link-line" id="lkLine" viewBox="0 0 700 600" preserveAspectRatio="none" aria-hidden="true"></svg>
          </div>
        </div>
        <div class="sig-hint" id="lkHint">点两张相同的文物牌消除它们</div>
        <button class="sig-big-btn" id="lkHintBtn" type="button">提 示 一 下</button>
        <div class="sig-progress" id="lkProg"></div>`;
      const grid = $("#lkGrid"), lineSvg = $("#lkLine"),
            hint = $("#lkHint"), progEl = $("#lkProg");
      let sel = -1, busy = false, timers = [];
      const later = (fn, ms)=>{ timers.push(setTimeout(fn, ms)); };
      function remainPairs(){ return prog.link.filter(v => v >= 0).length / 2; }
      function render(){
        grid.innerHTML = "";
        prog.link.forEach((t, i)=>{
          if(t < 0) return;
          const [r, c] = rc(i);
          const d = document.createElement("div");
          d.className = "link-tile" + (i === sel ? " sel" : "");
          d.dataset.i = i;
          d.style.gridRow = (r + 2) + "";
          d.style.gridColumn = (c + 2) + "";
          d.setAttribute("role", "button");
          d.setAttribute("aria-label", LINK_ART[t].n);
          d.innerHTML = `<svg viewBox="0 0 60 46" aria-hidden="true">${LINK_ART[t].s}</svg><span class="lk-name">${LINK_ART[t].n}</span>`;
          d.addEventListener("click", ()=> tapTile(i));
          grid.appendChild(d);
        });
        progEl.textContent = `已消除 ${10 - remainPairs()} / 10 对`;
      }
      function drawLine(path){
        const pts = path.map(([r, c])=> `${(c + 1.5) * 100},${(r + 1.5) * 100}`).join(" ");
        lineSvg.innerHTML = `<polyline points="${pts}" fill="none" stroke="#ffd94d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/>`;
      }
      function afterChange(){
        if(remainPairs() === 0){
          hint.innerHTML = "<b>文物全配对消除啦！</b>博物院的宝贝，都找到了伴。";
          later(()=> sigComplete(), 950);
          return;
        }
        if(!anyMove(prog.link)){
          const rest = prog.link.filter(v => v >= 0);
          const spots = prog.link.map((v, i)=> v >= 0 ? i : -1).filter(i => i >= 0);
          let tries = 0;
          do {
            for(let i = rest.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); const t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
            spots.forEach((pos, k)=>{ prog.link[pos] = rest[k]; });
          } while(!anyMove(prog.link) && ++tries < 60);
          toast("没有能连的牌啦，已经帮你重新洗牌");
          hint.textContent = "牌面重新洗好啦，继续配对";
          render();
        }
      }
      function tapTile(i){
        if(busy || prog.link[i] < 0) return;
        if(sel < 0){ sel = i; render(); return; }
        if(sel === i){ sel = -1; render(); return; }
        const a = sel;
        if(prog.link[a] !== prog.link[i]){ sel = i; hint.textContent = "这两张不一样，换一张试试"; render(); return; }
        const path = findPath(toGrid(prog.link), a, i);
        if(!path){
          sel = i;
          hint.textContent = "这两张连不过去哦——连线要不超过 2 个拐弯";
          render();
          const el = grid.querySelector(`.link-tile[data-i="${a}"]`);
          if(el){ el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
          return;
        }
        busy = true; sel = -1;
        drawLine(path);
        hint.innerHTML = `<b>${LINK_ART[prog.link[i]].n}</b>配对消除！`;
        later(()=>{
          prog.link[a] = -1; prog.link[i] = -1;
          lineSvg.innerHTML = "";
          busy = false;
          render();
          afterChange();
        }, 260);
      }
      $("#lkHintBtn").addEventListener("click", ()=>{
        if(busy) return;
        const mv = anyMove(prog.link);
        if(!mv){ hint.textContent = "暂时没有能连的牌"; return; }
        [mv[0], mv[1]].forEach(i=>{
          const el = grid.querySelector(`.link-tile[data-i="${i}"]`);
          if(el) el.classList.add("hinting");
        });
        hint.innerHTML = `试试这两张<b>${LINK_ART[prog.link[mv[0]]].n}</b>，它们能连上`;
        later(()=>{ grid.querySelectorAll(".hinting").forEach(el => el.classList.remove("hinting")); }, 1500);
      });
      render();
      if(remainPairs() === 0){
        hint.innerHTML = "<b>文物全配对消除啦！</b>";
        later(()=> sigComplete(), 600);
      }
      sigCtl = { stop(){ timers.forEach(clearTimeout); timers = []; } };
    }

    function showSuccess(){
      if(!currentLM || !gameState) return;
      const lm = currentLM, tree = TREES[lm.tree];
      $("#gameMain").style.display = "none";
      const panel = $("#successPanel");
      $("#successTitle").textContent = `解锁「${tree.name}」！`;
      $("#successDesc").textContent = `${lm.name} 的小游戏完成啦，这棵来自${lm.name}的圣诞树归你了。`;
      panel.classList.add("show");
      startTreeStage(lm.tree); // 3D 展台（失败自动回退 SVG 树图）
      burst(panel, 30);
    }

    $("#successBtn").addEventListener("click", ()=>{
      const lm = currentLM;
      const isNew = !done.has(lm.id);
      done.add(lm.id);
      refreshProgress();
      const mel = markerEls[lm.id];
      if(mel) mel.classList.add("done");
      closeGame();
      if(done.size === 10){
        setTimeout(grandFinale, 450);
      } else if(isNew){
        toast(`🎄 已集齐 ${done.size} / 10 棵圣诞树，继续点亮长沙吧！`);
      }
    });
    $("#gameClose").addEventListener("click", closeGame);
    $("#gameBack").addEventListener("click", closeGame);

    /* ---------- progress + collection ---------- */
    function refreshProgress(){
      updateLmSource();
      $("#progressNum").textContent = `${done.size} / 10`;
      $("#progressBar").style.width = (done.size*10)+"%";
      const slots = $("#treeSlots");
      slots.innerHTML = "";
      TREES.forEach((t,i)=>{
        const lm = LM.find(l=>l.tree===i);
        const d = document.createElement("div");
        d.className = "slot" + (done.has(lm.id) ? " got" : "");
        d.innerHTML = treeArtHTML(i, 26);
        slots.appendChild(d);
      });
      const cc = $("#collectionCnt");
      if(cc) cc.textContent = done.size;
      const grid = $("#treeGrid");
      grid.innerHTML = "";
      TREES.forEach((t,i)=>{
        const lm = LM.find(l=>l.tree===i);
        const got = done.has(lm.id);
        const card = document.createElement("div");
        card.className = "tree-card " + (got ? "got" : "locked");
        card.innerHTML = `<span class="locktag">${got ? "已解锁" : "未解锁"}</span>
          <div class="art">${treeArtHTML(i, 86)}</div>
          <div class="tname">${got ? t.name : "？？？"}</div>
          <div class="tfrom">来自 · ${lm.name}</div>`;
        if(!got) card.addEventListener("click", ()=>{ toggleCollection(false); flyToLM(lm); });
        grid.appendChild(card);
      });
    }

    /* ---------- confetti burst ---------- */
    function burst(anchor, n){
      const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : {left:innerWidth/2, top:innerHeight/2, width:0, height:0};
      const cx = r.left + r.width/2, cy = r.top + r.height/2;
      const cols = ["#d63c2f","#f2b544","#2e9e5b","#5dd6ff","#ff8ac2","#ffd94d"];
      for(let i=0;i<n;i++){
        const bit = document.createElement("div");
        bit.className = "burst-bit";
        const sz = 5+Math.random()*6;
        bit.style.cssText = `left:${cx}px; top:${cy}px; width:${sz}px; height:${sz*0.62}px; background:${cols[i%cols.length]};`;
        document.body.appendChild(bit);
        const ang = Math.random()*Math.PI*2, dist = 46+Math.random()*110;
        bit.animate([
          { transform:"translate(0,0) rotate(0deg)", opacity:1 },
          { transform:`translate(${Math.cos(ang)*dist}px, ${Math.sin(ang)*dist + 90}px) rotate(${Math.random()*420-210}deg)`, opacity:0 }
        ], { duration: 750+Math.random()*550, easing:"cubic-bezier(.15,.7,.3,1)" }).onfinish = ()=>bit.remove();
      }
    }

    let toastTimer = null;
    function toast(msg){
      const t = $("#toast");
      t.textContent = msg; t.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(()=>t.classList.remove("show"), 3200);
    }

    