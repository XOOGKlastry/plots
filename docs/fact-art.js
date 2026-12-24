/* Ilustracje ciekawostek bez zdjęcia: małe animowane scenki SVG (własne rysunki), dobierane z treści, potem z ikony.
   Kolor tła zależy od tytułu, więc dwie podobne ciekawostki obok siebie wyglądają inaczej.
   Ruch działa tylko na widocznych scenkach (klasa run z IntersectionObserver) i wyłącza go przełącznik „Animacje” (body.no-anim). */
(function (root) {
  "use strict";
  const g = (cls, body, style = "") => `<g class="${cls}"${style ? ` style="${style}"` : ""}>${body}</g>`;
  const r = (x, y, w, h, f, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${rx ? ` rx="${rx}"` : ""}/>`;
  const c = (x, y, q, f) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"/>`;
  const e = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
  const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
  const l = (d, s, w = 2.5) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hill = f => p("M0 60Q20 50 40 57T72 54V72H0Z", f);
  const cloud = (x, y, t = 0) => g("fa-drift", `<path d="M${x} ${y}a4 4 0 0 1 1-8 6 6 0 0 1 11-1 4.500 4.500 0 0 1 2 9z" fill="#fff" opacity=".9"/>`, `--t:${t}s`);
  const smoke = (x, y, f = "#fff") => [0, 1, 2].map(i => g("fa-rise", c(x, y, 3.2, f), `--t:${-i * 1.1}s`)).join("");
  const note = (x, y, f) => `${e(x, y, 3.8, 3, f)}${l(`M${x + 3} ${y - 1}V${y - 14}l6 3`, f, 2.2)}`;
  const man = (x, y, body, head = "#f2c6a0") => `${c(x, y, 5.2, head)}${p(`M${x - 8.5} ${y + 19}v-5a8.500 8.500 0 0 1 17 0v5z`, body)}`;
  const star = (x, y, s, f) => p(`M${x} ${y - s}l${s * .3} ${s * .7} ${s * .7} ${s * .3}-${s * .7} ${s * .3}-${s * .3} ${s * .7}-${s * .3}-${s * .7}-${s * .7}-${s * .3} ${s * .7}-${s * .3}z`, f);
  const water = (y, f) => g("fa-wave", p(`M-18 ${y}q4.500-4 9 0t9 0 9 0 9 0 9 0 9 0 9 0 9 0 9 0 9 0V90H-18z`, f));

  // nazwa: [odcienie tła (h, s, l), rysunek]
  const SCENE = {
    church: [[212, 262, 190], `${cloud(6, 22)}${hill("#7cb98b")}${r(28, 38, 28, 22, "#fff")}${p("M26 39l16-11 16 11z", "#c4553d")}${r(17, 28, 14, 32, "#f6efe2")}${p("M15 29l9-15 9 15z", "#a8432f")}${l("M24 14V6M21 9h6", "#e0a526", 2)}${r(20.5, 32, 7, 9, "#48566b", 3.5)}${g("fa-swing", p("M24 33c-2.500 0-2.500 4-3 5.500h6c-.500-1.500-.500-5.500-3-5.500z", "#f3bd3c"))}${r(21, 50, 6, 10, "#7b4a32", 3)}${r(36, 45, 4, 8, "#7fb2e5", 2)}${r(45, 45, 4, 8, "#7fb2e5", 2)}`],
    castle: [[268, 205, 30], `${cloud(44, 20, -2)}${hill("#8dbb75")}${r(14, 32, 13, 28, "#d8c7ae")}${r(45, 32, 13, 28, "#d8c7ae")}${r(25, 40, 22, 20, "#e8dac4")}${p("M14 32v-5h3v2h3.500v-2h3v2H27v3zM45 32v-5h3v2h3.500v-2h3v2H58v3zM25 40v-4h4v2h4v-2h6v2h4v-2h4v4z", "#c4b092")}${r(31, 47, 10, 13, "#6d4a36", 5)}${r(19, 38, 3, 6, "#5b6472", 1.5)}${r(50, 38, 3, 6, "#5b6472", 1.5)}${l("M20.500 27V13M51.500 27V13", "#6b7280", 1.6)}${g("fa-flag", p("M21 13h11l-3 3.500 3 3.500H21z", "#e03e3e"))}${g("fa-flag", p("M52 13h11l-3 3.500 3 3.500H52z", "#f1a51f"), "--t:-.6s")}`],
    factory: [[24, 200, 350], `${smoke(19, 18)}${smoke(33, 24)}${r(15, 22, 8, 38, "#b65a41")}${r(15, 26, 8, 3, "#f3e7dc")}${r(29, 28, 8, 32, "#c66b4f")}${r(29, 32, 8, 3, "#f3e7dc")}${p("M10 60V42l12-7v7l12-7v7l12-7v7l14-7v25z", "#5d6f86")}${[16, 28, 40, 51].map((x, i) => g("fa-blink", r(x, 48, 5, 6, "#ffd257", 1), `--t:${-i * .7}s`)).join("")}${r(0, 60, 72, 12, "#8e9aa9")}`],
    tree: [[128, 95, 170], `${hill("#6fae63")}${r(33, 40, 6, 22, "#7a5436", 2)}${g("fa-tilt", `${c(36, 27, 15, "#3f9150")}${c(25, 34, 10, "#4ea55f")}${c(47, 34, 10, "#368347")}${c(32, 22, 6, "#63b873")}`)}${g("fa-fall", p("M50 36q5-1 5 4-5 1-5-4z", "#f0a93a"))}${g("fa-fall", p("M18 34q5-1 5 4-5 1-5-4z", "#e88738"), "--t:-2.2s")}`],
    people: [[205, 330, 48], `${g("fa-hop", man(17, 32, "#3f8fd2"), "--t:-.4s")}${g("fa-hop", man(55, 32, "#e36b5b", "#d9a479"), "--t:-.9s")}${g("fa-hop", `${c(36, 26, 6.5, "#f2c6a0")}${p("M25 53v-8a11 11 0 0 1 22 0v8z", "#f0a92e")}${p("M29.500 25a6.500 6.500 0 0 1 13 0q-6-3-13 0z", "#6b4430")}`)}${e(36, 58, 27, 4, "#00000018")}`],
    fire: [[16, 350, 36], `${e(36, 60, 22, 4, "#00000022")}${l("M22 59l28-7M22 52l28 7", "#7a4b2f", 5)}${g("fa-flick", p("M36 12c3 10 15 16 13 29a13 13 0 0 1-26 0c0-7 5-9 6-16 3 2 4 5 4 8 3-5 5-12 3-21z", "#f2662b"))}${g("fa-flick", p("M36 30c2 5 8 8 7 15a7 7 0 0 1-14 0c0-5 5-8 7-15z", "#ffc83d"), "--t:-.4s")}${g("fa-rise", c(48, 24, 1.6, "#ff9a3d"))}${g("fa-rise", c(24, 28, 1.4, "#ffb340"), "--t:-1.5s")}`],
    train: [[198, 95, 40], `${smoke(19, 22)}${r(0, 59, 72, 13, "#a08a70")}${l("M0 59h72", "#5d6470", 2.5)}${g("fa-ride", `${r(12, 36, 34, 14, "#2e7d5b", 4)}${r(40, 26, 18, 24, "#266a4d", 2)}${r(44, 30, 10, 8, "#cfe9ff", 1.5)}${r(16, 26, 6, 11, "#33424f", 1)}${r(37, 24, 24, 4, "#b23b32", 2)}${p("M10 50l-5 6h8z", "#b23b32")}${c(13, 42, 2.2, "#ffd85a")}`)}${[20, 32, 50].map(x => `<g class="fa-spin" style="--s:2.4s">${c(x, 54, 5, "#b23b32")}${l(`M${x - 4} 54h8M${x} 50v8`, "#fff", 1.3)}</g>`).join("")}`],
    water: [[196, 210, 178], `${c(55, 17, 7, "#ffd45c")}${p("M0 40l18-15 14 13 12-9 28 16v10H0z", "#86b88a")}${water(44, "#5fb4e6")}${g("fa-bob", `${p("M24 44h24l-4 7H28z", "#b5523b")}${l("M36 44V26", "#6b4430", 2)}${p("M37.500 27l10 13h-10z", "#fff")}`)}${g("fa-back", water(52, "#3a94d0"))}`],
    fish: [[188, 205, 168], `${water(16, "#8fd0ef")}${g("fa-swim", `${p("M16 38q16-15 34 0-18 15-34 0z", "#f08a3c")}${p("M47 38l13-9v18z", "#e2702a")}${c(25, 36, 2, "#22303c")}${l("M32 32q3 6 0 12M38 32q3 6 0 12", "#c95b1d", 1.5)}`)}${g("fa-rise", c(14, 26, 2, "#fff"))}${g("fa-rise", c(20, 22, 1.5, "#fff"), "--t:-1.6s")}${l("M12 66q-3-7 1-13M60 66q4-7-1-12", "#4d9b68", 3)}`],
    clock: [[38, 20, 250], `${e(36, 63, 18, 3, "#0000001c")}${c(36, 36, 23, "#7a4e33")}${c(36, 36, 19, "#fffaf0")}${l("M36 20v4M36 48v4M20 36h4M48 36h4", "#a88a6c", 2.2)}<g class="fa-turn" style="--s:24s">${l("M36 36V27", "#3a3f4b", 3.4)}</g><g class="fa-turn" style="--s:4s">${l("M36 36V22", "#d9482f", 2.2)}</g>${c(36, 36, 2.6, "#3a3f4b")}`],
    scroll: [[42, 210, 18], `${g("fa-bob", `${r(18, 16, 34, 40, "#fbeecd", 2)}${r(14, 12, 42, 8, "#e7cf9a", 4)}${r(14, 52, 42, 8, "#e7cf9a", 4)}${l("M25 27h20M25 33h20M25 39h13", "#b4935a", 2)}`)}${g("fa-tilt", `${p("M46 46l-3 12 4-2 3 3 2-12z", "#a8281f")}${c(48, 45, 6, "#d0392d")}${star(48, 45, 3.6, "#ffd9a0")}`)}`],
    house: [[32, 150, 205], `${smoke(48, 18)}${hill("#86bd78")}${r(45, 20, 6, 13, "#a8553f")}${r(18, 36, 36, 24, "#fff3dc")}${p("M13 38l23-18 23 18z", "#bf4f39")}${r(32, 46, 8, 14, "#7d5138", 1)}${g("fa-blink", r(22, 42, 7, 7, "#ffd257", 1))}${g("fa-blink", r(43, 42, 7, 7, "#ffd257", 1), "--t:-1.6s")}`],
    mountain: [[208, 160, 270], `${g("fa-bob", c(54, 18, 7, "#ffce4f"))}${p("M-4 62l22-34 18 26z", "#8fa3bd")}${p("M16 62l26-44 30 44z", "#66809f")}${p("M42 18l-9 15 5-2 4 4 5-4 5 2z", "#fff")}${cloud(8, 26, -1)}${p("M0 60q18-7 36-2t36-2v16H0z", "#79b074")}`],
    bird: [[200, 48, 150], `${cloud(46, 20)}${g("fa-bob", `<g>${p("M18 40q10-14 24-8l12-6-5 11q-4 13-18 12-9-1-13-9z", "#fff")}${p("M18 40l-9 2 9 3z", "#ef6b3a")}${c(23, 38, 1.5, "#22303c")}</g>${g("fa-flap", p("M28 36Q38 10 54 14q-2 16-16 24z", "#39424e"))}`)}${l("M8 62q6-10 2-18M16 64q4-8 8-11", "#6ba564", 2.4)}`],
    horse: [[90, 35, 190], `${hill("#8cbf6c")}${g("fa-gallop", `${p("M14 34q8-7 24-4l8-12 3-5 2 5q8 2 10 9l-6 3-5-1-6 13-2 1H20q-6-3-6-9z", "#8f5a38")}${p("M46 18q-7 3-9 13l5-1q1-7 6-9z", "#4a2d1e")}${p("M15 33q-8 1-8 13 5-2 9-8z", "#4a2d1e")}${l("M21 42l-4 8 3 7M27 43l3 8-3 6M39 43l-3 7 4 7M43 42l6 6-1 8", "#7c4b2e", 4)}${c(54, 22, 1.2, "#1b1b1b")}`)}`],
    animal: [[30, 140, 205], `${hill("#8abf7a")}${g("fa-hop", `${p("M18 60q-3-18 12-22l-2-13 8 6 8-6-2 13q15 4 12 22z", "#d9803f")}${p("M29 46q7 8 14 0l-1 14H30z", "#fff0dc")}${c(32, 37, 1.7, "#22180f")}${c(41, 37, 1.7, "#22180f")}${p("M34.500 41h4l-2 2.500z", "#22180f")}`)}${g("fa-flag", p("M53 58q12-3 9-16-8 3-12 12z", "#c66e30"))}`],
    book: [[220, 28, 160], `${g("fa-bob", `${p("M8 24q14-6 28 2v32q-14-8-28-2z", "#fff")}${p("M64 24q-14-6-28 2v32q14-8 28-2z", "#f3efe6")}${l("M14 31q8-3 17 1M14 38q8-3 17 1M14 45q8-3 17 1M41 32q8-4 17-1M41 39q8-4 17-1", "#a9b4c2", 1.8)}${l("M36 26v32", "#c9bfae", 1.6)}`)}${g("fa-page", p("M36 26q12-9 24-3v32q-12-6-24 3z", "#fff8e8"))}${g("fa-blink", star(20, 13, 5, "#ffcb45"))}${g("fa-blink", star(52, 11, 4, "#ffcb45"), "--t:-1.2s")}`],
    school: [[45, 205, 130], `${g("fa-tilt", `${p("M36 14l28 12-28 12L8 26z", "#34435a")}${p("M20 33v12q16 10 32 0V33l-16 7z", "#43546e")}${g("fa-swing", `${l("M58 28v15", "#f0b429", 2)}${p("M55 42h6l1 9h-8z", "#f0b429")}`)}`)}${r(17, 55, 38, 6, "#d8503f", 2)}${r(21, 61, 34, 5, "#4b90cf", 2)}`],
    crown: [[46, 275, 345], `${g("fa-bob", `${p("M12 24l12 13 12-20 12 20 12-13-5 30H17z", "#f5b82e")}${r(17, 51, 38, 7, "#dd9a17", 2)}${c(12, 23, 3.4, "#e2473a")}${c(36, 16, 3.6, "#3d8bd9")}${c(60, 23, 3.4, "#e2473a")}${c(27, 54.5, 2, "#fff")}${c(36, 54.5, 2.2, "#e2473a")}${c(45, 54.5, 2, "#fff")}`)}${g("fa-blink", star(58, 40, 6, "#fff"))}${g("fa-blink", star(15, 12, 5, "#fff"), "--t:-1.3s")}`],
    sword: [[215, 355, 30], `${g("fa-clash", `${p("M16 12l5 0 28 34-4 4L16 18z", "#dfe5ec")}${l("M41 54l12-12", "#b9852f", 4)}${l("M50 50l7 8", "#6b4430", 5)}`)}${g("fa-clash2", `${p("M56 12l-5 0-28 34 4 4 29-32z", "#c9d1db")}${l("M31 54L19 42", "#b9852f", 4)}${l("M22 50l-7 8", "#6b4430", 5)}`)}${g("fa-blink", star(36, 33, 8, "#ffd23f"))}`],
    shield: [[222, 8, 160], `${g("fa-tilt", `${p("M36 10l22 6v18q0 18-22 28-22-10-22-28V16z", "#f4f6f9")}${p("M36 14l18 5v15q0 15-18 23z", "#d5402f")}${p("M36 14l-18 5v15q0 15 18 23z", "#2f72c4")}${star(36, 34, 13, "#ffd04a")}`)}${g("fa-sheen", p("M20 8h7L15 64H8z", "#ffffff66"))}`],
    mine: [[220, 25, 260], `${hill("#59616d")}${l("M22 60l11-38h6l11 38M27 44h18M30 33h12M27 44l15-11M45 44L30 33", "#3c4654", 3)}<g class="fa-spin" style="--s:3s">${c(36, 19, 9, "#c14434")}${c(36, 19, 6, "#f4ded1")}${l("M36 11v16M28 19h16M30.500 13.500l11 11M41.500 13.500l-11 11", "#c14434", 1.6)}</g>${c(36, 19, 2, "#3c4654")}${r(48, 47, 16, 13, "#a65540")}${g("fa-blink", r(53, 51, 5, 5, "#ffd257"))}${p("M4 61q5-9 10 0z", "#23282f")}${p("M11 61q4-6 8 0z", "#343b45")}`],
    hammer: [[20, 210, 40], `${p("M16 46h36q-2 7-12 8v5h7v5H23v-5h7v-5q-13-1-14-8z", "#4b5563")}${r(28, 41, 17, 5, "#ff8a3c", 1)}${g("fa-hit", `${l("M38 34l22-17", "#8a5a38", 4)}${p("M27 33l8-9 9 8-8 9z", "#8894a4")}`)}${g("fa-spark", `${star(24, 34, 4, "#ffd23f")}${star(48, 38, 3.5, "#ffd23f")}${star(34, 29, 3, "#ffe89a")}`)}`],
    music: [[290, 200, 340], `${g("fa-hop", note(17, 49, "#5b3fc4"))}${g("fa-hop", note(50, 45, "#e0517a"), "--t:-.7s")}${g("fa-hop", `${e(29, 36, 4, 3.2, "#1f8fd0")}${e(42, 33, 4, 3.2, "#1f8fd0")}${l("M32.500 35V17l13-3v18M32.500 22l13-3", "#1f8fd0", 2.6)}`, "--t:-1.2s")}${l("M6 60h60M6 65h60", "#ffffffb0", 1.6)}`],
    trophy: [[44, 140, 210], `${g("fa-bob", `${l("M20 18q-10 0-7 10 2 7 11 8M52 18q10 0 7 10-2 7-11 8", "#dd9a17", 3.4)}${p("M19 12h34q0 28-17 31-17-3-17-31z", "#f8bf34")}${p("M25 15h6q0 16 4 24-10-5-10-24z", "#ffe08a")}${r(33, 42, 6, 9, "#dd9a17")}${r(24, 51, 24, 8, "#6b4430", 2)}`)}${[[10, 12, "#e2473a", 0], [62, 14, "#3d8bd9", -.8], [14, 44, "#49a85c", -1.5], [60, 46, "#e2473a", -2.1]].map(([x, y, f, t]) => g("fa-fall", r(x, y, 4, 4, f, 1), `--t:${t}s`)).join("")}`],
    ball: [[130, 205, 55], `${r(0, 58, 72, 14, "#63ad5c")}${l("M10 58V24h42v34M10 34h42M10 44h42M20 24v34M31 24v34M42 24v34", "#ffffffc0", 1.4)}${g("fa-bounce", `${c(50, 49, 9, "#fff")}${p("M50 44l4.500 3.200-1.700 5.200h-5.600l-1.700-5.200z", "#2b3340")}${l("M50 44v-4M54.500 47.200l4-1M52.800 52.400l2 4M47.200 52.400l-2 4M45.500 47.200l-4-1", "#2b3340", 1.5)}`)}`],
    bike: [[160, 45, 205], `${hill("#85bf7c")}<g class="fa-spin" style="--s:2s">${`<circle cx="19" cy="47" r="10" fill="none" stroke="#2f3a47" stroke-width="2.800"/>`}${l("M19 38v18M10 47h18", "#8794a3", 1.2)}</g><g class="fa-spin" style="--s:2s">${`<circle cx="53" cy="47" r="10" fill="none" stroke="#2f3a47" stroke-width="2.800"/>`}${l("M53 38v18M44 47h18", "#8794a3", 1.2)}</g>${g("fa-ride", l("M19 47l9-18h18l-12 18zM34 47L26 26M46 29l7 18M22 26h8M45 23h7M46 29l-1-6", "#e2473a", 2.8))}`],
    film: [[355, 230, 265], `${r(13, 30, 46, 28, "#2f3946", 3)}${g("fa-clap", `${r(13, 20, 46, 9, "#2f3946", 2)}${p("M18 20h7l-5 9h-7zM32 20h7l-5 9h-7zM46 20h7l-5 9h-7z", "#fff")}`)}${p("M18 30h7l-4 6h-7zM32 30h7l-4 6h-7zM46 30h7l-4 6h-7z", "#fff")}${g("fa-pulse", p("M31 40l12 6.500-12 6.500z", "#ffcf45"))}`],
    coins: [[46, 150, 25], `${e(27, 59, 16, 4, "#0000001c")}${[52, 46, 40, 34].map((y, i) => `${e(27, y + 3, 13, 5, "#cf8f16")}${e(27, y, 13, 5, i % 2 ? "#ffd460" : "#f7bd35")}`).join("")}${g("fa-flip", `${c(50, 26, 11, "#f7bd35")}${c(50, 26, 8, "#ffd871")}${l("M50 21v10M47 24l3-3M47.500 31h5", "#b87a0e", 2)}`)}${g("fa-blink", star(60, 46, 5, "#fff"))}`],
    town: [[208, 35, 280], `${cloud(6, 18)}${r(10, 34, 52, 26, "#fbe9cc")}${p("M7 35l8-9h42l8 9z", "#b9503c")}${r(29, 16, 14, 44, "#f6dcb2")}${p("M27 17l9-11 9 11z", "#3f7f6d")}${c(36, 25, 5, "#fff")}<g class="fa-turn" style="--s:6s">${`<path d="M36 25v-4" stroke="#333" stroke-width="1.600" stroke-linecap="round"/>`}</g>${r(32, 48, 8, 12, "#7d5138", 4)}${[15, 22, 46, 53].map((x, i) => g("fa-blink", r(x, 41, 4, 7, "#7fb2e5", 1), `--t:${-i * .8}s`)).join("")}${r(0, 60, 72, 12, "#b9a88f")}`],
    heart: [[350, 25, 320], `${g("fa-pulse", p("M36 58C6 38 12 16 26 16q7 0 10 7 3-7 10-7c14 0 20 22-10 42z", "#e5484d"))}${g("fa-pulse", p("M22 24q5-5 9 0-7 1-8 9-4-4-1-9z", "#ff9c9f"))}${g("fa-rise", p("M58 28c-5-4-4-8-1.500-8q1.500 0 1.500 1.500Q58 20 59.500 20c2.500 0 3.500 4-1.500 8z", "#ff8f9a"))}`],
    plant: [[88, 140, 320], `${hill("#8a6242")}${g("fa-tilt", `${l("M36 60V30", "#3f9150", 3.2)}${p("M36 46q-16 0-18-13 16-1 18 13zM36 42q15-1 17-13-16-1-17 13z", "#55ad62")}${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="36" cy="14" rx="4.500" ry="7" fill="#f0649a" transform="rotate(${a} 36 22)"/>`).join("")}${c(36, 22, 4.5, "#ffd04a")}`)}`],
    cross: [[225, 260, 200], `${c(54, 17, 7, "#fff5cf")}${hill("#6f9a72")}${p("M30 60V34H20v-8h10V14h9v12h10v8H39v26z", "#a9aeb8")}${p("M39 14v12h10v8H39v26h-3V14z", "#8d939f")}${r(54, 52, 7, 9, "#d94a3a", 2)}${g("fa-flick", p("M57.500 42c3 4 3 9 0 10-3-1-3-6 0-10z", "#ffc43b"))}${r(11, 53, 6, 8, "#4b83c4", 2)}${g("fa-flick", p("M14 44c2.500 3 2.500 8 0 9-2.500-1-2.500-6 0-9z", "#ffc43b"), "--t:-.5s")}`],
    plane: [[204, 260, 35], `${cloud(4, 52)}${cloud(46, 62, -2)}${g("fa-fly", `${p("M8 36q20-7 44-7 10 0 12 5-3 6-13 6H16z", "#fff")}${p("M30 33l-10-17h7l17 16zM32 39L20 57h7l18-18z", "#3d86cf")}${p("M12 35L5 23h7l8 10z", "#e2473a")}${[40, 46, 52].map(x => c(x, 33.5, 1.3, "#4b5563")).join("")}`)}`],
    wind: [[198, 50, 120], `${cloud(5, 20)}${hill("#8dc07a")}${p("M28 60l4-30h9l4 30z", "#8d6444")}${p("M29 31l7-9 8 9z", "#5f3f2b")}<g class="fa-spin" style="--s:7s">${c(36, 30, 24, "transparent")}${[0, 90, 180, 270].map(a => `<g transform="rotate(${a} 36 30)">${l("M36 30V9", "#5f3f2b", 2)}${r(37, 9, 6, 15, "#fff6e3")}${l("M37 14h6M37 19h6", "#b89b78", 1)}</g>`).join("")}</g>${c(36, 30, 2.8, "#3d2a1d")}`],
    bridge: [[206, 25, 165], `${c(56, 18, 6.5, "#ffcf56")}${water(52, "#4fa5dc")}${p("M0 36h72v7h-4v14h-6q0-11-9-11t-9 11h-6q0-11-9-11t-9 11h-6q0-11-9-11-1 0-5 1z", "#b9795a")}${r(0, 33, 72, 4, "#94583e")}${g("fa-cross", `${r(26, 24, 18, 8, "#d8483c", 3)}${r(29, 26, 5, 3, "#d6ecff")}${r(36, 26, 5, 3, "#d6ecff")}${c(30, 32, 2, "#333")}${c(40, 32, 2, "#333")}`)}`],
    bolt: [[235, 48, 275], `${g("fa-flash", p("M42 6L18 40h15l-6 26 27-36H39z", "#ffc62e"))}${g("fa-blink", l("M10 22l5 3M9 48h6M62 18l-5 3M63 50h-6", "#fff", 2.6))}`],
    beer: [[36, 200, 20], `${r(18, 24, 28, 36, "#f2a92d", 4)}${l("M47 31h6q5 0 5 5v8q0 5-5 5h-6", "#d9ba82", 4)}${l("M25 33v20M32 33v20M39 33v20", "#ffd27a", 2.4)}${g("fa-rise", c(29, 50, 1.7, "#fff"))}${g("fa-rise", c(37, 52, 1.4, "#fff"), "--t:-1.4s")}${g("fa-pulse", `${c(21, 23, 6, "#fff")}${c(30, 20, 7.5, "#fff")}${c(40, 22, 6.5, "#fff")}`)}`],
    food: [[28, 12, 95], `${[26, 36, 46].map((x, i) => g("fa-rise", l(`M${x} 26q-4-4 0-8t0-8`, "#ffffffd0", 2.4), `--t:${-i * .9}s`)).join("")}${p("M12 34h48q0 24-18 25H30Q12 58 12 34z", "#d8593f")}${r(9, 31, 54, 5, "#b8442f", 2.5)}${p("M18 40h36v4H18z", "#ffffff55")}${r(22, 59, 28, 4, "#8a5a38", 2)}`],
    bread: [[40, 25, 85], `${g("fa-tilt", `${p("M10 46q-2-20 26-21t26 21q0 9-8 9H18q-8 0-8-9z", "#d9964c")}${l("M22 32l5 12M33 29l5 13M45 30l5 13", "#fbe1b4", 3.4)}`)}${g("fa-tilt", `${l("M58 62V36", "#c08a2a", 2)}${[38, 43, 48, 53].map(y => `${e(55, y, 2.2, 3.4, "#f0bd48")}${e(61, y, 2.2, 3.4, "#f0bd48")}`).join("")}`, "--t:-1s")}${[0, 1].map(i => g("fa-rise", l(`M${28 + i * 14} 22q-3-3 0-6t0-6`, "#ffffffd0", 2.2), `--t:${-i * 1.3}s`)).join("")}`],
    spark: [[265, 330, 225], `<g class="fa-spin" style="--s:16s">${c(36, 36, 28, "transparent")}${[0, 45, 90, 135].map(a => `<path d="M36 8v56" stroke="#ffffff70" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 36 36)"/>`).join("")}</g>${g("fa-pulse", star(36, 36, 21, "#ffc93c"))}${g("fa-blink", star(57, 17, 7, "#fff"))}${g("fa-blink", star(15, 54, 6, "#fff"), "--t:-1.1s")}`],
    car: [[205, 140, 28], `${hill("#8abf7a")}${r(0, 56, 72, 16, "#6b7482")}<g class="fa-road">${l("M-16 64h10M4 64h10M24 64h10M44 64h10M64 64h10", "#fff", 2)}</g>${g("fa-ride", `${p("M10 50v-8l8-3 7-10h20l9 10 8 3v8z", "#e2513f")}${p("M27 31h8v8H21zM38 31h6l7 8H38z", "#d3ebff")}`)}${[22, 50].map(x => `<g class="fa-spin" style="--s:1.600s">${c(x, 51, 5.4, "#28303b")}${l(`M${x - 3} 51h6`, "#aab4c0", 1.6)}</g>`).join("")}`],
    fireman: [[206, 8, 48], `${r(0, 56, 72, 16, "#78818e")}${g("fa-ride", `${r(6, 34, 38, 16, "#d8352c", 2)}${p("M44 26h12l8 12v12H44z", "#d8352c")}${p("M49 30h6l5 8H49z", "#d3ebff")}${r(6, 42, 58, 3, "#fff")}${l("M9 30L46 22M9 26l37-8M16 29v-5M25 27v-5M34 25v-5", "#8b95a3", 2)}${g("fa-blink", r(50, 21, 6, 5, "#3a8dff", 2))}`)}${[16, 33, 54].map(x => `<g class="fa-spin" style="--s:1.800s">${c(x, 51, 5.4, "#28303b")}${l(`M${x - 3} 51h6`, "#aab4c0", 1.6)}</g>`).join("")}`],
    synagogue: [[215, 262, 40], `${hill("#8fb48b")}${r(14, 32, 44, 28, "#f1dfbd")}${p("M11 33l25-15 25 15z", "#5a7a9c")}${r(22, 42, 6, 11, "#6d96bd", 3)}${r(44, 42, 6, 11, "#6d96bd", 3)}${r(32, 46, 8, 14, "#7d5138", 4)}${g("fa-pulse", `${p("M36 8l6 10H30zM36 22l-6-10h12z", "#e9ae2b")}`)}`],
    planet: [[245, 270, 222], `${g("fa-blink", c(14, 16, 1.6, "#fff"))}${g("fa-blink", c(58, 12, 1.8, "#fff"), "--t:-1s")}${g("fa-blink", c(60, 54, 1.5, "#fff"), "--t:-1.8s")}${g("fa-bob", `${c(36, 36, 16, "#f0a14a")}${p("M21 31q15 6 30 0M20 39q16 6 32 0", "#d98531")}<ellipse cx="36" cy="36" rx="27" ry="7" fill="none" stroke="#fbe0b0" stroke-width="3.200" transform="rotate(-18 36 36)"/>`)}`],
    flag: [[212, 18, 130], `${hill("#8abf7a")}${l("M20 64V10", "#6b7280", 3)}${c(20, 9, 3, "#e9ae2b")}${g("fa-flag", `${p("M21 13q10-5 18 0t18 0v12q-9 5-18 0t-18 0z", "#fff")}${p("M21 25q10-5 18 0t18 0v12q-9 5-18 0t-18 0z", "#dc3545")}`)}`],
    partner: [[160, 225, 38], `${g("fa-meetl", `${r(2, 30, 18, 14, "#3d86cf", 3)}${p("M18 31h13l9 7-6 6-5-3-3 4h-8z", "#f2c6a0")}`)}${g("fa-meetr", `${r(52, 30, 18, 14, "#e36b5b", 3)}${p("M54 31H41l-9 7 6 6 5-3 3 4h8z", "#d9a479")}`)}${g("fa-blink", `${l("M36 12v8M24 15l4 6M48 15l-4 6", "#f3b52c", 3)}`)}${l("M14 58h44", "#ffffff90", 3)}`],
    health: [[170, 205, 350], `${r(14, 26, 44, 34, "#fff", 2)}${r(24, 15, 24, 14, "#e8eef5", 2)}${g("fa-pulse", p("M33 17h6v4h4v5h-4v4h-6v-4h-4v-5h4z", "#e0433a"))}${[19, 28, 40, 49].map((x, i) => g("fa-blink", r(x, 35, 5, 6, "#8cc3ee", 1), `--t:${-i * .6}s`)).join("")}${r(31, 46, 10, 14, "#5f87ab", 1)}${r(0, 60, 72, 12, "#9fc79a")}`],
    map: [[150, 200, 45], `${p("M8 26l18-6 20 6 18-6v34l-18 6-20-6-18 6z", "#fff")}${p("M8 26l18-6v34l-18 6zM46 26l18-6v34l-18 6z", "#dcefe0")}${l("M14 46q10-10 18-4t20-9", "#5aa7d8", 2.6)}${g("fa-pin", `${p("M38 40c-11-14-9-25 0-25s11 11 0 25z", "#e2473a")}${c(38, 24, 3.8, "#fff")}`)}`],
    calendar: [[8, 205, 45], `${r(13, 16, 46, 44, "#fff", 5)}${p("M13 28v-7q0-5 5-5h36q5 0 5 5v7z", "#e2473a")}${l("M24 11v9M48 11v9", "#4b5563", 3)}${[[21, 34], [32, 34], [43, 34], [21, 45], [43, 45]].map(([x, y]) => r(x, y, 7, 7, "#e3e8ef", 1.5)).join("")}${g("fa-pulse", `${r(31, 44, 9, 9, "#ffbd3a", 2)}${star(35.5, 48.5, 3.6, "#fff")}`)}`],
    mask: [[285, 345, 40], `${g("fa-tilt", p("M8 18q14 5 27 0 2 27-13 33Q7 45 8 18z", "#fff"))}${g("fa-tilt", `${l("M14 28q3-3 6 0M24 28q3-3 6 0", "#39424e", 2.2)}${l("M15 37q7 8 13 0", "#d8483c", 2.6)}`)}${g("fa-tilt", `${p("M38 25q13 5 26 0 2 27-12 33-15-6-14-33z", "#4b3d86")}${l("M44 35q3 3 6 0M54 35q3 3 6 0", "#fff", 2.2)}${l("M45 49q7-7 13 0", "#ffd04a", 2.6)}`, "--t:-1.4s")}`],
    palette: [[44, 325, 190], `${p("M34 12c16 0 27 9 27 21 0 10-9 10-14 10-6 0-5 5-3 8 2 5-3 8-10 8C19 59 8 49 8 35s11-23 26-23z", "#e9cba0")}${[[22, 27, "#e2473a", 0], [34, 21, "#f5b82e", -.5], [47, 25, "#49a85c", -1], [19, 40, "#3d86cf", -1.5]].map(([x, y, f, t]) => g("fa-pulse", c(x, y, 4.2, f), `--t:${t}s`)).join("")}${g("fa-tilt", `${l("M44 62L62 38", "#8a5a38", 3.6)}${p("M61 40l-3-3 7-9 2 1.500z", "#d8483c")}`)}`],
    statue: [[210, 30, 150], `${cloud(46, 18)}${hill("#8dbb75")}${r(22, 50, 28, 11, "#a7aeb9", 1)}${r(26, 43, 20, 8, "#bfc5ce", 1)}${c(36, 16, 5, "#7f8896")}${p("M28 43l2-18q6-5 12 0l2 18z", "#7f8896")}${l("M42 26l9-10", "#7f8896", 4)}${g("fa-blink", star(53, 13, 6, "#ffcf45"))}${g("fa-bob", p("M14 60q0-6 4-8 4 2 4 8z", "#d84a5f"))}`],
    fountain: [[195, 170, 215], `${[0, 1, 2].map(i => g("fa-jet", l("M36 34Q36 12 22 30M36 34Q36 12 50 30M36 34V15", "#fff", 2.4), `--t:${-i * .5}s`)).join("")}${p("M20 34h32q-2 8-12 9v7h-8v-7q-10-1-12-9z", "#a7b0bd")}${p("M8 52h56q-2 10-12 10H20Q10 62 8 52z", "#8a94a3")}${e(36, 52, 28, 4, "#69bde8")}`],
    bell: [[42, 265, 205], `${l("M16 12h40", "#7a4e33", 5)}${g("fa-swing", `${p("M36 14c-14 0-12 22-18 32h36c-6-10-4-32-18-32z", "#e9ae2b")}${r(15, 45, 42, 5, "#c98d17", 2.5)}${c(36, 54, 4.5, "#a8720f")}${l("M28 24q-2 7-4 15", "#ffe39a", 3)}`)}${l("M8 34q-4 6 0 12M64 34q4 6 0 12", "#ffffffc0", 2.4)}`],
    magic: [[268, 235, 320], `${g("fa-blink", `${star(16, 20, 7, "#ffd04a")}`)}${g("fa-blink", star(56, 16, 8, "#fff"), "--t:-.8s")}${g("fa-blink", star(58, 46, 6, "#ffd04a"), "--t:-1.6s")}${g("fa-bob", `${p("M16 58q-2-34 20-36 22 2 20 36-5-6-10 0-5-6-10 0-5-6-10 0-5-6-10 0z", "#fff")}${c(29, 38, 2.8, "#39424e")}${c(43, 38, 2.8, "#39424e")}${e(36, 46, 3, 4, "#39424e")}`)}`],
    mail: [[210, 45, 15], `${g("fa-bob", `${r(10, 22, 52, 34, "#fff", 4)}${p("M10 25l26 19 26-19v-1q0-2-3-2H13q-3 0-3 2z", "#f2d7a8")}${l("M11 54l17-15M61 54L44 39", "#d8c9b2", 2)}${g("fa-pulse", c(36, 43, 5.5, "#d23c30"))}`)}`],
    sun: [[200, 38, 25], `<g class="fa-spin" style="--s:18s">${c(36, 34, 26, "transparent")}${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M36 8v7" stroke="#ffb52e" stroke-width="4" stroke-linecap="round" transform="rotate(${a} 36 34)"/>`).join("")}</g>${c(36, 34, 13, "#ffcf45")}${cloud(44, 56)}`],
    tower: [[204, 38, 165], `${cloud(5, 22)}${hill("#85b873")}${l("M26 62l5-38M46 62l-5-38M28 50l17-10M44 50L29 38", "#8a5a38", 3)}${r(24, 17, 24, 9, "#b77a4e", 1)}${p("M22 18l14-10 14 10z", "#a4452f")}${g("fa-look", p("M48 21l18-6v13z", "#fff3b8aa"))}${c(40, 21, 2.6, "#39424e")}`],
    plan: [[205, 35, 265], `${g("fa-grow", r(12, 42, 10, 18, "#3d86cf", 1))}${g("fa-grow", r(26, 32, 10, 28, "#49a85c", 1), "--t:-.5s")}${g("fa-grow", r(40, 24, 10, 36, "#f0a92e", 1), "--t:-1s")}${g("fa-grow", r(54, 14, 10, 46, "#e2513f", 1), "--t:-1.5s")}${l("M6 61h62", "#4b5563", 2.4)}`],
    vest: [[28, 345, 48], `${g("fa-hop", `${c(24, 19, 6, "#f2c6a0")}${p("M17 18q7-12 14 0z", "#d8352c")}${p("M14 48V36q0-9 10-9t10 9v12z", "#fff")}${p("M17 30h5v18h-5zM26 30h5v18h-5z", "#2b3340")}${r(18, 48, 12, 13, "#31527a", 1)}`)}${g("fa-hop", `${c(48, 19, 6, "#f2c6a0")}${c(48, 15, 5, "#8a5a38")}${p("M39 45V35q0-8 9-8t9 8v10z", "#d8352c")}${p("M36 61l6-18h12l6 18z", "#49a85c")}${l("M39 55h18", "#ffd04a", 2.4)}`, "--t:-.7s")}`]
  };

  // Distinct editorial vignettes for topics which must not fall through to a misleading icon.
  const ink="#264457", cream="#f5eee1", red="#ab6045", blue="#86aebc", green="#618b78", gold="#c7a466";
  const line=(d,w=1.6,s=ink)=>l(d,s,w);
  const sceneBg = (h,body)=>[[h,h+3,h-3],body];
  Object.assign(SCENE,{
    floorball:sceneBg(168,`${r(5,15,62,47,"#dce4cd",8)}${line("M8 36h56M36 17v43",1.3,"#9db7a1")}${line("M13 10L45 50q4 5 10 2l6-3",5,ink)}${line("M14 10L31 31",2.4,gold)}${c(45,53,9,cream)}${[[-3,-4],[4,-3],[0,2],[-5,3],[5,4]].map(([x,y])=>c(45+x,53+y,1.3,ink)).join("")}`),
    hockey:sceneBg(199,`${e(36,61,28,5,"#adcbd2")}${r(5,13,62,47,"#edf7f7",9)}${line("M8 35h56",1.15,"#a8cbd3")}${line("M36 15v43",1.1,"#be7769")}${e(36,36,13,12,"none")}${line("M36 24a12 12 0 1 0 .01 0",1.2,"#b5ced3")}${line("M14 9L46 50q3 4 9 2l6-3",5,ink)}${line("M15 9L31 30",2.7,"#c18a61")}${e(46,57,9,3,"#1c3440")}${r(37,53,18,4,"#1c3440",1.8)}${e(46,53,9,3,"#455c67")}`),
    baseball:sceneBg(33,`${p("M6 57L36 24 66 57 36 68z","#b7cfad")}${p("M17 56L36 37 55 56 36 64z","#d8b27f")}${r(34,34,4,4,cream,1)}${c(19,23,11,cream)}${line("M13 14Q23 23 13 32M25 14Q15 23 25 32",1.2,red)}${line("M44 16L61 49",8,gold)}${line("M59 44l4 9",4,ink)}`),
    basketball:sceneBg(27,`${r(38,9,27,19,cream,2)}${line("M51 12v13H40",1.4)}${e(47,30,12,4,red)}${line("M36 31l5 13h12l5-13M40 33l12 10M54 33L42 43",1,blue)}${c(25,49,14,"#d69457")}${line("M11 49h28M25 35v28M13 40Q29 49 13 58M37 40Q21 49 37 58",1.4)}`),
    volleyball:sceneBg(44,`${line("M7 25h58M8 50h56M8 22v35M64 22v35",1.8)}${[14,22,30,38,46,54,62].map(x=>line(`M${x} 25v25`,.8,"#9faca8")).join("")}${line("M8 32h56M8 40h56",.8,"#9faca8")}${c(37,23,15,cream)}${p("M37 8q-8 9-5 17l-9 5q-5-13 9-21z",gold)}${p("M37 8q13 6 15 18l-14-2q3-8-1-16z",blue)}${line("M37 8q-8 9-5 17l-9 5M32 25l6-1 14 2M38 24q-1 11-7 14",1.2)}`),
    ski:sceneBg(205,`${p("M0 50L23 14 37 34 49 12 72 49V72H0z","#a4bcc4")}${p("M10 42L23 14 31 26 23 24 19 29zM39 32L49 12 59 30 49 24z",cream)}${p("M0 54Q40 43 72 56V72H0z","#eaf4f5")}${line("M16 59l33-35M25 65l33-35",3,red)}${line("M19 54l3 5M28 60l3 5",2,ink)}`),
    skate:sceneBg(205,`${e(36,61,27,4,"#b3cfd5")}${p("M21 13h22l3 20 13 9q6 6 2 11H15q-4 0-3-7l7-21z",cream)}${line("M21 13h22l3 20 13 9q6 6 2 11H15q-4 0-3-7l7-21z",1.5)}${line("M26 24h15M25 29h17M24 34h18M24 53v5M49 53v5M10 61h49q6 0 5-7",2)}`),
    tennis:sceneBg(155,`${e(33,28,18,22,cream)}${line("M33 8v40M23 10v35M43 10v35M17 18h32M14 28h38M18 38h30",.9,green)}${line("M33 48v15",5,ink)}${c(55,51,9,"#d6b960")}${line("M51 43q10 8 0 16",1.4,cream)}`),
    boxing:sceneBg(12,`${line("M27 8l7 17M47 8L39 26",2)}${p("M14 28q0-12 11-12 13 0 14 12 0 8-7 14L20 55H10V35q0-5 4-7z",red)}${p("M45 25q0-11 10-10 12 0 12 12v14l-8 16H45l-4-15q-6-12 4-17z","#c98a67")}${r(10,48,18,10,ink,2)}${r(44,49,17,10,ink,2)}`),
    swim:sceneBg(194,`${r(6,18,60,44,"#9ec2ce",8)}${line("M9 33Q17 28 25 33T41 33 57 33 67 33M9 48Q17 43 25 48T41 48 57 48 67 48",2,"#ecf6f7")}${c(47,30,6,gold)}${line("M43 39L31 35 23 25 14 27",5,ink)}${line("M32 39l-15 9",4,ink)}${line("M50 28h6",1.8,ink)}`),
    tram:sceneBg(195,`${line("M6 61h60M10 66h52",2,"#7e9197")}${r(13,25,46,33,red,5)}${r(17,30,16,14,cream,2)}${r(37,30,16,14,cream,2)}${r(19,48,10,3,gold,1)}${r(43,48,10,3,gold,1)}${line("M36 26l-9-11 9-8 8 8-8 11M5 8h62",1.5)}${c(23,60,4,ink)}${c(49,60,4,ink)}`),
    trolley:sceneBg(195,`${line("M7 63h58",2,"#8d9da2")}${r(8,29,55,26,red,5)}${r(12,33,12,11,cream,2)}${r(27,33,12,11,cream,2)}${r(42,33,16,11,cream,2)}${line("M24 29L44 9M36 29L57 9M4 9h64M4 14h64",1.5)}${c(20,56,4.5,ink)}${c(52,56,4.5,ink)}`),
    bus:sceneBg(37,`${r(8,27,57,29,gold,5)}${r(12,31,12,13,cream,2)}${r(27,31,13,13,cream,2)}${r(43,31,18,13,cream,2)}${line("M8 48h57",1.4)}${c(20,57,5,ink)}${c(53,57,5,ink)}${line("M5 64h63",1.5)}`),
    palace:sceneBg(34,`${e(36,62,31,4,"#c9bba3")}${r(7,29,58,30,cream,1)}${p("M5 31l31-17 31 17z",red)}${p("M20 31l16-12 16 12z",gold)}${r(29,38,14,21,"#a88a6e",1)}${[12,20,47,55].map(x=>r(x,35,5,8,blue,1)+r(x,48,5,7,blue,1)).join("")}${[25,46].map(x=>r(x,32,3,26,"#d8cbb6")).join("")}${line("M4 59h64",1.5)}`),
    grave:sceneBg(210,`${p("M0 55Q36 46 72 55V72H0z","#bdc9bf")}${r(23,25,26,32,"#b4bab5",4)}${p("M23 32v-7q13-19 26 0v7z","#d8ded8")}${line("M29 36h14M29 42h14M29 48h9",1.4,"#6e8586")}${r(19,56,34,6,"#819597",2)}${r(55,47,7,12,cream,2)}${p("M58 47q-5-4 0-10 5 7 0 10z",gold)}`),
    rock:sceneBg(42,`${p("M0 55Q25 47 72 55V72H0z","#b8c5a5")}${p("M12 52l5-22 13-13 24 3 12 26-10 10H15z","#b8b2a1")}${p("M17 30l13-13 24 3-11 17-17 3z","#d2cdbd")}${line("M26 40l17-3 13 19M43 37l11-17",1.2,"#899797")}`),
    windmill:sceneBg(70,`${p("M0 60Q36 53 72 60V72H0z","#b1c59c")}${r(28,27,16,33,cream,2)}${p("M23 29l13-11 13 11z",red)}${line("M36 31L15 10M36 31l21-21M36 31L15 52M36 31l21 21",2.3)}${p("M12 8l8 3 12 13-4 4zM60 8l-3 8-14 12-4-4zM12 54l3-8 14-12 4 4zM60 54l-8-3-12-13 4-4z","#c6ad79")}${c(36,31,3,ink)}`),
    mill:sceneBg(66,`${p("M0 56Q36 47 72 56V72H0z","#b6cba8")}${r(7,29,32,28,cream,2)}${p("M4 30l19-14 19 14z",red)}${r(16,39,9,18,gold,1)}${e(49,43,15,15,ink)}${e(49,43,11,11,"#c6ad79")}${line("M34 43h30M49 28v30M39 33l20 20M59 33L39 53",1.8)}${p("M0 60q9-4 18 0t18 0 18 0 18 0v12H0z",blue)}`),
    shield:sceneBg(34,`${p("M36 9l21 8v17q0 17-21 27-21-10-21-27V17z","#c2b59d")}${p("M36 13l17 7v14q0 15-17 23-17-8-17-23V20z",cream)}${line("M36 13l17 7v14q0 15-17 23-17-8-17-23V20z",1.5)}${line("M27 27h18M29 33h14M31 39h10",1.4,"#9ba7a7")}`),
    neutral:sceneBg(202,`${r(20,11,32,47,"#91a7ad",3)}${r(17,9,32,47,cream,3)}${line("M24 21h17M24 28h17M24 35h12M24 42h17",1.6,"#718d97")}${c(47,46,9,"#d8dfd8")}${line("M47 39a7 7 0 1 0 .01 0M52 52l9 9",2.0,green)}`)
  });

  const ICON = { church: "church", "castle-turret": "castle", factory: "factory", tree: "tree", park: "tree", leaf: "plant", plant: "plant", users: "people", "users-three": "people", student: "school", "graduation-cap": "school",
    flame: "fire", fire: "fire", "fire-truck": "fireman", train: "train", tram: "train", subway: "train", waves: "water", drop: "water", "swimming-pool": "water", fish: "fish", "clock-counter-clockwise": "clock", clock: "clock",
    stamp: "scroll", scroll: "scroll", "file-text": "scroll", house: "house", storefront: "house", mountains: "mountain", "paw-print": "animal", bird: "bird", horse: "horse", "book-open": "book", books: "book", feather: "book",
    crown: "crown", sword: "sword", shield: "shield", "shield-check": "shield", shovel: "mine", hammer: "hammer", crane: "hammer", "music-notes": "music", "speaker-high": "music", broadcast: "music", trophy: "trophy", target: "trophy",
    "soccer-ball": "ball", barbell: "trophy", bicycle: "bike", "film-strip": "film", "film-slate": "film", ticket: "film", image: "palette", palette: "palette", coins: "coins", money: "coins", package: "mail", buildings: "town", bank: "town",
    heart: "heart", cross: "cross", "airplane-tilt": "plane", "airplane-takeoff": "plane", wind: "wind", bridge: "bridge", lightning: "bolt", "beer-stein": "beer", wine: "beer", "fork-knife": "food", "cooking-pot": "food", bread: "bread", pitchfork: "bread",
    sparkle: "spark", star: "spark", "magic-wand": "magic", "mask-happy": "mask", car: "car", bus: "car", "road-horizon": "car", synagogue: "synagogue", planet: "planet", flag: "flag", "first-aid": "health", hospital: "health", stethoscope: "health",
    "map-pin": "map", "map-trifold": "map", poland: "flag", ruler: "map", "calendar-dots": "calendar", bell: "bell", sun: "sun", binoculars: "tower", "trend-up": "plan" };
  // Topic evidence: word starts prevent accidents such as Kwatera Koniewa -> horse,
  // Kapelan -> band, Świętego Ducha -> ghost or Skarpetkowo -> fish.
  const norm = s=>String(s||"").toLocaleLowerCase("pl-PL").normalize("NFD").replace(/\p{M}/gu,"").replace(/ł/g,"l");
  const TOPICS = [
    ["floorball",/\bunihokej|\bfloorball/], ["hockey",/\bhokej|\bkrazek hokej|\bkra[żz]k(?:iem|a|u) na lodzie/],
    ["baseball",/\bbaseball|\bpalant\b|\bsoftball/],
    ["basketball",/\bkoszykowk|\bkoszykar/], ["volleyball",/\bsiatkowk|\bsiatkar/],
    ["ski",/\bnarciar|\bskocz[nk]|\bstok narciarski|\bnarty\b/], ["skate",/\blyzw|\blodowisk|\barena lodowa/],
    ["tennis",/\btenis|\bkort tenis/], ["boxing",/\bboks|\bpiesciar/],
    ["swim",/\bplywak|\bplywac|\bbasen|\bplywaln|\baquapark/],
    ["ball",/\bpilk(?:a|i|e|ar|ars|arz) (?:nozn|kopan)|\bfutbol|\bpilkar/],
    ["trolley",/\btrolejbus/], ["tram",/\btramwaj/], ["bus",/\bautobus|\bautokar/],
    ["train",/\bkolej(?:ka|ki|owa|owy|owej|owych|a|e|\b)|\bpociag|\bparowoz|\blokomotyw|\btorowisk|\bdworzec kolej/],
    ["plane",/\blotnisk|\bsamolot|\blotnik|\bsmiglow|\bszybowc/], ["bike",/\brower|\bkolar/],
    ["bridge",/\bmost(?:u|y|em|\b)|\bwiadukt/], ["car",/\bsamochod|\bautostrad|\bmotoryzac/],
    ["grave",/\bcmentar|\bkirkut|\bnekropol|\bmogil|\bnagrob|\bgrob(?:owiec|ow|u|em|\b)/],
    ["synagogue",/\bsynagog/], ["church",/\bkosciol|\bkosciol|\bkaplic|\bklasztor|\bparafi|\bsanktuar|\bcerkiew|\bcerkwi/],
    ["bell",/\bdzwon/], ["palace",/\bpalac|\bdwor(?:ek|ku|u|ow|\b)|\brezydencj/],
    ["castle",/\bzamek|\bzamk(?:u|iem|ow)|\bwarown|\bgrodzisk|\bgrod\b|\bbaszt/],
    ["town",/\bratusz|\bkamienic|\brynek miejski/], ["house",/\bchat(?:a|y|e|\b)|\bdom(?:ek|y|u|\b)|\bwill(?:a|i|e)/],
    ["tree",/\bpomnik(?:ow|i|\b) przyrody|\bdrzew|\bdab\b|\bdeby|\bdeb(?:owy|ow)|\blipa|\blipy|\bpuszcz|\blas(?:y|ow|em|\b)|\bbuczyn/],
    ["rock",/\bglaz|\bskala|\bskaly|\bskalne|\bmaczuga|\bjaskini|\bgrota/],
    ["mountain",/\bgor(?:a|y|sk|ach)|\bszczyt|\bwzgorz|\bbeskid/], ["water",/\bjezior|\brzek(?:a|i|e|\b)|\bzalew|\bwodospad|\bstaw(?:y|u|ow|\b)|\bkanal wod/],
    ["fish",/\bryb(?:a|y|ak|actw|olow)|\bkarp(?:ia|ie|\b)|\bpstrag/], ["horse",/\bkon(?:ie|ia|ik|mi)?\b|\bstadnin|\bjezdziec|\bjezdziectw/],
    ["bird",/\bptak|\bbocian|\bzuraw|\borel|\borzel/], ["animal",/\bzwierzat|\bzwierzeta|\bzubr|\bniedzwiedz|\bhodowla zwierzat/],
    ["plant",/\bkwiat|\bstorczy|\broz(?:a|e)\b|\btorfowisk|\bcebula|\broslin/],
    ["statue",/\bpomnik(?:i|u|ow|\b)|\brzezb|\bpopiers|\blaweczk/],
    ["windmill",/\bwiatrak|\bmlyn wiatrow/], ["mill",/\bmlyn/], ["fountain",/\bfontann/],
    ["mine",/\bkopalni|\bsztolni|\bwydobyci|\bgornictw|\bwegiel|\bodkrywk/], ["factory",/\bfabryk|\bhut(?:a|y|e|\b)|\bcukrowni|\bcegielni|\btkalni|\bprzedzalni|\bzaklad przem/],
    ["hammer",/\bkuzni|\bkowal|\brzemiosl/], ["beer",/\bbrowar|\bpiw(?:o|a|em)/], ["food",/\bzupa|\bknedl|\bpotraw|\bkapust|\bser(?:y|ow|em|\b)/], ["bread",/\bchleb|\bobwarzan|\bpiekarn/],
    ["fireman",/\bstraz pozar|\bstrazak|\bosp\b/], ["fire",/\bpozar|\bsplon/],
    ["health",/\bszpital|\bchorob|\bzaraz|\bepidemi|\blecznic/],
    ["music",/\bmuzyk|\bkoncert|\borkiestr|\bkapela\b|\bzespol muzy|\bzespol rock|\bzespol dzem|\bkompozytor|\bch[oó]r|\bfortepian|\borgan(?:y|ow)\b|\bpiosenk/],
    ["film",/\bfilm|\bserial|\bkin(?:o|a|em)|\baktor/], ["palette",/\bmalar|\bpolichrom|\bmural|\bgaleri(?:a|i|e) sztuk|\bobrazy/],
    ["school",/\bszkol|\buniwersyt|\bakademi|\bucze[nń]/], ["book",/\bpisarz|\bpoet|\bksiazk|\bpowiesc|\bwiersz|\bbibliotek|\bgazet|\bkronik/],
    ["shield",/\bherb|\bgodlo|\bpieczec/], ["scroll",/\bprawa miejsk|\bloka(?:cj|cyjn)|\bwzmiank|\bprzywilej|\bdokument|\bakt erekcyj/],
    ["mail",/\bpoczt|\btelegraf/], ["bolt",/\belektrowni|\belektryfik|\bneon/],
    ["planet",/\bastronom|\bplanetarium|\bkosmonaut|\bmeteoryt/], ["magic",/\blegend|\bpodanie\b|\bupior|\bczarown/],
    ["crown",/\bkrol(?:owa|em|owie|\b)|\bcesarz/], ["people",/\burodzil|\burodzila|\bmieszkal|\bpochodzil/]
  ];
  function bestIn(str) {
    let best=null;
    for(const [s,re] of TOPICS) {
      const match=re.exec(str);
      if(match && (!best || match.index<best.i)) best={s,i:match.index};
    }
    return best?.s || null;
  }
  function scene(f, icon) {
    const title=norm(f?.t), body=norm(f?.o);
    // Sports and transport often use legacy soccer/train icons. Explicit discipline wins.
    const distinct = new Set(["floorball","hockey","baseball","basketball","volleyball","ski","skate","tennis","boxing","swim","ball","trolley","tram","bus","train","plane","bike","bridge","car"]);
    const titleTopic=bestIn(title), bodyTopic=bestIn(body);
    if(/^(?:zona|maz|ojciec|matka|syn|corka|brat|siostra)\b/.test(title)) return "neutral";
    if(/\bherb|\bgodlo|\bpieczec/.test(title)) return "shield";
    if(titleTopic && distinct.has(titleTopic)) return titleTopic;
    if((!titleTopic || ["people","scroll","crown"].includes(titleTopic)) && distinct.has(bodyTopic)) return bodyTopic;
    // A named discipline in body is safer than a generic sporting icon.
    if(["soccer-ball","trophy","barbell","sport"].includes(f?.ic) || f?.kat==="sport") {
      const found=TOPICS.find(([s,re])=>distinct.has(s)&&/^(floorball|hockey|baseball|basketball|volleyball|ski|skate|tennis|boxing|swim|ball|bike)$/.test(s)&&re.test(title+" "+body));
      return found ? found[0] : "neutral";
    }
    if(titleTopic) return titleTopic;
    if(bodyTopic) return bodyTopic;
    return "neutral";
  }

  const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  function html(f, icon, cls = "") {
    const s=scene(f,icon), [hues,body]=SCENE[s], h=hash(f?.t), hue=hues[0];
    const background=`hsl(${hue} 24% 91%)`, paper=`hsl(${hue} 30% 96%)`;
    const clsSafe=String(cls).replace(/[^a-zA-Z0-9_ -]/g,"");
    // Restrained print-style backdrop, consistent outer palette, no random bright gradients.
    const art=body.replace(/#[0-9a-f]{6}(?![0-9a-f])/gi,hex=>{
      if(["#ffffff","#fffaf0","#fff8e8"].includes(hex.toLowerCase())) return "#faf6ed";
      const rgb=hex.slice(1).match(/../g).map(v=>parseInt(v,16)), mean=rgb.reduce((a,b)=>a+b)/3;
      return "#"+rgb.map(v=>Math.round(v*.78+mean*.16+10).toString(16).padStart(2,"0")).join("");
    });
    return `<span class="fact-art ${clsSafe}" data-art="${s}" style="--ah:${hue};--ad:-${(h%40)/10}s;background:${background}" aria-hidden="true"><svg viewBox="0 0 72 72" focusable="false"><rect width="72" height="72" rx="8" fill="${paper}"/><path d="M5 5h62v62H5z" fill="none" stroke="#264457" stroke-opacity=".13" stroke-width=".6"/><g transform="translate(5 4) scale(.86)">${art}</g></svg></span>`;
  }
  let io = null;
  function watch(el) {
    const all = el.querySelectorAll(".fact-art");
    if (typeof IntersectionObserver === "undefined") { all.forEach(x => x.classList.add("run")); return; }
    io = io || new IntersectionObserver(es => es.forEach(x => { if (!x.target.isConnected) { io.unobserve(x.target); return; } x.target.classList.toggle("run", x.isIntersecting); }), { rootMargin: "40px" });
    all.forEach(x => io.observe(x));
  }
  const api = { html, scene, watch, scenes: Object.keys(SCENE), icons: ICON };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.FactArt = api;
})(globalThis);
