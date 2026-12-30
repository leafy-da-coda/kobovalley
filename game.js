var MAPS = {
  farm:["TTHTT.MM","..B...MM",".ffff..M",".ffff.T.",".ffff..>",".ffff.N.","..,...,.","WWWWWWWW"],
  town:["TTLTTKTT","T..,,..T",".S.==.C.","...==...","<=======","...==...",".A.==.G.",".O.WW.V.","TT.WW.,T"]
};
var PEOPLE = {N:["Wren","Herb"], O:["Oren","Fish"], V:["Vesna","Ore"]};
var SEASONS = ["Spring","Summer","Autumn","Winter"];
var CROPS = [
  {name:"Turnip", season:0, cost:10, sell:22, days:2},
  {name:"Runner bean", season:1, cost:20, sell:52, days:4},
  {name:"Pumpkin", season:2, cost:40, sell:125, days:6}
];
var PRICE = {"Turnip":22,"Runner bean":52,"Pumpkin":125,"Herb":8,"Fish":18,"Ore":14,"Wood":3};
var KEY = "kobo-valley-v2", S, sure = false;

// sprite files in sprites/ ; swap any PNG to change the art
var ART = {T:"tree", H:"home", S:"store", B:"crate", M:"mine", W:"water", N:"wren", O:"oren", V:"vesna",
  L:"library", K:"clinic", C:"cafe", A:"smithy", G:"neighbor", ">":"right", "<":"left", "=":"path",
  herb:"herb", soil:"soil", seed:"seed", sprout:"sprout", crop0:"turnip", crop1:"bean", crop2:"pumpkin", you:"you"};
