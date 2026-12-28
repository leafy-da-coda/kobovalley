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

// original icons, drawn on a 20x20 grid
var ART = {
  T:'<path d="M10 1L3 13h14zM8 13h4v6H8z"/>',
  H:'<path d="M1 10L10 2l9 8h-3v9H4v-9z"/>',
  S:'<path d="M2 4h16l-2 5H4zM4 10h2v9H4zm10 0h2v9h-2zM4 13h12v2H4z"/>',
  B:'<path d="M2 7h16v11H2zM4 3h12v3H4z"/>',
  M:'<path d="M1 18L7 5l4 7 3-4 5 10z"/>',
  W:'<path d="M1 7q3-4 6 0t6 0 6 0v2q-3 4-6 0t-6 0-6 0zM1 14q3-4 6 0t6 0 6 0v2q-3 4-6 0t-6 0-6 0z"/>',
  N:'<circle cx="10" cy="6" r="4"/><path d="M4 19l3-9h6l3 9z"/>',
  herb:'<path d="M9 19V9Q3 9 3 3q7 0 7 6 0-6 7-6 0 6-6 6v10z"/>',
  soil:'<path d="M2 5h16v2H2zm0 5h16v2H2zm0 5h16v2H2z"/>',
  seed:'<circle cx="10" cy="13" r="3"/>',
  ripe:'<circle cx="10" cy="12" r="7"/><path d="M9 1h2v5H9z"/>',
  '>':'<path d="M2 8h9V3l8 7-8 7v-5H2z"/>',
  '<':'<path d="M18 8H9V3l-8 7 8 7v-5h9z"/>',
  '=':'<circle cx="5" cy="10" r="1"/><circle cx="15" cy="10" r="1"/>',
  you:'<circle cx="10" cy="10" r="8" fill="none" stroke="#000" stroke-width="3"/><circle cx="10" cy="10" r="3"/>'
};
function sign(t){ return '<path d="M1 8L10 1l9 7v11H1z" fill="none" stroke="#000" stroke-width="2"/><text x="10" y="17" text-anchor="middle" font-size="10">' + t + '</text>'; }
ART.L = sign("L"); ART.K = sign("K"); ART.C = sign("C"); ART.A = sign("A"); ART.G = sign("G"); ART.S = sign("S");
ART.O = ART.V = ART.N;
function icon(k){ return '<svg viewBox="0 0 20 20" width="30" height="30">' + ART[k] + '</svg>'; }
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
function go(x, y){
  var m = MAPS[S.area][y].charAt(x), k = x + "," + y, g = S.area + k;
  S.x = x; S.y = y; S.time += 10; $("menu").innerHTML = ""; say("&nbsp;");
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
function toggleCredits(){ var el = $("credits"); el.style.display = el.style.display === "block" ? "none" : "block"; }
function resetGame(){
  if (!sure) { sure = true; $("reset").innerHTML = "Tap again to erase farm"; return; }
  S = fresh(); $("menu").innerHTML = ""; say("A new farm."); draw();
}
function draw(){
  var html = "", x, y, m, p, a, item, bag = [], h;
  sure = false; $("reset").innerHTML = "New farm";
  for (y = 0; y < MAPS[S.area].length; y++) {
    html += "<tr>";
    for (x = 0; x < 8; x++) {
      m = MAPS[S.area][y].charAt(x); p = S.area === "farm" ? S.plots[x + "," + y] : null; a = "";
      if (ART[m]) a = icon(m);
      if (m === "," && !S.got[S.area + x + "," + y]) a = icon("herb");
      if (p) a = icon(p.c < 0 ? "soil" : p.age >= CROPS[p.c].days ? "ripe" : p.age ? "herb" : "seed");
      if (x === S.x && y === S.y) a = icon("you");
      html += '<td class="' + (p && p.wet ? "wet" : m === "f" ? "plot" : "") + '" onclick="go(' + x + "," + y + ')">' + a + "</td>";
    }
    html += "</tr>";
  }
  $("field").innerHTML = html;
  for (item in S.bag) if (S.bag[item]) bag.push(item + " " + S.bag[item]);
  h = Math.floor(S.time / 60);
  $("stats").innerHTML = SEASONS[season()] + " " + ((S.day - 1) % 14 + 1) + ", " + h + ":" + (S.time % 60 < 10 ? "0" : "") + S.time % 60 +
    " | " + S.coins + "c | Energy " + S.energy + "<br>Bag: " + (bag.join(", ") || "empty") + (S.barn ? " | Barn repaired" : "") +
    (save() ? "" : "<br>Saving is unavailable in this browser.");
}
$("credits").innerHTML = "<p>" + (window.CREDITS || ["credits.js did not load."]).join("</p><p>") + "</p>";
S = load();
say("Tap a square to walk there and use it.");
draw();
