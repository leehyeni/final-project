$(function () {
  /* ============================================================
     설정
     ============================================================ */
  const WINDOWS = [
    { x: 46.3, y: 49, w: 130, img: "./assets/doctor.png" },
    { x: 46.75, y: 55, w: 90, img: "./assets/skeleton.png" },
    { x: 46, y: 37, w: 110, img: "./assets/cat.png" },
    { x: 42, y: 52, w: 100, img: "./assets/arm.png" },
    { x: 42, y: 65, w: 250, img: "./assets/skirt.png" },
  ];

  const POOL =
    "가나다라마바사아자차카타파하정보생성환각학습추론질문답AIdatapromptmodelhallucinationthinkdata";

  const SIZE = 16; // 쌓인 글자 한 칸 크기(px)

  const rand = (a, b) => a + Math.random() * (b - a);

  // 글자 터짐 설정
  const SPLIT_JAMO = true; // true: "안" → ㅇ ㅏ ㄴ 으로 쪼개서 터뜨림
  const COPIES = 4; // 쪼개진 조각 하나당 몇 개씩 터뜨릴지

  // 한글 한 글자를 초성/중성/종성으로 분해
  const CHO = [
    "ㄱ",
    "ㄲ",
    "ㄴ",
    "ㄷ",
    "ㄸ",
    "ㄹ",
    "ㅁ",
    "ㅂ",
    "ㅃ",
    "ㅅ",
    "ㅆ",
    "ㅇ",
    "ㅈ",
    "ㅉ",
    "ㅊ",
    "ㅋ",
    "ㅌ",
    "ㅍ",
    "ㅎ",
  ];
  const JUNG = [
    "ㅏ",
    "ㅐ",
    "ㅑ",
    "ㅒ",
    "ㅓ",
    "ㅔ",
    "ㅕ",
    "ㅖ",
    "ㅗ",
    "ㅘ",
    "ㅙ",
    "ㅚ",
    "ㅛ",
    "ㅜ",
    "ㅝ",
    "ㅞ",
    "ㅟ",
    "ㅠ",
    "ㅡ",
    "ㅢ",
    "ㅣ",
  ];
  const JONG = [
    "",
    "ㄱ",
    "ㄲ",
    "ㄳ",
    "ㄴ",
    "ㄵ",
    "ㄶ",
    "ㄷ",
    "ㄹ",
    "ㄺ",
    "ㄻ",
    "ㄼ",
    "ㄽ",
    "ㄾ",
    "ㄿ",
    "ㅀ",
    "ㅁ",
    "ㅂ",
    "ㅄ",
    "ㅅ",
    "ㅆ",
    "ㅇ",
    "ㅈ",
    "ㅊ",
    "ㅋ",
    "ㅌ",
    "ㅍ",
    "ㅎ",
  ];

  function splitHangul(ch) {
    const c = ch.charCodeAt(0) - 0xac00;
    if (c < 0 || c > 11171) return [ch]; // 한글 완성형이 아니면 그대로
    return [
      CHO[Math.floor(c / 588)],
      JUNG[Math.floor((c % 588) / 28)],
      JONG[c % 28],
    ].filter(Boolean);
  }

  /* ============================================================
     2. 밑에 쌓인 글자 (heights 배열에 열별 높이를 기록)
     ============================================================ */
  const $pile = $("#pile");
  const cols = Math.ceil(innerWidth / SIZE);
  const heights = [];
  const maxH = Math.floor((innerHeight * 0.7) / SIZE); // 이 높이 넘으면 더 안 쌓음

  function addPileChar(col, row, ch) {
    $("<span></span>")
      .text(ch)
      .css({ left: col * SIZE + "px", bottom: row * SIZE + "px" })
      .appendTo($pile);
  }

  for (let c = 0; c < cols; c++) {
    const h = Math.floor(5 + 3 * Math.sin(c * 0.12) + Math.random() * 3);
    heights.push(h);
    for (let r = 0; r < h; r++) {
      addPileChar(c, r, POOL[Math.floor(Math.random() * POOL.length)]);
    }
  }

  /* ============================================================
     3. 글자 입력 + 블록 커서 (한글 지원)
     ============================================================ */
  const $ghost = $("#ghost");
  const $chars = $("#chars");
  const $typed = $("#typed");

  function render() {
    $chars.empty();
    [...$ghost.val()].forEach((ch) =>
      $("<span></span>").text(ch).appendTo($chars),
    );
    $("#prompt").toggleClass("has-text", $ghost.val().length > 0); // 글자가 있으면 안내 문구 숨김 + 엔터 안내 표시
  }

  $ghost.on("input", render);

  $ghost.on("keydown", function (e) {
    if (!promptReady) skipInfo(); // 타자기 도중 아무 키나 누르면 바로 완성
    if (e.key !== "Enter") return;
    if (e.originalEvent.isComposing) return; // 한글 조합 중 엔터는 무시

    // 지우기 전에 글자들의 위치를 먼저 전부 읽어 둠
    const items = [];
    $chars.children().each(function () {
      items.push({
        ch: this.textContent,
        r: this.getBoundingClientRect(),
        fs: getComputedStyle(this).fontSize,
      });
    });
    if (!items.length) return;

    $ghost.val("");
    render(); // 입력창 비우기
    $("#prompt").addClass("used"); // 테두리 깜빡임 멈춤
    flashGlitch(350); // ★ 글리치 영상 잠깐 재생

    // 글자 하나를 여러 조각으로 확장해서 터뜨림
    items.forEach((it, i) => {
      const pieces = SPLIT_JAMO ? splitHangul(it.ch) : [it.ch];
      pieces.forEach((piece) => {
        for (let k = 0; k < COPIES; k++) {
          // 글자 순서대로 30ms씩 + 조각마다 조금씩 어긋나게
          launch({ ch: piece, r: it.r, fs: it.fs }, i * 30 + rand(0, 160));
        }
      });
    });
  });

  /* ============================================================
     4. 글자 터짐: 포물선으로 날아가 쌓인 글자 위에 착지
     ============================================================ */
  function launch(it, delay) {
    const el = document.createElement("span");
    el.className = "fly";
    el.textContent = it.ch;
    el.style.fontSize = it.fs;
    el.style.left = "0";
    el.style.top = "0";
    document.body.appendChild(el);

    const w = el.offsetWidth,
      h = el.offsetHeight;

    // 글자 중심 좌표 기준으로 움직임
    let x = it.r.left + it.r.width / 2;
    let y = it.r.top + it.r.height / 2;
    let vx = rand(-260, 260); // 좌우 속도 (px/초)
    let vy = -rand(60, 240); // 위로 살짝만 튐
    let rot = 0;
    let vr = rand(-360, 360); // 회전 속도 (deg/초)
    const G = 1500; // 중력
    const target = SIZE / parseFloat(it.fs); // 착지 때의 크기 비율

    let age = 0,
      last = null;
    const t0 = performance.now();

    function draw(scale) {
      el.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) rotate(${rot}deg) scale(${scale})`;
    }
    draw(1);

    function frame(now) {
      if (last === null) last = now;
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;

      // 차례 올 때까지 제자리에서 대기
      if (now - t0 < delay) {
        requestAnimationFrame(frame);
        return;
      }

      age += dt;
      vy += G * dt;
      x += vx * dt;
      y += vy * dt;

      // 양옆 벽에 부딪히면 튕김
      if (x < 0) {
        x = 0;
        vx = Math.abs(vx) * 0.5;
      }
      if (x > innerWidth) {
        x = innerWidth;
        vx = -Math.abs(vx) * 0.5;
      }

      // 회전: 점점 느려지면서 똑바로 서는 쪽으로 보정
      rot += vr * dt;
      vr *= Math.pow(0.2, dt);
      const upright = Math.round(rot / 360) * 360;
      rot += (upright - rot) * Math.min(1, dt * 4);

      // 크기: 입력 글자 크기에서 쌓인 글자 크기로 서서히 작아짐
      const scale = Math.max(target, 1 - age * 1.2);

      // 착지 판정: 지금 x 위치에 쌓인 높이의 윗면에 닿았는가
      const col = Math.min(cols - 1, Math.max(0, Math.floor(x / SIZE)));
      const surface = innerHeight - heights[col] * SIZE;

      if (vy > 0 && y + SIZE / 2 >= surface) {
        if (heights[col] < maxH) {
          addPileChar(col, heights[col], it.ch); // 쌓인 글자 맨 위에 한 칸 추가
          heights[col]++;
        }
        el.remove();
        return;
      }

      draw(scale);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ============================================================
     5. 클릭하면 창 등장 (위치는 WINDOWS 배열 순서대로)
     ============================================================ */
  let count = 0;
  let z = 1;

  $("#stage").on("click", function (e) {
    $ghost.trigger("focus");
    if ($(e.target).closest(".win, #prompt").length) return; // 창/입력창을 눌렀을 땐 새 창 안 만듦

    const slot = count % WINDOWS.length;
    const cfg = WINDOWS[slot];
    count++;

    $('#windows .win[data-slot="' + slot + '"]').remove();

    const body = cfg.img
      ? `<img src="${cfg.img}" alt="">`
      : '<div class="ph"></div>';

    $(`
      <div class="win" data-slot="${slot}">
        <div class="win-bar">
          <span>My Agent</span>
          <span class="win-dash"></span>
          <span class="win-btn"></span>
          <span class="win-btn"></span>
          <span class="win-btn red"></span>
        </div>
        ${body}
      </div>
    `)
      .css({
        left: cfg.x + "%",
        top: cfg.y + "%",
        width: cfg.w + "px",
        zIndex: z++,
      })
      .appendTo("#windows");

    flashGlitch(250); // ★ 창이 뜰 때 글리치 영상 잠깐 재생
  });

  $(document).on("click", ".win-btn.red", function () {
    const $win = $(this).closest(".win");
    $win.addClass("closing").one("animationend", () => $win.remove());
  });

  /* ============================================================
     6. 글리치 영상 (필요할 때만 잠깐 보여주기)
     ============================================================ */
  const glitch = document.getElementById("noiseE");
  let glitchTimer = null;

  function flashGlitch(ms) {
    if (!glitch) return; // noiseE 영상이 없으면 아무것도 안 함

    // 영상의 아무 부분에서 시작 → 매번 다른 모양
    const max = Math.max(0, (glitch.duration || 5) - 1);
    glitch.currentTime = Math.random() * max;
    glitch.play().catch(() => {}); // 자동재생 차단 오류는 무시
    glitch.classList.add("on");

    clearTimeout(glitchTimer); // 연속으로 부르면 타이머를 새로 시작
    glitchTimer = setTimeout(() => {
      glitch.classList.remove("on");
      glitch.pause();
    }, ms);
  }

  // 가끔 저절로 지직
  setInterval(() => {
    if (Math.random() < 0.5) flashGlitch(200);
  }, 6000);

  /* ============================================================
     7. 안내 정보 타자기 → 다 써지면 프롬프트창으로 커서 이동
     ============================================================ */
  const START_DELAY = 1500; // 시작 전 대기(ms) - 타이틀 연출이 어느 정도 나온 뒤
  const TYPE_SPEED = 45; // 한 글자당 시간(ms)
  const ROW_PAUSE = 280; // 한 줄이 끝나고 쉬는 시간(ms)

  const $cursor = $("#cursor");
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let promptReady = false;
  let infoSkipped = false;

  // 각 줄을 글자 단위 <span>으로 쪼개 둠 (처음엔 안 보이지만 자리는 차지해서 줄바꿈이 안 흔들림)
  const $rows = $("#info .info-row");
  $rows.each(function () {
    const $r = $(this);
    const $val = $('<span class="val"></span>');
    [...String($r.data("text"))].forEach((ch) =>
      $('<span class="c"></span>').text(ch).appendTo($val),
    );
    $r.append($('<span class="lab"></span>').text($r.data("label")), $val);
  });

  // 프롬프트창 열기 + 커서 이동
  function openPrompt(delay) {
    if (promptReady) return;
    promptReady = true;
    $("#prompt").addClass("ready");
    const go = () => {
      $cursor.removeClass("typing").appendTo($typed); // ★ 커서가 프롬프트창으로 이동
      $ghost.trigger("focus");
    };
    delay ? setTimeout(go, delay) : go();
  }

  // 타자기 건너뛰기 (아무 키나 누르면 바로 완성)
  function skipInfo() {
    if (infoSkipped || promptReady) return;
    infoSkipped = true;
    $rows.addClass("show").find(".c").addClass("on");
    openPrompt(0);
  }

  async function typeInfo() {
    await wait(START_DELAY);
    $cursor.addClass("typing"); // 쓰는 동안은 깜빡이지 않고 고정
    for (const row of $rows.toArray()) {
      if (infoSkipped) return;
      const $row = $(row);
      const $c = $row.find(".c");
      $row.addClass("show");
      $cursor.insertBefore($c.first());
      for (let i = 0; i < $c.length; i++) {
        if (infoSkipped) return;
        $c.eq(i).addClass("on"); // 글자 하나 나타남
        $cursor.insertAfter($c.eq(i)); // 커서는 그 글자 뒤로
        await wait(TYPE_SPEED);
      }
      await wait(ROW_PAUSE);
    }
    if (infoSkipped) return;
    await wait(500);
    openPrompt(350); // 프롬프트창이 뜨고, 잠시 뒤 커서가 그쪽으로 점프
  }

  typeInfo();

  $ghost.trigger("focus");
});

/* ===== 타이틀: 글자를 세로 조각으로 잘라 위아래로 흔들기 ===== */
function initTitle() {
  const TEXT = "Hallucination";
  const cv = document.getElementById("titleCanvas");
  const ctx = cv.getContext("2d");
  const rand = (a, b) => a + Math.random() * (b - a);
  const dpr = window.devicePixelRatio || 1;

  // 글리치 색 선 (빨강, 노랑, 초록, 하늘, 보라, 분홍)
  const GLITCH_COLORS = [
    "#ff2d55",
    "#ffd60a",
    "#30ff5a",
    "#00d4ff",
    "#b04dff",
    "#ff3df2",
  ];
  const COLOR_RATE = 0.4; // 색 선 비율 (0.06 = 약 6%)

  const fs = Math.min(innerWidth * 0.09, 140); // 글자 크기
  const font = `700 ${fs}px Arial, "Helvetica Neue", sans-serif`;
  const padY = fs * 0.45; // 선이 삐져나올 위아래 여백

  const measure = document.createElement("canvas").getContext("2d");
  measure.font = font;
  const W = Math.ceil(measure.measureText(TEXT).width) + 4;
  const H = Math.ceil(fs * 0.85 + padY * 2);

  // 1) 글자를 보이지 않는 캔버스에 한 번만 그림
  const off = document.createElement("canvas");
  off.width = W * dpr;
  off.height = H * dpr;
  const octx = off.getContext("2d");
  octx.scale(dpr, dpr);
  octx.font = font;
  octx.fillStyle = "#fff";
  octx.textBaseline = "alphabetic";
  octx.fillText(TEXT, 2, padY + fs * 0.75);

  // 2) 화면에 보이는 캔버스 설정
  cv.width = W * dpr;
  cv.height = H * dpr;
  cv.style.width = W + "px";
  cv.style.height = H + "px";
  ctx.scale(dpr, dpr);

  // 3) 세로 조각들 (폭, 틈, 흔들림 속도가 제각각)
  const slices = [];
  for (let x = 0; x < W; ) {
    const w = Math.min(rand(3, 9), W - x);
    slices.push({
      x,
      w,
      gap: rand(1, 2.5), // 조각 사이 틈
      ph: rand(0, 6.28), // 흔들림 시작 위치
      sp: rand(0.6, 2.2), // 흔들림 속도
      a: rand(0.3, 1), // 흔들림 크기
    });
    x += w;
  }

  // 4) 뒤에 깔리는 가는 세로선
  const lines = [];
  for (let x = 0; x < W; x += 14) {
    lines.push({
      x: x + rand(-3, 3),
      y0: rand(0, H * 0.45),
      y1: rand(H * 0.55, H),
      delay: 1 + rand(0, 1.5), // 1초 뒤부터 하나씩 생김
      ph: rand(0, 6.28),
      sp: rand(0.5, 1.6),
      color:
        Math.random() < COLOR_RATE
          ? GLITCH_COLORS[Math.floor(Math.random() * GLITCH_COLORS.length)]
          : "#fff",
    });
  }

  const SHIFT = fs * 0.09; // 조각이 흔들리는 최대 폭
  const t0 = performance.now();

  function draw(now) {
    const t = (now - t0) / 1000;
    const ramp = Math.min(1, Math.max(0, (t - 1) / 2)); // 1초 뒤부터 2초에 걸쳐 0 → 1
    ctx.clearRect(0, 0, W, H);

    // 세로선 (글자보다 뒤)
    lines.forEach((l) => {
      const a = Math.min(1, Math.max(0, (t - l.delay) / 0.8));
      if (!a) return;
      const dy = Math.sin(t * l.sp + l.ph) * fs * 0.04;
      ctx.globalAlpha = a;
      ctx.fillStyle = l.color;
      ctx.fillRect(l.x, l.y0 + dy, 1, l.y1 - l.y0);
    });
    ctx.globalAlpha = 1;

    // 글자 조각
    slices.forEach((s) => {
      const dy = Math.sin(t * s.sp + s.ph) * SHIFT * s.a * ramp;
      const w = Math.max(0.5, s.w - s.gap * ramp);
      ctx.drawImage(off, s.x * dpr, 0, w * dpr, H * dpr, s.x, dy, w, H);
    });

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

document.fonts.ready.then(initTitle);