var LOOKS = [["Skin",["Light","Warm","Tan","Deep"]],["Hair color",["Brown","Black","Blond","Red"]],["Shirt",["Blue","Red","Green","Purple"]],["Style",["Straw hat","Short hair","Long hair"]]];
var DEFAULT_LOOK = [1,0,0,0];
function youImg(){
  var l = (S && S.look) || DEFAULT_LOOK, p = [], i;
  for (i = 0; i < 4; i++) p.push((Number(l[i]) || 0) % LOOKS[i][1].length);
  return '<img src="sprites/you/' + p.join("-") + '.png" alt="you">';
}
function clean(t){ return String(t || "").replace(/[<>&"]/g, "").slice(0, 12); }
function change(i){
  if (!S.look) S.look = DEFAULT_LOOK.slice();
  S.look[i] = (S.look[i] + 1) % LOOKS[i][1].length;
  drawLook(); save();
}
function setName(){ S.name = clean($("name").value); save(); }
function drawLook(){
  var html = "", i, l = S.look || DEFAULT_LOOK;
  for (i = 0; i < 4; i++) html += '<button class="wide" onclick="change(' + i + ')">' + LOOKS[i][0] + ": " + LOOKS[i][1][l[i]] + "</button>";
  $("preview").innerHTML = youImg();
  $("looks").innerHTML = html;
  $("name").value = clean(S.name);
}
function icon(k){ if (k === "you") return youImg(); return '<img src="sprites/' + ART[k] + '.png" alt="' + ART[k] + '">'; }
function $(id){ return document.getElementById(id); }
function say(t){ $("msg").innerHTML = t; }
function btn(label, call){ return '<button onclick="' + call + '">' + label + '</button>'; }

function fresh(){
  return {day:1, time:360, coins:60, energy:60, x:2, y:1, plots:{}, bag:{}, bin:0,
    can:false, barn:false, love:{}, gifted:{}, area:"farm", got:{}};
}
function valid(d){ return !!(d && d.plots && d.bag && MAPS[d.area]); }
function load(){
  try { var d = JSON.parse(window.localStorage.getItem(KEY)); if (valid(d)) return d; } catch (e) {}
  return fresh();
}
function save(){
  try { window.localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}
function season(){ return Math.floor((S.day - 1) / 14) % 4; }
function add(item, n){ S.bag[item] = (S.bag[item] || 0) + n; }
function work(cost){
  if (S.energy < cost) { say("Too tired. Go home and sleep."); return false; }
  S.energy -= cost; S.time += 20; return true;
}

function farm(k){
  var p = S.plots[k], c = CROPS[season()], i, q;
  if (!p) { if (work(2)) { S.plots[k] = {c:-1, age:0, wet:false}; say("Soil tilled."); } return; }
  if (p.c < 0) {
    if (!c) say("Nothing grows in winter.");
    else if (S.coins < c.cost) say(c.name + " seed costs " + c.cost + "c.");
    else if (work(1)) { S.coins -= c.cost; p.c = season(); p.age = 0; say(c.name + " planted."); }
  } else if (p.age >= CROPS[p.c].days) {
    add(CROPS[p.c].name, 1); say(CROPS[p.c].name + " harvested."); p.c = -1;
  } else if (p.wet) say("Already watered.");
  else if (work(1)) {
    p.wet = true; say("Watered.");
    if (S.can) for (i = 1; i <= 4; i++) { q = S.plots[i + "," + k.split(",")[1]]; if (q) q.wet = true; }
  }
}
// Movement is grid-based: each tap is reached one neighbouring square at a time.
// Keeping the route and renderer simple avoids animation/CSS features that older Kobo
// browsers may not support well.
var WALK_DELAY = 135, walking = false, walkPath = [], walkTarget = null;
function tileAt(x, y){
  if (y < 0 || y >= MAPS[S.area].length || x < 0 || x >= 8) return "";
  return MAPS[S.area][y].charAt(x);
}
function canStandOn(m){ return m === "." || m === "f" || m === "," || m === ">" || m === "<" || m === "="; }
function pathToAny(goals){
  var goalSet = {}, qx = [S.x], qy = [S.y], seen = {}, parent = {}, head = 0;
  var start = S.x + "," + S.y, found = null, dirs = [[0,-1],[1,0],[0,1],[-1,0]];
  var i, x, y, nx, ny, key, prev, path = [], parts;
  for (i = 0; i < goals.length; i++) goalSet[goals[i][0] + "," + goals[i][1]] = true;
  seen[start] = true;
  if (goalSet[start]) return [];
  while (head < qx.length && found === null) {
    x = qx[head]; y = qy[head]; head++;
    for (i = 0; i < dirs.length; i++) {
      nx = x + dirs[i][0]; ny = y + dirs[i][1];
      if (!canStandOn(tileAt(nx, ny))) continue;
      key = nx + "," + ny;
      if (seen[key]) continue;
      seen[key] = true; parent[key] = x + "," + y;
      if (goalSet[key]) { found = key; break; }
      qx.push(nx); qy.push(ny);
    }
  }
  if (found === null) return null;
  key = found;
  while (key !== start) {
    parts = key.split(","); path.unshift({x:Number(parts[0]), y:Number(parts[1])});
    key = parent[key];
  }
  return path;
}
function routeForTap(x, y){
  var m = tileAt(x, y), goals = [], dirs = [[0,-1],[1,0],[0,1],[-1,0]], i, nx, ny;
  if (canStandOn(m)) return pathToAny([[x,y]]);
  if (!ART[m]) return null;
  for (i = 0; i < dirs.length; i++) {
    nx = x + dirs[i][0]; ny = y + dirs[i][1];
    if (canStandOn(tileAt(nx, ny))) goals.push([nx,ny]);
  }
  return goals.length ? pathToAny(goals) : null;
}
function walkNext(){
  var step;
  if (!walkPath.length) {
    walking = false;
    if (walkTarget) interactAt(walkTarget.x, walkTarget.y);
    walkTarget = null;
    return;
  }
  step = walkPath.shift(); S.x = step.x; S.y = step.y; draw();
  window.setTimeout(walkNext, WALK_DELAY);
}
function go(x, y){
  var route;
  if (walking) return;
  if (y < 0 || y >= MAPS[S.area].length || x < 0 || x >= 8) return;
  route = routeForTap(x, y);
  if (route === null) { say(tileAt(x, y) === "W" ? "The water is too deep to cross." : "You cannot reach that spot."); return; }
  walkTarget = {x:x, y:y}; walkPath = route;
  if (!walkPath.length) { walking = false; interactAt(x, y); return; }
  walking = true; walkNext();
}
function interactAt(x, y){
  var m = tileAt(x, y), k = x + "," + y, g = S.area + k;
  S.time += 10; $("menu").innerHTML = ""; say("&nbsp;");
  if (m === "f") farm(k);
  else if (m === "H") $("menu").innerHTML = btn("Sleep until morning", "sleep()");
  else if (m === "S") $("menu").innerHTML = btn("Repair barn (500c, 20 wood)", "buy('barn')");
  else if (m === "A") $("menu").innerHTML = btn("Long watering can (200c, 10 wood)", "buy('can')");
  else if (m === "C") $("menu").innerHTML = btn("Soup +20 energy (15c)", "buy('soup')");
  else if (m === "K") $("menu").innerHTML = btn("Tonic, full energy (40c)", "buy('tonic')");
  else if (m === "L") say("Library note: Wren likes herbs, Oren fish, Vesna ore.");
  else if (m === "G") say("A neighbor's house. The door is shut.");
  else if (m === ">" || m === "<") {
    S.area = m === ">" ? "town" : "farm"; S.x = m === ">" ? 1 : 6; S.y = 4;
    say(m === ">" ? "You walk into town." : "Back on the farm.");
  }
  else if (m === "B") ship();
  else if (m === "T") { if (work(4)) { add("Wood", 2); say("Chopped 2 wood."); } }
  else if (m === "M") { if (work(5)) {
      if (Math.random() < 0.6) { add("Ore", 1); say("You broke loose some ore."); } else say("Only rubble."); } }
  else if (m === "W") { if (work(3)) {
      if (Math.random() < 0.55) { add("Fish", 1); say("You caught a fish."); } else say("It got away."); } }
  else if (m === "," && !S.got[g]) { S.got[g] = 1; add("Herb", 1); say("You picked a wild herb."); }
  else if (PEOPLE[m]) visit(m);
  if (S.time >= 1440) { sleep(true); return; }
  draw();
}
function ship(){
  var item, total = 0;
  for (item in S.bag) if (item !== "Wood") { total += S.bag[item] * PRICE[item]; delete S.bag[item]; }
  S.bin += total;
  say(total ? "Shipped goods worth " + total + "c. Paid tonight." : "Nothing to ship.");
}
function visit(id){
  var name = PEOPLE[id][0], item = PEOPLE[id][1];
  if (S.gifted[id] === S.day) say(name + ": See you tomorrow!");
  else if (!S.bag[item]) say(name + ": I could use some " + item.toLowerCase() + ".");
  else {
    S.bag[item]--; S.gifted[id] = S.day; S.love[id] = (S.love[id] || 0) + 1;
    if (S.love[id] % 5 === 0) { S.coins += 80; say(name + ": For a good friend. Here is 80c!"); }
    else say(name + ": Thank you! Friendship " + S.love[id] + ".");
  }
}
function buy(what){
  var wood = S.bag.Wood || 0;
  if (what === "soup") {
    if (S.coins < 15) say("Not enough coins.");
    else { S.coins -= 15; S.energy = Math.min(60, S.energy + 20); say("Warm soup."); }
  } else if (what === "tonic") {
    if (S.coins < 40) say("Not enough coins.");
    else { S.coins -= 40; S.energy = 60; say("You feel restored."); }
  } else if (S[what]) say("You already have that.");
  else {
    var coins = what === "can" ? 200 : 500, need = what === "can" ? 10 : 20;
    if (S.coins < coins || wood < need) say("You need " + coins + "c and " + need + " wood.");
    else { S.coins -= coins; S.bag.Wood = wood - need; S[what] = true;
      say(what === "can" ? "One pour now waters a whole row." : "The barn stands again!"); }
  }
  draw();
}
function sleep(late){
  var k, p, old = season(), rain;
  S.day++; rain = Math.random() < 0.2 && season() !== 3;
  for (k in S.plots) {
    p = S.plots[k];
    if (p.c >= 0 && p.wet) p.age++;
    if (season() !== old) p.c = -1;
    p.wet = rain;
  }
  S.coins += S.bin;
  say((late ? "You dozed off outdoors. " : "Good morning. ") + (S.bin ? "Shipping paid " + S.bin + "c. " : "") +
    (season() !== old ? SEASONS[season()] + " begins. " : "") + (rain ? "It rained." : ""));
  S.bin = 0; S.time = 360; S.energy = late ? 30 : 60; S.got = {}; S.area = "farm"; S.x = 2; S.y = 1;
  $("menu").innerHTML = ""; draw();
}
var SCREENS = ["title","main","game","pause","slots","bag","help","cloud","credits","look"];
var hasFarm = false, slot = 1, at = "title", from = "main", erase = 0;
function keyFor(n){ return n === 1 ? "kobo-valley-v2" : "kobo-valley-v2-" + n; }
function peek(n){
  try { var d = JSON.parse(window.localStorage.getItem(keyFor(n))); return valid(d) ? d : null; } catch (e) { return null; }
}
function show(id){
  var i;
  if (id === "help") from = at;
  at = id;
  for (i = 0; i < SCREENS.length; i++) $(SCREENS[i]).style.display = SCREENS[i] === id ? "block" : "none";
  $("cont").style.display = hasFarm ? "block" : "none";
  $("lookbtn").style.display = hasFarm ? "block" : "none";
  erase = 0; say("");
  if (id === "game") draw();
  if (id === "slots") drawSlots();
  if (id === "bag") drawBag();
  if (id === "look") drawLook();
  if (id === "cloud") $("cloudslot").innerHTML = "Using farm " + slot + ". Change it under Farms.";
  window.scrollTo(0, 0);
}
function back(){ show(from === "pause" ? "pause" : "main"); }
function pickSlot(n){
  var d = peek(n);
  slot = n; KEY = keyFor(n);
  try { window.localStorage.setItem("kobo-valley-slot", n); } catch (e) {}
  S = d || fresh(); hasFarm = true; $("menu").innerHTML = ""; show("game");
  if (!d) { save(); show("look"); say("Choose your look. Tap a button to change it."); }
}
function eraseSlot(n){
  if (erase !== n) { erase = n; say("Tap Erase again to delete farm " + n + "."); return; }
  try { window.localStorage.removeItem(keyFor(n)); } catch (e) {}
  if (n === slot) { hasFarm = false; S = fresh(); }
  show("slots"); say("Farm " + n + " erased.");
}
function drawSlots(){
  var html = "", n, d;
  for (n = 1; n <= 3; n++) {
    d = peek(n);
    html += '<div class="card">Farm ' + n + ": " + (d ? "day " + d.day + ", " + d.coins + "c<br>" : "empty<br>") +
      btn(d ? "Play" : "Start", "pickSlot(" + n + ")") + (d ? btn("Erase", "eraseSlot(" + n + ")") : "") + "</div>";
  }
  $("slotlist").innerHTML = html;
}
function drawBag(){
  var html = "", item;
  for (item in S.bag) if (S.bag[item]) html += '<div class="card">' + item + " x" + S.bag[item] + " (" + PRICE[item] + "c each)</div>";
  $("baglist").innerHTML = html || "<p>Your bag is empty.</p>";
}
function draw(){
  var html = "", x, y, m, p, a, item, bag = [], h;
  for (y = 0; y < MAPS[S.area].length; y++) {
    html += "<tr>";
    for (x = 0; x < 8; x++) {
      m = MAPS[S.area][y].charAt(x); p = S.area === "farm" ? S.plots[x + "," + y] : null; a = "";
      if (ART[m]) a = icon(m);
      if (m === "," && !S.got[S.area + x + "," + y]) a = icon("herb");
      if (p) a = icon(p.c < 0 ? "soil" : p.age >= CROPS[p.c].days ? "crop" + p.c : p.age ? "sprout" : "seed");
      if (x === S.x && y === S.y) a = icon("you");
      if ((p && p.c < 0 && !(x === S.x && y === S.y)) || m === "W" || m === "=") a = "";
      var ground = p ? (p.wet ? "wet" : "tilled") : m === "W" ? "water" : "=<>".indexOf(m) >= 0 ? "path" : m === "f" ? "dirt" : "grass";
      html += '<td class="' + ground + '" onclick="go(' + x + "," + y + ')">' + a + "</td>";
    }
    html += "</tr>";
  }
  $("field").innerHTML = html;
  for (item in S.bag) if (S.bag[item]) bag.push(item + " " + S.bag[item]);
  h = Math.floor(S.time / 60);
  $("stats").innerHTML = (S.name ? clean(S.name) + " | " : "") + SEASONS[season()] + " " + ((S.day - 1) % 14 + 1) + ", " + h + ":" + (S.time % 60 < 10 ? "0" : "") + S.time % 60 +
    " | " + S.coins + "c | Energy " + S.energy + "<br>Bag: " + (bag.join(", ") || "empty") + (S.barn ? " | Barn repaired" : "") +
    (save() ? "" : "<br>Saving is unavailable in this browser.");
}
$("creditlist").innerHTML = "<p>" + (window.CREDITS || ["credits.js did not load."]).join("</p><p>") + "</p>";
try { slot = Number(window.localStorage.getItem("kobo-valley-slot")) || 1; } catch (e) {}
KEY = keyFor(slot);
hasFarm = !!peek(slot);
S = load();
