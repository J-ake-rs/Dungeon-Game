(() => {
  "use strict";

  const canvas = document.querySelector("#world");
  const ctx = canvas.getContext("2d");
  const mini = document.querySelector("#mini-map");
  const miniCtx = mini.getContext("2d");
  const realmMap = document.querySelector("#realm-map");
  const realmCtx = realmMap.getContext("2d");
  const $ = (selector) => document.querySelector(selector);
  const ui = {
    health: $("#health-fill"), mana: $("#mana-fill"),
    healthLabel: $("#health-label"), manaLabel: $("#mana-label"),
    level: $("#level"), location: $("#location-name"), objective: $("#objective"),
    toast: $("#toast"), prompt: $("#interact-prompt"),
    potionCount: $("#potion-count"), placeGrid: $("#place-grid"),
  };

  const places = [
    { id: "hearthhome", name: "Hearthhome", subtitle: "Your cottage · the journey begins", icon: "⌂", x: 38, y: 44, unlocked: true },
    { id: "crownvale", name: "Crownvale", subtitle: "Kingdom · Hearth Plaza & Royal Guard", icon: "♜", x: 37, y: 35, unlocked: true },
    { id: "guild", name: "Adventurers' Guild", subtitle: "Quests, rumors & a warm meal", icon: "⚑", x: 33, y: 33, unlocked: true },
    { id: "market", name: "Sunward Market", subtitle: "Blacksmith, apothecary & traders", icon: "⚒", x: 41, y: 36, unlocked: true },
    { id: "docks", name: "Mireborn Docks", subtitle: "Tidal village on the eastern bay", icon: "⌁", x: 58, y: 36, unlocked: true },
    { id: "whisperwood", name: "Whisperwood", subtitle: "Wildwood · old forest ruins", icon: "♧", x: 19, y: 23, unlocked: true },
    { id: "embercrypt", name: "Embercrypt", subtitle: "Dungeon · sealed catacombs", icon: "♢", x: 21, y: 51, dungeon: true, unlocked: true },
    { id: "flooded-grotto", name: "Flooded Grotto", subtitle: "Dungeon · beneath the Mire", icon: "≈", x: 57, y: 55, dungeon: true, unlocked: true },
    { id: "dreadfall", name: "Dreadfall Keep", subtitle: "Final dungeon · the dark tower", icon: "♛", x: 37, y: 8, dungeon: true, unlocked: false },
  ];

  const zoneData = {
    world: { name: "The Crownvale Reach", kind: "world", floor: "#667c52", stone: "#4b6145", accent: "#d0a956", objective: "Explore the vast realm. Open the atlas to set a waypoint.", enemies: [] },
    crownvale: { name: "Crownvale — Hearth Plaza", kind: "town", floor: "#857e70", stone: "#625e57", accent: "#d0a956", objective: "Find your way beyond the kingdom walls.", enemies: [] },
    guild: { name: "Crownvale — Adventurers' Guild", kind: "guild", floor: "#755d48", stone: "#51473e", accent: "#d7a85c", objective: "Speak with the guildmaster and take a quest.", enemies: [] },
    market: { name: "Crownvale — Sunward Market", kind: "market", floor: "#887963", stone: "#605647", accent: "#d8aa55", objective: "The blacksmith and apothecary can help.", enemies: [] },
    docks: { name: "Mireborn Docks", kind: "water", floor: "#476d70", stone: "#38585f", accent: "#75c0bb", objective: "Watch for Mire lurkers along the shoreline.", enemies: ["bogling", "bogling", "crab"] },
    whisperwood: { name: "Whisperwood", kind: "forest", floor: "#556b48", stone: "#3d523b", accent: "#b7ba61", objective: "Clear the prowlers from the old forest path.", enemies: ["wolf", "wolf", "thornling", "thornling"] },
    embercrypt: { name: "Embercrypt — Lower Hall", kind: "crypt", floor: "#5e5559", stone: "#403b45", accent: "#ef8550", objective: "Defeat the crypt's guardian to claim its relic.", enemies: ["skeleton", "skeleton", "wisp", "guardian"] },
    "flooded-grotto": { name: "Flooded Grotto", kind: "cave", floor: "#42656d", stone: "#344c56", accent: "#62d1cf", objective: "Find the grotto treasure and survive its depths.", enemies: ["bogling", "crab", "wisp", "bogling"] },
    dreadfall: { name: "Dreadfall Keep — Throne Chamber", kind: "keep", floor: "#4e4654", stone: "#302b3a", accent: "#c27bdb", objective: "Face the Dread Warden and end the long night.", enemies: ["skeleton", "wisp", "guardian", "dreadwarden"] },
  };

  const enemySpecs = {
    bogling: { name: "Bogling", hp: 34, speed: 1.1, damage: 8, color: "#739b53", size: 15, xp: 15, gold: 4 },
    crab: { name: "Reefclaw", hp: 42, speed: .85, damage: 10, color: "#d77b4d", size: 17, xp: 18, gold: 6 },
    wolf: { name: "Gloam Wolf", hp: 37, speed: 1.5, damage: 9, color: "#747c8a", size: 17, xp: 18, gold: 5 },
    thornling: { name: "Thornling", hp: 31, speed: 1.25, damage: 8, color: "#819b55", size: 14, xp: 16, gold: 5 },
    skeleton: { name: "Crypt Guard", hp: 48, speed: 1, damage: 12, color: "#d0c8ac", size: 16, xp: 24, gold: 8 },
    wisp: { name: "Lost Wisp", hp: 28, speed: 1.4, damage: 11, color: "#78d6df", size: 13, xp: 21, gold: 7 },
    guardian: { name: "Crypt Guardian", hp: 115, speed: .75, damage: 17, color: "#b88755", size: 23, xp: 80, gold: 28, boss: true },
    dreadwarden: { name: "Dread Warden", hp: 190, speed: 1.05, damage: 22, color: "#a65cbe", size: 27, xp: 180, gold: 75, boss: true },
  };

  const game = {
    width: 0, height: 0, dpr: 1, cellX: 0, cellY: 0, zone: "world", player: null, enemies: [],
    projectiles: [], particles: [], loot: [], props: [], keys: new Set(), joy: { x: 0, y: 0 },
    last: 0, toastTimer: 0, attackCooldown: 0, magicCooldown: 0, potionCooldown: 0,
    coins: 24, potions: 3, xp: 0, level: 1, kills: 0, chestOpen: false,
    intro: true, stopped: false, shopKeeper: null, target: null, worldReturn: { x: 38, y: 47 }, miniMapBase: null,
  };

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rand = (min, max) => min + Math.random() * (max - min);
  const renderScale = () => game.cellX / (960 / 28);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    game.dpr = Math.min(window.devicePixelRatio || 1, 2);
    game.width = rect.width;
    game.height = rect.height;
    game.cellX = clamp(Math.min(rect.width / 16, rect.height / 20), 14, 52);
    game.cellY = game.cellX * .52;
    canvas.width = Math.round(rect.width * game.dpr);
    canvas.height = Math.round(rect.height * game.dpr);
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function project(x, y, z = 0) {
    const cx = game.zone === "world" ? game.player?.x ?? 38 : 6.7;
    const cy = game.zone === "world" ? game.player?.y ?? 44 : 7;
    return {
      x: game.width / 2 + ((x - cx) - (y - cy)) * game.cellX,
      y: game.height / 2 + ((x - cx) + (y - cy)) * game.cellY - z,
    };
  }

  function setZone(id, welcome = true) {
    if (id === "world") {
      game.zone = "world";
      game.player.x = game.worldReturn.x;
      game.player.y = game.worldReturn.y;
      game.enemies = makeWorldEnemies();
      game.props = makeProps("world");
      game.target = null;
      game.projectiles = [];
      game.loot = [];
      updateHud();
      $("#atlas").classList.add("hidden");
      if (welcome) toast("Back on the open road.");
      return;
    }
    if (!zoneData[id]) return;
    if (game.zone === "world") game.worldReturn = { x: game.player.x, y: game.player.y };
    game.zone = id;
    const zone = zoneData[id];
    game.player.x = 6.7;
    game.player.y = 10.1;
    game.target = null;
    game.player.facing = { x: 0, y: -1 };
    game.enemies = zone.enemies.map((type, i) => ({
      ...enemySpecs[type], type, hpNow: enemySpecs[type].hp,
      x: 3.4 + (i % 3) * 3.2 + rand(-.45, .45),
      y: 3.2 + Math.floor(i / 3) * 2.4 + rand(-.35, .35),
      maxHp: enemySpecs[type].hp, attack: rand(.2, 1.2), hit: 0, flash: 0, phase: rand(0, 8),
    }));
    game.projectiles = [];
    game.loot = [];
    game.chestOpen = false;
    game.props = makeProps(zone.kind);
    game.props.push({ type: "portal", action: "exit", x: 1.4, y: 10.8 });
    updateHud();
    if (welcome) toast(`Entered ${places.find(p => p.id === id)?.name || "the dungeon"}`);
    $("#atlas").classList.add("hidden");
    renderAtlas();
  }

  function makeProps(kind) {
    if (kind === "world") {
      return [
        { type: "house", x: 38, y: 44, label: "HEARTHHOME" },
        { type: "npc", x: 36, y: 35, role: "town", label: "ROYAL GUARD" },
        { type: "npc", x: 33, y: 33, role: "guild", label: "GUILDMASTER" },
        { type: "npc", x: 41, y: 36, role: "market", label: "SUNWARD MERCHANT" },
        { type: "npc", x: 58, y: 36, role: "docks", label: "MIREBORN FISHER" },
        { type: "statue", x: 37, y: 38 },
        { type: "torch", x: 35, y: 45 }, { type: "torch", x: 41, y: 45 }, { type: "torch", x: 38, y: 41 },
        { type: "chest", x: 35, y: 47 }, { type: "barrel", x: 41, y: 47 },
        { type: "house", x: 34.5, y: 36.5 }, { type: "house", x: 39.5, y: 34.3 },
        { type: "house", x: 41, y: 39 }, { type: "house", x: 35, y: 39.5 },
        { type: "portal", action: "embercrypt", x: 21, y: 51, label: "EMBERCRYPT" },
        { type: "portal", action: "flooded-grotto", x: 57, y: 55, label: "FLOODED GROTTO" },
        { type: "portal", action: "dreadfall", x: 37, y: 8, label: "DREADFALL KEEP" },
        { type: "chest", x: 30, y: 41 }, { type: "chest", x: 49, y: 29 },
        ...Array.from({ length: 34 }, (_, i) => ({
          type: i % 4 === 0 ? "torch" : "tree",
          x: i % 4 === 0 ? 32 + (i % 3) * 4 : 4 + (i * 19 % 65),
          y: i % 4 === 0 ? 32 + Math.floor(i / 3) * 2 : 4 + (i * 31 % 65),
        })),
      ];
    }
    const common = [
      { type: "torch", x: 1.3, y: 2.2 }, { type: "torch", x: 12.6, y: 3.1 },
      { type: "torch", x: 2.1, y: 11.6 }, { type: "chest", x: 11.1, y: 4.1 },
      { type: "barrel", x: 3.0, y: 5.2 }, { type: "crate", x: 10.7, y: 9.2 },
    ];
    if (kind === "town" || kind === "guild" || kind === "market") {
      common.push({ type: "house", x: 3.1, y: 2.3 }, { type: "house", x: 10.4, y: 2.1 }, { type: "npc", x: 4.5, y: 5.1 }, { type: "npc", x: 9.3, y: 5.2 }, { type: "statue", x: 6.7, y: 2.0 });
    } else if (kind === "water") {
      common.push({ type: "water", x: 2.4, y: 2.0 }, { type: "water", x: 3.0, y: 2.0 }, { type: "npc", x: 5.4, y: 5.1 });
    } else if (kind === "forest") {
      common.push({ type: "tree", x: 2, y: 2 }, { type: "tree", x: 4, y: 1.5 }, { type: "tree", x: 10.5, y: 2 }, { type: "tree", x: 12, y: 4 }, { type: "tree", x: 1, y: 8.5 }, { type: "tree", x: 11.5, y: 11.5 });
    } else {
      common.push({ type: "pillar", x: 2.3, y: 3 }, { type: "pillar", x: 11.8, y: 2.4 }, { type: "rubble", x: 3.3, y: 8.4 }, { type: "rubble", x: 9.8, y: 6.6 });
    }
    return common;
  }

  function makeWorldEnemies() {
    const groups = [
      { center: [19, 23], types: ["wolf", "wolf", "thornling", "thornling", "wolf", "wisp"] },
      { center: [21, 51], types: ["skeleton", "skeleton", "wisp", "guardian"] },
      { center: [58, 36], types: ["bogling", "bogling", "crab", "bogling"] },
      { center: [57, 55], types: ["bogling", "crab", "wisp", "bogling", "crab"] },
      { center: [37, 8], types: ["skeleton", "wisp", "guardian", "dreadwarden"] },
      { center: [47, 21], types: ["wolf", "thornling", "wolf", "wisp"] },
      { center: [11, 42], types: ["thornling", "wolf", "skeleton", "wisp"] },
    ];
    return groups.flatMap(({ center: [cx, cy], types }) => types.map((type, i) => ({
      ...enemySpecs[type], type, hpNow: enemySpecs[type].hp,
      x: cx + (i % 3 - 1) * 2.2 + rand(-.4, .4),
      y: cy + (Math.floor(i / 3) - .5) * 2.2 + rand(-.4, .4),
      maxHp: enemySpecs[type].hp, attack: rand(.2, 1.2), hit: 0, flash: 0, phase: rand(0, 8),
    })));
  }

  function updateHud() {
    const p = game.player;
    ui.health.style.width = `${p.hp / p.maxHp * 100}%`;
    ui.mana.style.width = `${p.mp / p.maxMp * 100}%`;
    ui.healthLabel.textContent = `${Math.ceil(p.hp)} / ${p.maxHp}`;
    ui.manaLabel.textContent = `${Math.floor(p.mp)} / ${p.maxMp}`;
    ui.level.textContent = `LV ${game.level}`;
    if (game.zone === "world") {
      const nearest = places.reduce((best, place) => {
        const d = Math.hypot(p.x - place.x, p.y - place.y);
        return d < best.distance ? { place, distance: d } : best;
      }, { place: null, distance: Infinity });
      ui.location.textContent = nearest.distance < 5 ? nearest.place.name : "The Crownvale Reach";
      ui.objective.textContent = game.target
        ? `Waypoint: ${game.target.name} · ${Math.ceil(Math.hypot(p.x - game.target.x, p.y - game.target.y))} leagues`
        : zoneData.world.objective;
    } else {
      ui.location.textContent = zoneData[game.zone].name;
      ui.objective.textContent = zoneData[game.zone].objective;
    }
    ui.potionCount.textContent = game.potions;
  }

  function toast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add("visible");
    game.toastTimer = 2.5;
  }

  function getNearestProp(types, max = 2.1) {
    let best = null, bestDist = max;
    for (const prop of game.props) {
      if (!types.includes(prop.type)) continue;
      const d = distance(game.player, prop);
      if (d < bestDist) { bestDist = d; best = prop; }
    }
    return best;
  }

  function interact() {
    const p = game.player;
    if (!p) return;
    const npc = getNearestProp(["npc"]);
    if (npc) {
      openShop(npc.role || (game.zone === "guild" ? "guild" : game.zone === "market" ? "market" : game.zone === "docks" ? "docks" : "town"));
      return;
    }
    const chest = getNearestProp(["chest"]);
    if (chest && !chest.opened) {
      chest.opened = true;
      game.coins += 18;
      game.potions += 1;
      addXp(20);
      toast("Treasure found! +18 crowns · +1 potion · +20 XP");
      updateHud();
      return;
    }
    const portal = getNearestProp(["portal"]);
    if (portal) {
      if (portal.action === "exit") { setZone("world"); return; }
      const destination = places.find(place => place.id === portal.action);
      if (destination && !destination.unlocked) { toast("The way is sealed. Clear the Embercrypt first."); return; }
      setZone(portal.action);
      return;
    }
    const hearth = getNearestProp(["house"]);
    if (hearth) {
      game.player.hp = game.player.maxHp;
      game.player.mp = game.player.maxMp;
      updateHud();
      toast("You rest by the hearth. Health and mana restored.");
      return;
    }
    if (game.enemies.length === 0 && ["embercrypt", "dreadfall", "flooded-grotto"].includes(game.zone)) {
      if (game.zone === "embercrypt") {
        const keep = places.find(x => x.id === "dreadfall");
        keep.unlocked = true;
        toast("The crypt falls silent. Dreadfall Keep is now revealed!");
        renderAtlas();
      } else {
        toast("A sealed passage hums with old magic.");
      }
      return;
    }
    toast(game.zone === "world" ? "No place nearby. Follow a waypoint or explore the realm." : "Nothing nearby answers your call.");
  }

  function openShop(type) {
    const panels = {
      crownvale: ["Crownvale", "A Royal Guard", "The guard nods. “Keep your blade close, wanderer. The guild has work, and the market has supplies.”", [["Visit the Adventurers' Guild", "atlas"], ["Rest by the hearth", "rest"]]],
      town: ["Hearth Plaza", "Mara, a Sunward healer", "“The whole kingdom has its eye on those old ruins. Take this blessing before you go.”", [["Receive a small blessing", "heal"]]],
      guild: ["Adventurers' Guild", "Guildmaster Orin", "“The old Embercrypt has stirred again. Clear its halls, and perhaps we can learn what woke beneath the kingdom.”", [["Accept: The Embercrypt", "embercrypt"], ["Take an advance · 12 crowns", "coins"]]],
      market: ["Sunward Market", "Kessa the apothecary", "“Prepared for the road? A redleaf tonic mends your wounds. The smith will sharpen your steel for a fair price.”", [["Buy a redleaf tonic · 10 crowns", "potion"], ["Sharpen your blade · 18 crowns", "upgrade"]]],
      docks: ["Mireborn Docks", "Tavi, a Mireborn fisher", "“The grotto's tide is low. There's a chest in the deep hall, if you can keep the Reefclaws away.”", [["Explore the Flooded Grotto", "flooded-grotto"], ["Take a restorative · 10 crowns", "potion"]]],
    };
    const [eyebrow, title, copy, actions] = panels[type] || panels.town;
    $("#shop-eyebrow").textContent = eyebrow.toUpperCase();
    $("#shop-title").textContent = title;
    $("#shop-copy").textContent = copy;
    const holder = $("#shop-actions");
    holder.replaceChildren();
    actions.forEach(([label, action]) => {
      const button = document.createElement("button");
      button.className = "shop-action";
      button.innerHTML = `<span>${label}</span><span>→</span>`;
      button.addEventListener("click", () => shopAction(action));
      holder.append(button);
    });
    $("#shop").classList.remove("hidden");
  }

  function shopAction(action) {
    $("#shop").classList.add("hidden");
    if (zoneData[action]) { setZone(action); return; }
    if (action === "atlas") { $("#atlas").classList.remove("hidden"); return; }
    if (action === "heal") {
      game.player.hp = Math.min(game.player.maxHp, game.player.hp + 25);
      game.player.mp = Math.min(game.player.maxMp, game.player.mp + 12);
      toast("A warm blessing mends your wounds.");
    } else if (action === "coins") {
      game.coins += 12;
      toast("Quest advance received: +12 crowns.");
    } else if (action === "potion") {
      if (game.coins < 10) { toast("You need 10 crowns for a tonic."); return; }
      game.coins -= 10;
      game.potions += 1;
      toast("Redleaf tonic added to your pack.");
    } else if (action === "upgrade") {
      if (game.coins < 18) { toast("You need 18 crowns for the smith's work."); return; }
      game.coins -= 18;
      game.player.damage += 7;
      toast("Your blade is sharper. Sword damage increased!");
    }
    updateHud();
  }

  function usePotion() {
    if (game.potions < 1) { toast("Your potion pouch is empty."); return; }
    if (game.player.hp >= game.player.maxHp) { toast("You're already at full health."); return; }
    if (game.potionCooldown > 0) return;
    game.potions--;
    game.potionCooldown = .8;
    game.player.hp = Math.min(game.player.maxHp, game.player.hp + 45);
    burst(game.player.x, game.player.y, "#fb6764", 14);
    toast("Redleaf tonic restores 45 health.");
    updateHud();
  }

  function attack() {
    if (game.attackCooldown > 0 || game.stopped || isOverlayOpen()) return;
    game.attackCooldown = .38;
    const p = game.player, dir = p.facing;
    p.swing = .22;
    burst(p.x + dir.x * .65, p.y + dir.y * .65, "#f5d48e", 4);
    let struck = 0;
    game.enemies.forEach(e => {
      const dx = e.x - p.x, dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      const dot = d > 0 ? (dx * dir.x + dy * dir.y) / d : 1;
      if (d < 1.72 && dot > -.2) {
        damageEnemy(e, p.damage, "#f4d28a");
        struck++;
      }
    });
    if (!struck) burst(p.x + dir.x * 1.1, p.y + dir.y * 1.1, "#e5d19b", 3);
  }

  function castMagic() {
    if (game.magicCooldown > 0 || game.stopped || isOverlayOpen()) return;
    if (game.player.mp < 12) { toast("Not enough mana for an arcane burst."); return; }
    game.player.mp -= 12;
    game.magicCooldown = .7;
    const p = game.player;
    const f = p.facing;
    game.projectiles.push({ x: p.x + f.x * .5, y: p.y + f.y * .5, vx: f.x * 9, vy: f.y * 9, life: .9, damage: 27, color: "#78d9fa" });
    burst(p.x, p.y, "#66d7ff", 8);
    updateHud();
  }

  function damageEnemy(enemy, amount, color) {
    if (enemy.hpNow <= 0) return;
    enemy.hpNow -= amount;
    enemy.hit = .16;
    enemy.flash = .12;
    burst(enemy.x, enemy.y, color, 7);
    if (enemy.hpNow <= 0) {
      game.kills++;
      game.coins += enemy.gold;
      addXp(enemy.xp);
      game.loot.push({ x: enemy.x, y: enemy.y, age: 0, gold: enemy.gold });
      toast(`${enemy.name} defeated · +${enemy.xp} XP`);
      game.enemies = game.enemies.filter(e => e !== enemy);
      updateHud();
      if (game.enemies.length === 0 && game.zone === "embercrypt") {
        const keep = places.find(x => x.id === "dreadfall");
        keep.unlocked = true;
        setTimeout(() => { toast("The Embercrypt is clear. Dreadfall Keep unlocked!"); renderAtlas(); }, 600);
      }
    }
  }

  function addXp(amount) {
    game.xp += amount;
    const needed = game.level * 100;
    if (game.xp >= needed) {
      game.xp -= needed;
      game.level++;
      game.player.maxHp += 15;
      game.player.maxMp += 8;
      game.player.damage += 4;
      game.player.hp = game.player.maxHp;
      game.player.mp = game.player.maxMp;
      toast(`Level ${game.level}! Your strength grows.`);
    }
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) game.particles.push({
      x, y, vx: rand(-2.2, 2.2), vy: rand(-2.2, 2.2),
      life: rand(.2, .55), max: .55, color, size: rand(2, 5),
    });
  }

  function isOverlayOpen() {
    return ["intro", "atlas", "inventory", "shop", "game-over"].some(id => !$("#" + id).classList.contains("hidden"));
  }

  function renderAtlas() {
    ui.placeGrid.replaceChildren();
    drawRealmMap();
    places.forEach(place => {
      const button = document.createElement("button");
      button.className = "place-card";
      button.disabled = !place.unlocked;
      const position = game.zone === "world" ? game.player : game.worldReturn;
      const leagues = Math.ceil(Math.hypot(position.x - place.x, position.y - place.y));
      button.innerHTML = `<span class="place-icon">${place.icon}</span><span><strong>${place.name}</strong><small>${place.unlocked ? `${place.subtitle} · ${leagues} leagues` : "Locked · clear the Embercrypt first"}</small></span>`;
      button.addEventListener("click", () => {
        if (game.zone !== "world") setZone("world", false);
        game.target = place;
        $("#atlas").classList.add("hidden");
        updateHud();
        toast(`Waypoint set: ${place.name}. Follow the gold marker.`);
      });
      ui.placeGrid.append(button);
    });
  }

  function drawRealmMap() {
    const c = realmCtx, w = realmMap.width, h = realmMap.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#344b3b"; c.fillRect(0, 0, w, h);
    const sx = w / 72, sy = h / 60;
    c.fillStyle = "#284e58";
    c.beginPath(); c.ellipse(w * .86, h * .79, w * .17, h * .28, -.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#5b7045"; c.beginPath(); c.ellipse(w * .27, h * .26, w * .2, h * .28, .5, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#777259"; c.beginPath(); c.ellipse(w * .53, h * .18, w * .23, h * .2, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "#c7b37a"; c.lineWidth = 5; c.lineCap = "round";
    const roads = [[38,44,37,35],[37,35,33,33],[37,35,41,36],[41,36,58,36],[37,35,19,23],[37,35,21,51],[58,36,57,55],[37,35,37,8]];
    for (const [x1,y1,x2,y2] of roads) {
      c.beginPath(); c.moveTo(x1*sx,h-y1*sy); c.lineTo(x2*sx,h-y2*sy); c.stroke();
    }
    c.strokeStyle = "#f4d288"; c.lineWidth = 2;
    if (game.target) {
      c.beginPath(); c.moveTo(game.player.x*sx,h-game.player.y*sy); c.lineTo(game.target.x*sx,h-game.target.y*sy); c.stroke();
    }
    for (const place of places) {
      const x = place.x*sx, y = h-place.y*sy;
      c.fillStyle = place.unlocked ? (place.dungeon ? "#db8067" : "#f0d07d") : "#656568";
      c.beginPath(); c.arc(x,y,place.dungeon?5:4,0,Math.PI*2); c.fill();
      c.fillStyle = "#f6ead1"; c.font = "9px sans-serif"; c.textAlign = "left";
      c.fillText(place.name.replace("Adventurers' ","").replace("Mireborn ",""), x+6, y-4);
    }
    if (game.zone === "world") {
      c.fillStyle = "#fff4b1"; c.beginPath(); c.arc(game.player.x*sx,h-game.player.y*sy,4,0,Math.PI*2); c.fill();
      c.strokeStyle = "#fff4b199"; c.lineWidth = 2; c.beginPath(); c.arc(game.player.x*sx,h-game.player.y*sy,7,0,Math.PI*2); c.stroke();
    }
  }

  function showInventory() {
    $("#inventory-items").innerHTML = `
      <div class="inventory-item"><span>⚔</span><strong>Wayfarer's blade</strong><small>Damage ${game.player.damage}</small></div>
      <div class="inventory-item"><span>✦</span><strong>Redleaf tonic</strong><small>${game.potions} in your pack</small></div>
      <div class="inventory-item"><span>◈</span><strong>Crownvale crowns</strong><small>${game.coins} crowns</small></div>
      <div class="inventory-item"><span>✧</span><strong>Arcane focus</strong><small>12 mana per cast</small></div>
      <div class="inventory-item"><span>♜</span><strong>Field notes</strong><small>${game.kills} creatures defeated</small></div>
      <div class="inventory-item"><span>◇</span><strong>Experience</strong><small>${game.xp} / ${game.level * 100} XP</small></div>`;
    $("#inventory").classList.remove("hidden");
  }

  function update(dt) {
    const p = game.player;
    if (!p) return;
    game.attackCooldown = Math.max(0, game.attackCooldown - dt);
    game.magicCooldown = Math.max(0, game.magicCooldown - dt);
    game.potionCooldown = Math.max(0, game.potionCooldown - dt);
    p.swing = Math.max(0, p.swing - dt);
    if (game.toastTimer > 0 && (game.toastTimer -= dt) <= 0) ui.toast.classList.remove("visible");
    const active = !isOverlayOpen() && !game.stopped;
    if (active) {
      let dx = game.joy.x, dy = game.joy.y;
      if (game.keys.has("ArrowLeft") || game.keys.has("a")) dx -= 1;
      if (game.keys.has("ArrowRight") || game.keys.has("d")) dx += 1;
      if (game.keys.has("ArrowUp") || game.keys.has("w")) dy -= 1;
      if (game.keys.has("ArrowDown") || game.keys.has("s")) dy += 1;
      const len = Math.hypot(dx, dy);
      if (len > 0) {
        dx /= len; dy /= len;
        const speed = (game.zone === "world" ? 5.2 : 3.25) * dt;
        const edge = game.zone === "world" ? 70 : 13;
        p.x = clamp(p.x + dx * speed, .5, edge);
        p.y = clamp(p.y + dy * speed, .5, edge);
        p.facing = { x: dx, y: dy };
        if (game.target && Math.hypot(p.x - game.target.x, p.y - game.target.y) < 2.4) {
          toast(`You've reached ${game.target.name}.`);
          game.target = null;
          updateHud();
        }
      }
      for (const enemy of game.enemies) {
        enemy.phase += dt * 5;
        enemy.attack = Math.max(0, enemy.attack - dt);
        enemy.hit = Math.max(0, enemy.hit - dt);
        enemy.flash = Math.max(0, enemy.flash - dt);
        const d = distance(enemy, p);
        if (d < 7 && d > .78) {
          enemy.x += (p.x - enemy.x) / d * enemy.speed * dt;
          enemy.y += (p.y - enemy.y) / d * enemy.speed * dt;
        } else if (d <= .95 && enemy.attack <= 0) {
          enemy.attack = 1.15;
          p.hp = Math.max(0, p.hp - enemy.damage);
          p.hit = .22;
          burst(p.x, p.y, "#f66f61", 8);
          updateHud();
          if (p.hp <= 0) {
            game.stopped = true;
            $("#game-over-copy").textContent = `You defeated ${game.kills} creatures. Take a breath, then return to the fight.`;
            $("#game-over").classList.remove("hidden");
          }
        }
      }
      game.projectiles.forEach(shot => {
        shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
        const hit = game.enemies.find(enemy => distance(shot, enemy) < .75);
        if (hit && shot.life > 0) { damageEnemy(hit, shot.damage, shot.color); shot.life = 0; }
      });
      game.projectiles = game.projectiles.filter(s => s.life > 0);
      game.loot.forEach(l => l.age += dt);
      const near = getNearestProp(["npc", "chest", "house", "portal"], 2.1);
      ui.prompt.classList.toggle("visible", !!near);
      if (near) {
        if (near.type === "chest") ui.prompt.textContent = near.opened ? "E · Empty chest" : "E · Open treasure chest";
        else if (near.type === "npc") ui.prompt.textContent = `E · Talk to ${near.label || "villager"}`;
        else if (near.type === "portal") ui.prompt.textContent = near.action === "exit" ? "E · Return to the open realm" : `E · Enter ${near.label || "dungeon"}`;
        else ui.prompt.textContent = "E · Rest";
      }
      if (Math.random() < dt * 2) { p.mp = Math.min(p.maxMp, p.mp + .8); updateHud(); }
    }
    game.particles.forEach(part => { part.x += part.vx * dt; part.y += part.vy * dt; part.life -= dt; });
    game.particles = game.particles.filter(part => part.life > 0);
  }

  function frame(now) {
    const dt = Math.min((now - game.last) / 1000 || 0, .04);
    game.last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  function roundedRect(x, y, w, h, r, color, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function render() {
    const w = game.width, h = game.height;
    ctx.clearRect(0, 0, w, h);
    const zone = zoneData[game.zone];
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, zone.kind === "forest" || zone.kind === "world" ? "#1c3229" : "#1a2730");
    bg.addColorStop(1, zone.kind === "water" || zone.kind === "cave" ? "#10232b" : "#182127");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    drawWorld(zone);
    const drawables = [...game.props, ...game.enemies, ...game.loot, game.player];
    drawables.sort((a, b) => (a.x + a.y) - (b.x + b.y));
    for (const item of drawables) {
      if (item === game.player) drawPlayer(item);
      else if (item.type && enemySpecs[item.type]) drawEnemy(item);
      else if (item.gold) drawLoot(item);
      else drawProp(item);
    }
    game.projectiles.forEach(drawProjectile);
    game.particles.forEach(drawParticle);
    drawMinimap();
  }

  function drawWorld(zone) {
    if (game.zone === "world") {
      drawOverworld();
      const glow = ctx.createRadialGradient(game.width * .48, game.height * .45, 10, game.width * .48, game.height * .45, game.width * .43);
      glow.addColorStop(0, "transparent"); glow.addColorStop(1, "#07101650");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, game.width, game.height);
      return;
    }
    for (let y = -1; y < 15; y++) {
      for (let x = -1; x < 15; x++) {
        const p = project(x, y);
        const tw = game.cellX, th = game.cellY;
        if (p.x < -tw || p.x > game.width + tw || p.y < -th || p.y > game.height + th) continue;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + tw, p.y + th); ctx.lineTo(p.x, p.y + th * 2); ctx.lineTo(p.x - tw, p.y + th); ctx.closePath();
        const variation = ((x * 17 + y * 31 + (x * y)) % 5 + 5) % 5;
        ctx.fillStyle = variation === 0 ? zone.stone : zone.floor;
        ctx.fill();
        ctx.strokeStyle = "#141a1d33"; ctx.lineWidth = .7; ctx.stroke();
        if (variation === 2 || variation === 4) {
          ctx.beginPath(); ctx.moveTo(p.x - tw * .55, p.y + th); ctx.lineTo(p.x, p.y + th * 1.14);
          ctx.strokeStyle = "#e7d2a411"; ctx.lineWidth = 1; ctx.stroke();
        }
      }
    }
    drawWalls(zone);
    if (zone.kind === "water") drawWaterEdges();
    if (zone.kind === "forest") drawGroundLeaves();
    if (zone.kind === "town" || zone.kind === "guild" || zone.kind === "market") {
      drawCarpet();
      if (zone.kind === "town") drawGate();
    }
    const glow = ctx.createRadialGradient(game.width * .48, game.height * .45, 10, game.width * .48, game.height * .45, game.width * .43);
    glow.addColorStop(0, "transparent"); glow.addColorStop(1, "#07101660");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, game.width, game.height);
  }

  function drawOverworld() {
    const radius = Math.ceil((game.width / (2 * game.cellX) + game.height / (2 * game.cellY)) / 2) + 2;
    const x0 = Math.floor(game.player.x - radius), x1 = Math.ceil(game.player.x + radius);
    const y0 = Math.floor(game.player.y - radius), y1 = Math.ceil(game.player.y + radius);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (x < 0 || y < 0 || x >= 72 || y >= 72) continue;
        const p = project(x, y);
        if (p.x < -game.cellX || p.x > game.width + game.cellX || p.y < -game.cellY * 2 || p.y > game.height + game.cellY * 2) continue;
        const terrain = terrainAt(x, y);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + game.cellX, p.y + game.cellY);
        ctx.lineTo(p.x, p.y + game.cellY * 2); ctx.lineTo(p.x - game.cellX, p.y + game.cellY); ctx.closePath();
        ctx.fillStyle = terrain; ctx.fill();
        ctx.strokeStyle = "#13211b36"; ctx.lineWidth = .55; ctx.stroke();
        if ((x * 7 + y * 11) % 17 === 0) {
          ctx.fillStyle = "#d7d09a33"; ctx.beginPath(); ctx.arc(p.x + ((x*y)%5), p.y + game.cellY, 1.5, 0, Math.PI*2); ctx.fill();
        }
      }
    }
    drawWorldPaths();
    if (game.target) drawWaypoint();
  }

  function terrainAt(x, y) {
    const d = (a,b) => Math.hypot(x-a,y-b);
    if (d(58,36) < 9 || d(57,55) < 7) return (x + y) % 4 === 0 ? "#426b70" : "#517c78";
    if (d(19,23) < 12) return (x + y) % 4 === 0 ? "#3d6041" : "#506d45";
    if (d(21,51) < 9 || d(37,8) < 8) return (x + y) % 4 === 0 ? "#5d5a58" : "#70665d";
    if (d(37,35) < 7 || d(38,44) < 7) {
      const stones = ["#827c70", "#918878", "#777368", "#a09580", "#706d64"];
      return stones[((x * 7 + y * 11) % stones.length + stones.length) % stones.length];
    }
    if (pathAt(x, y)) return (x + y) % 3 === 0 ? "#a8926c" : "#b4a078";
    return (x + y) % 4 === 0 ? "#60784f" : "#6e8558";
  }

  function pathAt(x, y) {
    const links = [[38,44,37,35],[37,35,33,33],[37,35,41,36],[41,36,58,36],[37,35,19,23],[37,35,21,51],[58,36,57,55],[37,35,37,8]];
    return links.some(([x1,y1,x2,y2]) => {
      const dx=x2-x1, dy=y2-y1, len=dx*dx+dy*dy;
      const t=clamp(((x-x1)*dx+(y-y1)*dy)/len,0,1);
      return Math.hypot(x-(x1+t*dx),y-(y1+t*dy)) < 1.25;
    });
  }

  function drawWorldPaths() {
    for (const [x1,y1,x2,y2] of [[38,44,37,35],[37,35,33,33],[37,35,41,36],[41,36,58,36],[37,35,19,23],[37,35,21,51],[58,36,57,55],[37,35,37,8]]) {
      const a=project(x1,y1), b=project(x2,y2);
      ctx.beginPath(); ctx.moveTo(a.x,a.y+game.cellY); ctx.lineTo(b.x,b.y+game.cellY);
      ctx.strokeStyle="#d6bd8366"; ctx.lineWidth=Math.max(2,game.cellX*.11); ctx.stroke();
    }
  }

  function drawWaypoint() {
    const point = project(game.target.x, game.target.y);
    ctx.save(); ctx.translate(point.x, point.y);
    const pulse = 1 + Math.sin(performance.now()/180)*.18;
    ctx.strokeStyle = "#f4d276"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0,game.cellY,game.cellX*.45*pulse,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle="#f8e6ab"; ctx.font=`bold ${Math.max(11,game.cellX*.55)}px sans-serif`; ctx.textAlign="center";
    ctx.fillText("✦",0,game.cellY*.3);
    ctx.restore();
  }

  function drawWalls(zone) {
    const points = [[-1,-1],[14,-1],[14,14],[-1,14]];
    ctx.beginPath();
    points.forEach(([x, y], i) => { const p = project(x, y); if (!i) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.closePath(); ctx.strokeStyle = zone.stone; ctx.lineWidth = 13; ctx.stroke();
    ctx.strokeStyle = "#d4c19b2a"; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const a = project(i, -1), b = project(i, 14), c = project(-1, i), d = project(14, i);
      [a, b, c, d].forEach((p, index) => {
        if (p.x < -30 || p.x > game.width + 30 || p.y < -30 || p.y > game.height + 30) return;
        ctx.fillStyle = (i % 2 ? "#716d64" : "#817b6e");
        ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        ctx.fillStyle = "#d7c6a3"; ctx.fillRect(p.x - 6, p.y - 6, 12, 2);
      });
    }
    for (const [x, y] of [[0,0],[13,0],[0,13],[13,13]]) {
      const p = project(x, y);
      if (p.x < -35 || p.x > game.width + 35 || p.y < -35 || p.y > game.height + 35) continue;
      ctx.fillStyle = "#242b2c"; ctx.fillRect(p.x - 11, p.y - 18, 22, 30);
      ctx.fillStyle = zone.stone; ctx.fillRect(p.x - 14, p.y - 24, 28, 8);
      ctx.fillStyle = "#aaa18c"; ctx.fillRect(p.x - 14, p.y - 25, 28, 2);
    }
  }

  function drawCarpet() {
    const a = project(4.3, 9.1), b = project(8.7, 9.1), c = project(8.7, 11.2), d = project(4.3, 11.2);
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.closePath();
    ctx.fillStyle = "#8b3b35"; ctx.fill(); ctx.strokeStyle = "#dfbd74"; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const p = project(5.1 + i * .95, 10.05);
      ctx.fillStyle = "#e6c482"; ctx.font = "13px Georgia"; ctx.textAlign = "center"; ctx.fillText("✧", p.x, p.y + 4);
    }
  }

  function drawGate() {
    const p = project(1.1, 2.3);
    ctx.fillStyle = "#392e2a"; ctx.fillRect(p.x - 19, p.y - 39, 38, 43);
    ctx.beginPath(); ctx.arc(p.x, p.y - 38, 19, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#bc9660"; ctx.fillRect(p.x - 22, p.y - 42, 44, 5);
    ctx.fillStyle = "#dfc07d"; ctx.font = "10px Georgia"; ctx.textAlign = "center"; ctx.fillText("CROW NVALE", p.x, p.y - 49);
  }

  function drawWaterEdges() {
    for (let i = 0; i < 4; i++) {
      const p = project(.2 + i * .62, 1.5);
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 12, 20, 6, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(131,220,220,${.4 - i * .06})`; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  function drawGroundLeaves() {
    for (let i = 0; i < 22; i++) {
      const x = (i * 43 % 1300) / 100, y = (i * 67 % 1260) / 100;
      if (x > 13 || y > 13) continue;
      const p = project(x, y);
      ctx.fillStyle = i % 2 ? "#c4bd6138" : "#a8cf6844";
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2, i, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawProp(prop) {
    const p = project(prop.x, prop.y);
    const s = renderScale();
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    if (prop.type === "torch") {
      ctx.fillStyle = "#333238"; ctx.fillRect(-3, -17, 6, 19);
      ctx.fillStyle = "#b98c4a"; ctx.fillRect(-6, -20, 12, 4);
      const flick = Math.sin(performance.now() / 120 + prop.x) * 2;
      ctx.fillStyle = "#ffb84f"; ctx.beginPath(); ctx.ellipse(0, -25 - flick, 4, 8 + flick, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff1a6"; ctx.beginPath(); ctx.ellipse(0, -25 - flick, 2, 5, 0, 0, Math.PI * 2); ctx.fill();
      const g = ctx.createRadialGradient(0, -24, 2, 0, -24, 52);
      g.addColorStop(0, "#ffb83b25"); g.addColorStop(1, "#ffb83b00");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -24, 52, 0, Math.PI * 2); ctx.fill();
    } else if (prop.type === "chest") {
      ctx.fillStyle = "#3e2d1f"; ctx.fillRect(-14, -17, 28, 18);
      ctx.fillStyle = prop.opened ? "#6d5132" : "#a66b2b"; ctx.fillRect(-14, -21, 28, 9);
      ctx.fillStyle = "#e7bc58"; ctx.fillRect(-3, -14, 6, 10);
      ctx.strokeStyle = "#d9ae52"; ctx.lineWidth = 1.5; ctx.strokeRect(-14, -18, 28, 18);
    } else if (prop.type === "barrel" || prop.type === "crate") {
      ctx.fillStyle = prop.type === "barrel" ? "#875b34" : "#9c6e3d"; ctx.fillRect(-9, -18, 18, 18);
      ctx.strokeStyle = "#d2a863"; ctx.lineWidth = 1.5; ctx.strokeRect(-9, -18, 18, 18);
      ctx.beginPath(); ctx.moveTo(-9,-18); ctx.lineTo(9,0); ctx.moveTo(9,-18); ctx.lineTo(-9,0); ctx.stroke();
      if (prop.type === "barrel") { ctx.beginPath(); ctx.moveTo(-8,-12); ctx.lineTo(8,-12); ctx.moveTo(-8,-5); ctx.lineTo(8,-5); ctx.stroke(); }
    } else if (prop.type === "house") {
      ctx.fillStyle = "#554638"; ctx.fillRect(-30, -54, 60, 48);
      ctx.beginPath(); ctx.moveTo(-38,-51); ctx.lineTo(0,-82); ctx.lineTo(38,-51); ctx.closePath();
      ctx.fillStyle = "#9c4940"; ctx.fill(); ctx.strokeStyle = "#d7ad64"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#292521"; ctx.fillRect(-8, -27, 16, 21);
      ctx.fillStyle = "#d59e53"; ctx.fillRect(-24, -40, 10, 10); ctx.fillRect(14,-40,10,10);
      ctx.fillStyle = "#f4c772"; ctx.fillRect(-22, -38, 6, 6); ctx.fillRect(16,-38,6,6);
    } else if (prop.type === "statue") {
      ctx.fillStyle = "#8c8272"; ctx.fillRect(-18,-16,36,17);
      ctx.fillStyle = "#b5aa94"; ctx.beginPath(); ctx.arc(0,-31,10,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#aaa08d"; ctx.fillRect(-8,-31,16,20);
      ctx.fillStyle = "#d1c5a5"; ctx.fillRect(-3,-48,6,19);
    } else if (prop.type === "npc") {
      const mire = prop.role === "docks" || game.zone === "docks";
      ctx.fillStyle = "#15191b"; ctx.beginPath(); ctx.ellipse(0,0,10,4,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = mire ? "#438e89" : "#bf9a69"; ctx.fillRect(-7,-23,14,20);
      ctx.fillStyle = mire ? "#8abeb3" : "#e2bd82"; ctx.beginPath(); ctx.arc(0,-29,7,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = mire ? "#d28e4b" : "#725341"; ctx.fillRect(-8,-36,16,5);
      ctx.fillStyle = "#ead28f"; ctx.font = "bold 8px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(prop.label || (mire ? "TAVI" : "VILLAGER"), 0, -42);
    } else if (prop.type === "tree") {
      ctx.fillStyle = "#4e3b2d"; ctx.fillRect(-5,-28,10,30);
      for (let i=0;i<3;i++){ ctx.fillStyle = ["#355d3d","#47734a","#66844d"][i]; ctx.beginPath(); ctx.arc((i-1)*11,-35-i*4,15,0,Math.PI*2); ctx.fill(); }
      ctx.fillStyle = "#abc575"; ctx.beginPath(); ctx.arc(-7,-49,3,0,Math.PI*2); ctx.fill();
    } else if (prop.type === "pillar") {
      ctx.fillStyle = "#24232a"; ctx.fillRect(-10,-38,20,40);
      ctx.fillStyle = "#827779"; ctx.fillRect(-13,-42,26,8); ctx.fillRect(-13,-4,26,8);
      ctx.fillStyle = "#a99b9b"; ctx.fillRect(-11,-37,3,31);
    } else if (prop.type === "rubble") {
      ctx.fillStyle = "#857975";
      for (let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(-16+i*7,-2);ctx.lineTo(-12+i*7,-12-rand(0,8));ctx.lineTo(-4+i*7,-3);ctx.closePath();ctx.fill();}
    } else if (prop.type === "water") {
      ctx.fillStyle = "#307d86aa"; ctx.beginPath(); ctx.ellipse(0,0,27,9,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#9adbd777"; ctx.stroke();
    } else if (prop.type === "portal") {
      ctx.shadowColor = "#e7bb67"; ctx.shadowBlur = 12;
      ctx.strokeStyle = prop.action === "exit" ? "#8fcbad" : "#e7bb67";
      ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0,-8,15,23,0,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle = prop.action === "exit" ? "#7ed3b233" : "#e2ad592b";
      ctx.beginPath(); ctx.ellipse(0,-8,12,20,0,0,Math.PI*2); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = "#f4dda3"; ctx.font = "bold 7px sans-serif"; ctx.textAlign="center";
      ctx.fillText(prop.label || "EXIT", 0, -37);
    }
    ctx.restore();
  }

  function drawPlayer(player) {
    const p = project(player.x, player.y);
    const s = renderScale() * 1.25;
    const bob = Math.sin(performance.now() / 170) * 1.2;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    if (player.hit > 0) ctx.globalAlpha = .5 + Math.sin(performance.now() / 30) * .3;
    const outline = "#292b2d";
    const steel = ctx.createLinearGradient(-18, -50, 16, -3);
    steel.addColorStop(0, "#eee8d8"); steel.addColorStop(.38, "#a9b0ad"); steel.addColorStop(.72, "#657078"); steel.addColorStop(1, "#333c43");
    const cape = ctx.createLinearGradient(-25, -44, 2, -2);
    cape.addColorStop(0, "#db6351"); cape.addColorStop(.45, "#a93639"); cape.addColorStop(1, "#66272e");
    const gold = "#d9b66d";
    const path = (points, fill, stroke = outline, width = 2) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineJoin = "round"; ctx.stroke();
    };
    ctx.fillStyle = "#10141699"; ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, 0, Math.PI * 2); ctx.fill();

    // The bright cape sits behind the armor and folds into a pointed tail.
    path([[-7,-51],[-20,-44],[-28,-28],[-22,-20],[-27,-10],[-18,-4],[-7,-15],[3,-43]], cape, "#55282b", 2);
    ctx.strokeStyle = "#f08a70"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-9,-45); ctx.lineTo(-20,-29); ctx.lineTo(-18,-22); ctx.stroke();
    path([[-11,-10],[-3,-10],[-4,-2],[-13,-1]], "#443a34");
    path([[4,-10],[12,-10],[14,-2],[5,-1]], "#443a34");
    path([[-14,-3],[-3,-3],[-2,1],[-14,1]], steel, "#353c40", 1.5);
    path([[4,-3],[15,-3],[17,1],[5,1]], steel, "#353c40", 1.5);

    // Mail skirt, articulated breastplate, and engraved gold edging.
    path([[-12,-34],[10,-35],[15,-20],[10,-10],[-9,-10],[-15,-21]], "#4d5860", outline, 2.5);
    ctx.strokeStyle = "#bec0b6"; ctx.lineWidth = 1.1;
    for (let i=0;i<5;i++) {
      ctx.beginPath(); ctx.moveTo(-10+i*4,-16); ctx.lineTo(-9+i*4,-11); ctx.stroke();
    }
    path([[-10,-43],[-4,-49],[9,-47],[14,-40],[11,-25],[2,-19],[-10,-25],[-14,-37]], steel, outline, 2.5);
    path([[-8,-41],[0,-45],[9,-41],[7,-30],[0,-26],[-8,-30]], "#879397", "#3b4143", 1.5);
    ctx.strokeStyle = gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-4,-44); ctx.lineTo(2,-40); ctx.lineTo(-1,-34); ctx.lineTo(5,-30); ctx.stroke();
    ctx.fillStyle = "#f1d58f"; ctx.beginPath(); ctx.arc(1,-38,2.1,0,Math.PI*2); ctx.fill();

    // Near pauldron and a round, raised kite shield.
    path([[-13,-42],[-21,-42],[-25,-36],[-22,-28],[-12,-29],[-8,-36]], steel, outline, 2.5);
    ctx.strokeStyle = gold; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(-17,-36,5,-2.5,1.3); ctx.stroke();
    ctx.save(); ctx.translate(-20,-27); ctx.rotate(-.16);
    path([[-8,-9],[0,-13],[9,-8],[8,5],[0,13],[-8,5]], "#8b9694", outline, 2.5);
    path([[-5,-6],[0,-9],[5,-6],[5,3],[0,8],[-5,3]], "#53666c", "#d9c18a", 1.5);
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0,-1,2.3,0,Math.PI*2); ctx.fill();
    ctx.restore();

    // Face, swept hair, and a small steel brow guard.
    path([[-5,-48],[8,-50],[15,-44],[14,-32],[8,-26],[0,-28],[-6,-35]], "#d5a77f", "#44342d", 2);
    path([[-7,-39],[-12,-49],[-8,-58],[1,-63],[11,-61],[17,-55],[14,-47],[8,-50],[3,-54],[-1,-46]], "#573a2c", "#332924", 2.5);
    ctx.strokeStyle = "#8e6443"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-6,-54); ctx.quadraticCurveTo(1,-60,10,-57); ctx.stroke();
    ctx.strokeStyle = "#3b2c27"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(6,-43); ctx.lineTo(11,-42); ctx.moveTo(8,-38); ctx.lineTo(12,-38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(13,-39); ctx.lineTo(15,-37); ctx.lineTo(12,-35); ctx.stroke();
    ctx.fillStyle = "#3c3028"; ctx.fillRect(11,-47,5,2);
    ctx.strokeStyle = "#f0e2c6"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-7,-41); ctx.lineTo(-10,-37); ctx.stroke();

    // Gauntlet, crossguard, and a bright tapered blade, aimed toward movement.
    const f = player.facing;
    const angle = Math.atan2((f.x + f.y) * .52, f.x - f.y);
    ctx.save(); ctx.translate(10,-29+bob); ctx.rotate(angle);
    ctx.fillStyle = "#4a5355"; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#77513a"; ctx.fillRect(1,-2,9,4);
    ctx.strokeStyle = "#dfbd74"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(9,-7); ctx.lineTo(11,7); ctx.stroke();
    path([[10,-2],[36,-1],[49,0],[36,1],[10,2]], steel, "#30383d", 1.4);
    ctx.strokeStyle = "#fff8df"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(13,-.4); ctx.lineTo(43,0); ctx.stroke();
    if (player.swing > 0) {
      ctx.strokeStyle = `rgba(255,230,167,${player.swing / .22})`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(7,0,42,-.8,.8); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawEnemy(enemy) {
    const p = project(enemy.x, enemy.y);
    const s = renderScale();
    const bob = Math.sin(enemy.phase) * 2;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    if (enemy.hit > 0) ctx.globalAlpha = .55;
    ctx.fillStyle = "#10141699"; ctx.beginPath(); ctx.ellipse(0,0,enemy.size,6,0,0,Math.PI*2); ctx.fill();
    const scale = enemy.size / 16;
    ctx.scale(scale, scale);
    if (enemy.type === "wisp") {
      ctx.shadowColor = enemy.color; ctx.shadowBlur = 16;
      ctx.fillStyle = enemy.color; ctx.beginPath(); ctx.arc(0,-20+bob,11,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#e9ffff"; ctx.beginPath(); ctx.arc(-3,-22+bob,2,0,Math.PI*2); ctx.arc(4,-22+bob,2,0,Math.PI*2); ctx.fill();
    } else if (enemy.type === "crab") {
      ctx.fillStyle = enemy.color; ctx.beginPath(); ctx.ellipse(0,-13+bob,17,11,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#623d34"; ctx.lineWidth = 3;
      for (let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-10+i*8,-7);ctx.lineTo(-15+i*8,0);ctx.moveTo(-10+i*8,-7);ctx.lineTo(-15+i*8,-15);ctx.stroke();}
      ctx.fillStyle = "#f0e2c1"; ctx.beginPath(); ctx.arc(-5,-20,2,0,Math.PI*2); ctx.arc(5,-20,2,0,Math.PI*2); ctx.fill();
    } else if (enemy.type === "wolf") {
      ctx.fillStyle = enemy.color; ctx.beginPath(); ctx.ellipse(0,-12+bob,16,10,-.1,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(11,-20+bob,8,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6,-26+bob); ctx.lineTo(7,-37+bob); ctx.lineTo(13,-26+bob); ctx.fill();
      ctx.fillStyle = "#d9b16c"; ctx.beginPath(); ctx.arc(14,-21+bob,2,0,Math.PI*2); ctx.fill();
    } else if (enemy.type === "skeleton") {
      ctx.fillStyle = "#c9c2aa"; ctx.fillRect(-10,-23+bob,20,17);
      ctx.fillStyle = "#e5dec7"; ctx.beginPath(); ctx.arc(0,-31+bob,9,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#272a2b"; ctx.beginPath(); ctx.arc(-3,-32+bob,2,0,Math.PI*2); ctx.arc(4,-32+bob,2,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#eee4ca"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-7,-21); ctx.lineTo(7,-21); ctx.moveTo(-6,-17); ctx.lineTo(6,-17); ctx.stroke();
    } else {
      ctx.fillStyle = enemy.color; ctx.fillRect(-11,-26+bob,22,24);
      ctx.fillStyle = "#bc8e65"; ctx.beginPath(); ctx.arc(0,-33+bob,11,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = enemy.type === "dreadwarden" ? "#30243d" : "#754b35";
      ctx.beginPath(); ctx.moveTo(-13,-36+bob); ctx.lineTo(-8,-47+bob); ctx.lineTo(-3,-37+bob); ctx.lineTo(2,-48+bob); ctx.lineTo(8,-36+bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = enemy.type === "dreadwarden" ? "#d87dff" : "#fc5545";
      ctx.beginPath(); ctx.arc(-4,-33+bob,2,0,Math.PI*2); ctx.arc(4,-33+bob,2,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#4f4a42"; ctx.fillRect(-10,-5,8,6); ctx.fillRect(3,-5,8,6);
      ctx.fillStyle = "#d2b579"; ctx.fillRect(-14,-24+bob,4,10); ctx.fillRect(10,-24+bob,4,10);
    }
    if (enemy.boss || game.width > 700) {
      const barW = enemy.boss ? 50 : 34, barY = enemy.boss ? -55 : -48;
      roundedRect(-barW/2, barY, barW, 5, 3, "#181416dd", "#d4bb8466");
      roundedRect(-barW/2+1, barY+1, (barW-2)*Math.max(0, enemy.hpNow/enemy.maxHp), 3, 2, enemy.boss ? "#c85056" : "#db514c");
    }
    if (enemy.boss) {
      ctx.fillStyle = "#e3d3aa"; ctx.font = "bold 7px sans-serif"; ctx.textAlign = "center"; ctx.fillText(enemy.name.toUpperCase(), 0, -61);
    }
    ctx.restore();
  }

  function drawLoot(loot) {
    const p = project(loot.x, loot.y);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(renderScale(), renderScale());
    const bob = Math.sin(loot.age * 5) * 3;
    ctx.fillStyle = "#e8c470"; ctx.font = "bold 11px Georgia"; ctx.textAlign = "center"; ctx.fillText("◈", 0, -12-bob);
    ctx.restore();
  }
  function drawProjectile(shot) {
    const p = project(shot.x, shot.y);
    ctx.save(); ctx.translate(p.x,p.y); ctx.scale(renderScale(),renderScale());
    ctx.shadowColor = shot.color; ctx.shadowBlur = 18;
    ctx.fillStyle = shot.color; ctx.beginPath(); ctx.arc(0,-15,7,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  function drawParticle(part) {
    const p = project(part.x, part.y);
    ctx.globalAlpha = Math.min(1, part.life / .15);
    ctx.fillStyle = part.color; ctx.beginPath(); ctx.arc(p.x,p.y-12*renderScale(),part.size*renderScale(),0,Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawMinimap() {
    const c = miniCtx, w = mini.width, h = mini.height;
    c.clearRect(0, 0, w, h);
    if (game.zone === "world") {
      if (!game.miniMapBase) {
        game.miniMapBase = c.createImageData(w, h);
        for (let py = 0; py < h; py++) {
          for (let px = 0; px < w; px++) {
            const value = Number.parseInt(terrainAt(Math.floor(px / w * 72), Math.floor((h - py) / h * 72)).slice(1), 16);
            const offset = (py * w + px) * 4;
            game.miniMapBase.data[offset] = (value >> 16) & 255;
            game.miniMapBase.data[offset + 1] = (value >> 8) & 255;
            game.miniMapBase.data[offset + 2] = value & 255;
            game.miniMapBase.data[offset + 3] = 255;
          }
        }
      }
      c.putImageData(game.miniMapBase, 0, 0);
      for (const place of places) {
        c.fillStyle = place.unlocked ? (place.dungeon ? "#eb8a72" : "#f1d27b") : "#656568";
        c.beginPath(); c.arc(place.x / 72 * w, h - place.y / 72 * h, place.dungeon ? 2.8 : 2, 0, Math.PI * 2); c.fill();
      }
      if (game.target) {
        c.strokeStyle = "#f7e6a3"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(game.player.x/72*w,h-game.player.y/72*h); c.lineTo(game.target.x/72*w,h-game.target.y/72*h); c.stroke();
      }
      game.enemies.forEach(e => {
        const x = e.x / 72 * w, y = h - e.y / 72 * h;
        c.fillStyle = e.boss ? "#ff655d" : "#bc514c"; c.beginPath(); c.arc(x,y,e.boss?2.7:1.6,0,Math.PI*2); c.fill();
      });
      c.fillStyle="#fff0a7"; c.beginPath();c.arc(game.player.x/72*w,h-game.player.y/72*h,3,0,Math.PI*2);c.fill();
    } else {
      c.fillStyle = "#17232a"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#75694f"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(w*.13,h*.2); c.lineTo(w*.55,h*.2); c.lineTo(w*.55,h*.42); c.lineTo(w*.87,h*.42); c.lineTo(w*.87,h*.8); c.lineTo(w*.62,h*.8); c.lineTo(w*.62,h*.64); c.lineTo(w*.28,h*.64); c.lineTo(w*.28,h*.43); c.lineTo(w*.13,h*.43); c.closePath(); c.stroke();
      game.enemies.forEach(e => { const x=w*(.12+e.x/14*.76), y=h*(.12+e.y/14*.76); c.fillStyle=e.boss?"#f07a65":"#d65d58"; c.beginPath();c.arc(x,y,e.boss?3.5:2,0,Math.PI*2);c.fill(); });
      c.fillStyle="#f1d17c"; c.beginPath();c.arc(w*.5,h*.65,3.5,0,Math.PI*2);c.fill();
    }
  }

  function bindControls() {
    const joystick = $("#joystick"), knob = $("#stick-knob");
    let pointer = null;
    joystick.addEventListener("pointerdown", e => {
      pointer = e.pointerId; joystick.setPointerCapture(pointer); moveStick(e);
    });
    joystick.addEventListener("pointermove", e => { if (pointer === e.pointerId) moveStick(e); });
    const release = e => {
      if (pointer !== e.pointerId) return;
      pointer = null; game.joy.x = game.joy.y = 0; knob.style.transform = "translate(0, 0)";
    };
    joystick.addEventListener("pointerup", release);
    joystick.addEventListener("pointercancel", release);
    function moveStick(e) {
      const r = joystick.getBoundingClientRect();
      const max = r.width * .28;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy), scale = len > max ? max / len : 1;
      const x = dx * scale, y = dy * scale;
      game.joy.x = x / max; game.joy.y = y / max;
      knob.style.transform = `translate(${x}px, ${y}px)`;
    }
    $("#attack-button").addEventListener("pointerdown", e => { e.preventDefault(); attack(); });
    $("#magic-button").addEventListener("pointerdown", e => { e.preventDefault(); castMagic(); });
    $("#potion-button").addEventListener("pointerdown", e => { e.preventDefault(); usePotion(); });
    ui.prompt.addEventListener("click", interact);
    $("#bag-button").addEventListener("click", showInventory);
    $("#map-open").addEventListener("click", () => { renderAtlas(); $("#atlas").classList.remove("hidden"); });
    $("#begin-button").addEventListener("click", () => {
      $("#intro").classList.add("hidden"); game.intro = false;
      toast("Welcome to Crownvale. A new adventure begins.");
    });
    $("#revive-button").addEventListener("click", () => {
      game.player.hp = game.player.maxHp; game.player.mp = game.player.maxMp;
      game.player.x = game.zone === "world" ? 38 : 6.7;
      game.player.y = game.zone === "world" ? 44 : 10.1;
      game.stopped = false; $("#game-over").classList.add("hidden"); updateHud();
      toast("The hearth's warmth brings you back.");
    });
    document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => $("#" + b.dataset.close).classList.add("hidden")));
    document.querySelectorAll(".overlay").forEach(overlay => {
      overlay.addEventListener("pointerdown", e => { if (e.target === overlay && overlay.id !== "intro") overlay.classList.add("hidden"); });
    });
    window.addEventListener("keydown", e => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(key)) e.preventDefault();
      game.keys.add(key);
      if (key === " " || key === "j") attack();
      if (key === "k") castMagic();
      if (key === "e" && !e.repeat) interact();
      if (key === "i" && !e.repeat) showInventory();
      if (key === "m" && !e.repeat) $("#atlas").classList.toggle("hidden");
      if (key === "Escape") document.querySelectorAll(".overlay").forEach(el => el.classList.add("hidden"));
    });
    window.addEventListener("keyup", e => game.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    $("#install-button").addEventListener("click", async () => {
      if (!game.installPrompt) {
        toast("Use your browser menu and choose Install app or Add to Home Screen.");
        return;
      }
      await game.installPrompt.prompt();
      game.installPrompt = null;
      $("#install-button").hidden = true;
    });
    canvas.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse" && !isOverlayOpen()) attack();
    });
  }

  game.player = { x: 38, y: 47, hp: 100, maxHp: 100, mp: 40, maxMp: 40, damage: 24, facing: { x: 1, y: 0 }, swing: 0, hit: 0 };
  game.props = makeProps("world");
  game.enemies = makeWorldEnemies();
  bindControls();
  renderAtlas();
  updateHud();
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    game.installPrompt = event;
    $("#install-button").hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    $("#install-button").hidden = true;
    toast("Dreadfall is installed. Your adventure is ready offline.");
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.error("Offline app registration failed:", error);
    });
  }
  requestAnimationFrame(frame);
})();
