// Draws a shared crawl or pub golf game. The id in the link is looked up with
// public_share(), which only returns what its owner has made shareable.
(function () {
  var API = "https://djofocvhghgivnxybzki.supabase.co/rest/v1/rpc/public_share";
  var KEY = "sb_publishable_xuabdNAcxjXxRkaK4_mAtA_-bxHrSS8"; // the public key, safe in a web page
  var kind = document.body.dataset.kind;
  var id = new URLSearchParams(location.search).get("id") || "";
  var $ = function (s) { return document.getElementById(s); };
  var add = function (parent, tag, text, cls) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    parent.appendChild(e);
    return e;
  };
  if (/android/i.test(navigator.userAgent)) {
    $("get").hidden = true;
    $("open").hidden = true;
    $("getnote").textContent = "Tipple is only on iPhone for now.";
  }

  function fail(title, text) {
    $("title").textContent = title;
    $("about").textContent = text;
    $("open").hidden = true;
  }
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return fail("This link looks incomplete", "Ask whoever sent it to share it again.");
  }
  $("open").href = "tippleapp://" + kind + "/" + id;

  fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY },
    body: JSON.stringify({ p_kind: kind, p_id: id }),
  })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      if (d) draw(d);
      else if (kind === "golf") fail("This game isn't available", "It may have been deleted by the host.");
      else fail("This crawl isn't available", "It may be private, or its owner may have deleted it.");
    })
    .catch(function () { fail("Couldn't load this", "Check your signal and refresh the page."); });

  function km(a, b) {
    var r = Math.PI / 180, x = Math.sin(((b.lat - a.lat) * r) / 2), y = Math.sin(((b.lng - a.lng) * r) / 2);
    return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y));
  }
  function mapsLink(s) {
    var q = s.lat != null && s.lng != null ? s.venue + " " + s.lat + "," + s.lng : s.venue;
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
  }

  function draw(d) {
    var golf = kind === "golf", stops = d.stops || [];
    var title = d.title || (golf ? "Pub golf" : "Pub crawl");
    $("title").textContent = title;
    document.title = title + " on Tipple";
    if (d.by) { $("by").textContent = (golf ? "Hosted by " : "by ") + d.by; $("by").hidden = false; }
    $("about").textContent = d.description || "";
    $("about").hidden = !d.description;

    var pills = $("pills");
    if (d.event_at) {
      add(pills, "span", new Date(d.event_at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }));
    }
    if (stops.length) add(pills, "span", stops.length + (golf ? (stops.length === 1 ? " hole" : " holes") : (stops.length === 1 ? " stop" : " stops")));
    var placed = stops.filter(function (s) { return s.lat != null && s.lng != null; });
    var far = 0;
    for (var i = 1; i < placed.length; i++) far += km(placed[i - 1], placed[i]);
    if (far >= 0.1) add(pills, "span", far.toFixed(1) + " km");
    if (golf && d.status !== "finished") add(pills, "span", "Code " + d.code);
    if (golf && d.status === "playing") add(pills, "span", "Playing now");
    if (golf && d.status === "finished") {
      add(pills, "span", "Finished");
      $("open").textContent = "Open in Tipple";
    }

    if (d.locked) {
      $("lock").textContent = "This game has a password, so the course is hidden here. Ask the host for it.";
      $("lock").hidden = false;
    }
    if (!stops.length) return;
    $("route").hidden = false;
    stops.forEach(function (s, n) {
      var li = add($("stops"), "li", null, "mat");
      add(li, "span", n + 1, "num");
      var box = add(li, "div");
      add(box, "b", s.venue);
      var bits = [];
      if (s.try) bits.push((golf ? "" : "Try: ") + s.try + (golf && s.alt ? " or " + s.alt : ""));
      if (golf && s.par) bits.push("Par " + s.par);
      if (bits.length) add(box, "small", bits.join(" · "));
      var a = add(li, "a", "Map");
      a.href = mapsLink(s);
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Map for " + s.venue);
    });

    if (placed.length && window.L) {
      $("map").hidden = false;
      var pts = placed.map(function (s) { return [s.lat, s.lng]; });
      var map = L.map("map", { scrollWheelZoom: false }).fitBounds(pts, { padding: [34, 34], maxZoom: 16 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      L.polyline(pts, { color: "#221B14", weight: 3, dashArray: "6 7" }).addTo(map);
      stops.forEach(function (s, n) {
        if (s.lat == null || s.lng == null) return;
        L.marker([s.lat, s.lng], { title: s.venue, icon: L.divIcon({ className: "", iconSize: [28, 28], html: '<div class="pin">' + (n + 1) + "</div>" }) }).addTo(map);
      });
    }
  }
})();
