function rpc(name, body, done){
  if (!SUPABASE_URL || !SUPABASE_KEY) { say("Add your Supabase details to config.js."); return; }
  var x = new XMLHttpRequest();
  x.open("POST", SUPABASE_URL + "/rest/v1/rpc/" + name);
  x.setRequestHeader("apikey", SUPABASE_KEY);
  if (SUPABASE_KEY.indexOf("ey") === 0) x.setRequestHeader("Authorization", "Bearer " + SUPABASE_KEY);
  x.setRequestHeader("Content-Type", "application/json");
  x.onreadystatechange = function(){
    if (x.readyState !== 4) return;
    if (x.status < 200 || x.status > 299) { say("Cloud error " + x.status + "."); return; }
    var out = null;
    try { out = x.responseText ? JSON.parse(x.responseText) : null; }
    catch (e) { say("Unreadable cloud reply."); return; }
    done(out);
  };
  say("Contacting cloud...");
  x.send(JSON.stringify(body));
}
function cloudSave(){
  if (!hasFarm) { say("Start a farm first."); return; }
  function put(code){
    $("code").value = code; $("code").onchange();
    rpc("save_farm", {p_code:code, p_data:S}, function(){ say("Saved. Write down your farm code."); });
  }
  if ($("code").value) put($("code").value); else rpc("new_code", {}, put);
}
function cloudLoad(){
  if (peek(slot) && !erase) { erase = 1; say("This replaces farm " + slot + ". Tap Load again."); return; }
  erase = 0;
  if (!$("code").value) { say("Enter your farm code first."); return; }
  rpc("load_farm", {p_code:$("code").value}, function(d){
    if (!valid(d)) { say("No farm found for that code."); return; }
    S = d; hasFarm = true; $("menu").innerHTML = ""; show("game"); say("Farm loaded.");
  });
}
try { $("code").value = window.localStorage.getItem("kobo-valley-code") || ""; } catch (e) {}
$("code").onchange = function(){ try { window.localStorage.setItem("kobo-valley-code", this.value); } catch (e) {} };
