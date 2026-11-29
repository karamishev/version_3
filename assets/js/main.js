/* VIP Transfer Sofia - small vanilla JS: mobile menu, sticky header, home slideshow, car gallery, card photo slider, scroll reveal, booking form */
(function () {
  "use strict";

  /* ---- Mobile menu ---- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open);
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }
  // Submenu buttons (Transfers / Services): click to open on touch and mobile
  document.querySelectorAll(".main-menu button[aria-haspopup]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sub = btn.nextElementSibling;
      var open = sub.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
    });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".sub-menu.is-open").forEach(function (s) { s.classList.remove("is-open"); });
      if (nav) nav.classList.remove("is-open");
      if (toggle) { toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Open menu"); }
    }
  });

  /* ---- Sticky header: the top bar folds away and the bar turns solid as soon as the page scrolls ---- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-fixed", window.scrollY > 24); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---- C35: home slideshow (Georgi's idea). Slides 2+ load after the page has loaded; then the photo changes
          every 6.5 seconds. It pauses while the mouse is over the top of the page or the tab is hidden, and never
          moves by itself for visitors who turn off animations. The dots change the photo at any time. ---- */
  var heroBox = document.querySelector(".hero-slides");
  var heroDots = document.querySelector(".hero-dots");
  var heroSlides = heroBox ? heroBox.querySelectorAll(".hero-slide") : [];
  if (heroSlides.length > 1 && heroDots) {
    var heroIndex = 0, heroTimer = null, heroPaused = false, heroLoaded = false;
    var heroReduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var loadSlides = function () {
      if (heroLoaded) return;
      heroLoaded = true;
      heroBox.querySelectorAll("[data-srcset]").forEach(function (el) { el.setAttribute("srcset", el.getAttribute("data-srcset")); el.removeAttribute("data-srcset"); });
      heroBox.querySelectorAll("img[data-src]").forEach(function (el) { el.setAttribute("src", el.getAttribute("data-src")); el.removeAttribute("data-src"); });
    };
    var heroButtons = [];
    var heroShow = function (n, quiet) {
      if (!quiet) loadSlides();
      heroIndex = (n + heroSlides.length) % heroSlides.length;
      heroSlides.forEach(function (sl, i) { sl.classList.toggle("is-active", i === heroIndex); });
      heroButtons.forEach(function (bt, i) { bt.setAttribute("aria-current", i === heroIndex ? "true" : "false"); });
    };
    var tick = function () {
      if (heroPaused || document.hidden) return;
      var next = heroSlides[(heroIndex + 1) % heroSlides.length].querySelector("img");
      if (next && next.complete && next.naturalWidth) heroShow(heroIndex + 1);
    };
    var restart = function () { if (heroReduce) return; clearInterval(heroTimer); heroTimer = setInterval(tick, 6500); };
    heroSlides.forEach(function (_, i) {
      var bt = document.createElement("button");
      bt.type = "button";
      bt.setAttribute("aria-label", "Show photo " + (i + 1) + " of " + heroSlides.length);
      bt.addEventListener("click", function () { heroShow(i); restart(); });
      heroDots.appendChild(bt);
      heroButtons.push(bt);
    });
    var heroSection = document.querySelector(".hero");
    heroSection.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") heroPaused = true; });
    heroSection.addEventListener("pointerleave", function () { heroPaused = false; });
    // swipe on touch screens
    var heroX = null;
    heroSection.addEventListener("touchstart", function (e) { heroX = e.touches[0].clientX; }, { passive: true });
    heroSection.addEventListener("touchend", function (e) {
      if (heroX === null) return;
      var dx = e.changedTouches[0].clientX - heroX;
      if (Math.abs(dx) > 50) { heroShow(heroIndex + (dx < 0 ? 1 : -1)); restart(); }
      heroX = null;
    });
    var startHero = function () { setTimeout(function () { loadSlides(); restart(); }, 1200); };
    if (document.readyState === "complete") startHero(); else window.addEventListener("load", startHero);
    heroShow(0, true);
  }

  /* ---- Car gallery (thumbnails switch the large photo) ---- */
  var gallery = document.querySelector(".gallery");
  if (gallery) {
    var photos = gallery.querySelectorAll(".gallery-main img");
    var thumbs = gallery.querySelectorAll(".gallery-thumbs button");
    thumbs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        photos.forEach(function (p, j) { p.classList.toggle("is-active", i === j); });
        thumbs.forEach(function (b, j) { b.setAttribute("aria-current", i === j); });
      });
    });
  }

  /* ---- C33: photo slider on the car cards (Georgi's idea). Photo 2 loads when the card is near the screen,
          the rest on the first hover, touch or keyboard focus, so the page stays fast. ---- */
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var autoSliders = []; // C38: cards with data-autoplay (Fleet page), run by the code after this block
  document.querySelectorAll(".car-slider").forEach(function (box) {
    var track = box.querySelector(".car-slides");
    var imgs = track ? track.querySelectorAll("img") : [];
    if (imgs.length < 2) return;
    var load = function (img) { if (img && img.getAttribute("data-src")) { img.src = img.getAttribute("data-src"); img.removeAttribute("data-src"); } };
    var loadAll = function () { imgs.forEach(load); };
    var dotsBox = box.querySelector(".car-slider-dots");
    var dots = [];
    var current = 0;
    var mark = function (i) { current = i; dots.forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); }); };
    // Slide with our own short animation (snap is paused while it runs), so the arrows work the same in every browser
    var anim = 0;
    var slideTo = function (x) {
      var from = track.scrollLeft, dist = x - from, t0 = null, id = ++anim, dur = 450;
      // snap back on first, then set the final position, so the browser remembers this photo as the current one
      var finish = function () { if (id !== anim) return; track.style.scrollSnapType = ""; track.scrollLeft = x; };
      if (reduceMotion || !dist) { finish(); return; }
      track.style.scrollSnapType = "none";
      var step = function (now) {
        if (id !== anim) return;
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        track.scrollLeft = from + dist * (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
        if (p < 1) requestAnimationFrame(step); else finish();
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 150); // safety net if the browser pauses animation frames
    };
    // Card widths are often fractional (e.g. 360.66 px). Round UP, so any sub-pixel rest falls on the right edge,
    // where CSS clips 1 px (.car-slides clip-path): no hair-thin line of the neighbouring photo.
    var slideX = function (i) { return Math.ceil(i * track.getBoundingClientRect().width); };
    var go = function (i) {
      loadAll();
      i = (i + imgs.length) % imgs.length;
      mark(i);
      slideTo(slideX(i));
    };
    imgs.forEach(function (_, i) {
      var d = document.createElement("button");
      d.type = "button";
      d.tabIndex = -1;
      d.setAttribute("aria-label", "Photo " + (i + 1));
      d.addEventListener("click", function () { go(i); });
      dotsBox.appendChild(d);
      dots.push(d);
    });
    box.querySelector(".car-slider-prev").addEventListener("click", function () { go(current - 1); });
    box.querySelector(".car-slider-next").addEventListener("click", function () { go(current + 1); });
    var auto = { box: box, stopped: false, changes: 0, count: imgs.length, busy: false };
    var stopAuto = function () { auto.stopped = true; };
    box.querySelector(".car-slider-prev").addEventListener("click", stopAuto);
    box.querySelector(".car-slider-next").addEventListener("click", stopAuto);
    dots.forEach(function (d) { d.addEventListener("click", stopAuto); });
    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        if (track.style.scrollSnapType === "none") return; // our own animation is running
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (auto.busy) return; // our own automatic change
        if (i !== current && i >= 0 && i < imgs.length) { loadAll(); mark(i); stopAuto(); } // the visitor swiped
      });
    }, { passive: true });
    ["pointerenter", "touchstart", "focusin"].forEach(function (ev) { box.addEventListener(ev, loadAll, { once: true, passive: true }); });
    if ("IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { load(imgs[1]); near.disconnect(); }
      }, { rootMargin: "300px 0px" });
      near.observe(box);
    } else {
      loadAll();
    }
    box.classList.add("is-ready");
    mark(0);
    if (!box.hasAttribute("data-autoplay")) return;
    // Automatic change: the next photo fades in over the current one (and settles from 4% bigger to normal size),
    // then the slider jumps to it underneath and the fading copy is removed. Never shows a photo that isn't loaded.
    auto.isLoaded = function (i) { var im = imgs[i]; return !im.getAttribute("data-src") && im.complete && im.naturalWidth > 0; };
    auto.preload = function (i) { load(imgs[i % imgs.length]); };
    auto.next = function () {
      var i = (current + 1) % imgs.length;
      if (auto.busy || !auto.isLoaded(i)) { auto.preload(i); return; }
      auto.busy = true;
      var thumb = box.querySelector(".car-thumb");
      var layer = document.createElement("img");
      layer.className = "car-fade"; layer.alt = ""; layer.src = imgs[i].currentSrc || imgs[i].src;
      thumb.appendChild(layer);
      layer.getBoundingClientRect(); // start the transition from the hidden state
      layer.classList.add("is-in");
      setTimeout(function () {
        track.style.scrollSnapType = ""; track.scrollLeft = slideX(i); // same order as slideTo (C33)
        mark(i);
        auto.changes++;
        if (auto.changes >= 2 * auto.count) auto.stopped = true; // two rounds, ends on the first photo
        auto.preload(i + 1);
        requestAnimationFrame(function () { requestAnimationFrame(function () { layer.remove(); auto.busy = false; }); });
      }, 1500);
    };
    autoSliders.push(auto);
  });

  /* ---- C38: Fleet cards change photo by themselves. The cards of one row change together, left to right
          0.25 s apart, then rest. First change 4 s after the row appears, then every 6 s. Pauses while the mouse is
          over the row, while the row is off screen or the tab is hidden; a card stops for good when the visitor uses its
          arrows, dots or swipes, and after two rounds. No automatic change with "reduce motion". ---- */
  if (!reduceMotion && autoSliders.length && "IntersectionObserver" in window) {
    var rows = [];
    autoSliders.forEach(function (a) {
      var grid = a.box.closest(".car-grid");
      var row = rows.filter(function (r) { return r.grid === grid; })[0];
      if (!row) { row = { grid: grid, items: [], visible: false, hover: false, timer: 0, started: false }; rows.push(row); }
      row.items.push(a);
    });
    rows.forEach(function (row) {
      var tick = function () {
        var live = row.items.filter(function (a) { return !a.stopped; });
        if (!live.length) return; // every card has finished
        if (row.visible && !row.hover && !document.hidden) {
          live.forEach(function (a, k) { setTimeout(function () { if (!a.stopped && !row.hover) a.next(); }, k * 250); });
        }
        row.timer = setTimeout(tick, 6000);
      };
      row.grid.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") row.hover = true; });
      row.grid.addEventListener("pointerleave", function () { row.hover = false; });
      new IntersectionObserver(function (entries) {
        row.visible = entries[0].isIntersecting;
        if (row.visible && !row.started) {
          row.started = true;
          row.items.forEach(function (a) { a.preload(1); });
          row.timer = setTimeout(tick, 4800); // the fade-in of the cards takes about 0.8 s, then 4 s to look
        }
      }, { threshold: 0.35 }).observe(row.grid);
    });
  }

  /* ---- Scroll reveal (C34, Georgi's idea): titles, text, buttons and cards fade in and slide up one after another
          as they come into view. Items that appear together are staggered by 0.1s (max 0.6s). Each item animates once,
          then the helper classes are removed so hover effects keep their own speed. ---- */
  // Keep these two lists in sync with the "C34" block in style.css (it hides the same items from the first paint)
  var SPLIT = [".section-title", ".hero-text", ".page-title .container", ".page-text", ".car-detail-info", ".stunning-text",
               ".band-parallax .col-3-5", ".about-band .col-3-5", ".booking-head", ".contact-grid > div"];
  var EACH = [".trust-grid > div", ".features .col-4", ".contact-band .col-4", ".page-nav-inner > a", ".stunning-button"];
  SPLIT.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (box) {
      box.classList.remove("reveal");
      Array.prototype.forEach.call(box.children, function (el) { el.classList.add("reveal"); });
    });
  });
  EACH.forEach(function (sel) { document.querySelectorAll(sel).forEach(function (el) { el.classList.add("reveal"); }); });
  // a revealed item inside another revealed item would animate twice: the inner one simply follows its parent
  document.querySelectorAll(".reveal .reveal").forEach(function (el) { el.classList.remove("reveal"); el.classList.add("is-shown"); });

  var revealItems = document.querySelectorAll(".reveal");
  var done = function (el) { el.classList.add("is-shown"); el.classList.remove("reveal", "in-view"); el.style.transitionDelay = ""; };
  var showItem = function (el, delay) {
    el.style.transitionDelay = delay ? delay + "s" : "";
    el.classList.add("in-view");
    setTimeout(function () { done(el); }, (delay + 0.9) * 1000);
  };
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      batch.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
      batch.forEach(function (el, i) { io.unobserve(el); showItem(el, Math.min(i, 6) * 0.1); });
    }, { rootMargin: "0px 0px -2% 0px", threshold: 0.01 });
    revealItems.forEach(function (el) { io.observe(el); });
  } else {
    revealItems.forEach(done);
  }
  window.vipReady = true; // the safety timer in each page's <head> shows everything if this script never runs

  /* ---- Booking form (book.html): sends to Web3Forms and shows the result without leaving the page.
          Without JavaScript the form still posts normally and Web3Forms shows its own thank-you page. ---- */
  var bookingForm = document.getElementById("booking-form");
  if (bookingForm && window.fetch) {
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var dateField = bookingForm.querySelector('input[type="date"]');
    var now = new Date();
    if (dateField) dateField.min = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());

    // "Book Now" on a car page links to book.html?vehicle=e-class (or v-class, s-class) and preselects that car
    if (window.URLSearchParams) {
      var vehicleKey = (new URLSearchParams(window.location.search).get("vehicle") || "").replace(/[^a-z0-9-]/gi, "");
      var vehicleOption = vehicleKey && bookingForm.querySelector('option[data-key="' + vehicleKey + '"]');
      if (vehicleOption) vehicleOption.selected = true;
    }

    var submitBtn = bookingForm.querySelector('button[type="submit"]');
    var submitLabel = submitBtn.textContent;
    var msgOk = bookingForm.querySelector(".form-msg.is-success");
    var msgErr = bookingForm.querySelector(".form-msg.is-error");
    var showMsg = function (el) {
      msgOk.hidden = el !== msgOk;
      msgErr.hidden = el !== msgErr;
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };

    bookingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      // Collect fields in page order, so the email reads like the form
      var data = {};
      Array.prototype.forEach.call(bookingForm.elements, function (el) {
        if (!el.name || el.disabled || el.type === "submit") return;
        if (el.type === "checkbox") {
          if (el.hasAttribute("data-yesno")) data[el.name] = el.checked ? "Yes" : "No"; // seat options always say Yes or No
          else if (el.checked) data[el.name] = el.value;                               // spam trap
          return;
        }
        data[el.name] = el.value.trim();
      });
      // Easier-to-read date in the email, e.g. "Sunday, 15 November 2026"
      if (dateField && dateField.value) {
        var p = dateField.value.split("-");
        try {
          data[dateField.name] = new Date(Date.UTC(+p[0], p[1] - 1, +p[2]))
            .toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
        } catch (err) { /* keep the raw yyyy-mm-dd value */ }
      }
      if (data.access_key === "YOUR_ACCESS_KEY_HERE") console.warn("Booking form: put the Web3Forms access key in book.html");

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
      showMsg(null);

      fetch(bookingForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (json) {
            if (!res.ok || json.success === false) throw new Error(json.message || "HTTP " + res.status);
          });
        })
        .then(function () { bookingForm.reset(); showMsg(msgOk); })
        .catch(function (err) { console.error("Booking form:", err); showMsg(msgErr); })
        .then(function () { submitBtn.disabled = false; submitBtn.textContent = submitLabel; });
    });
  }
})();
