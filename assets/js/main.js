/* VIP Transfer Sofia - small vanilla JS: mobile menu, sticky header, slider, car gallery, card photo slider, scroll reveal, booking form */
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

  /* ---- Home slider (arrows + bullets, no autoplay, like the original) ---- */
  var slider = document.querySelector(".slider");
  if (slider) {
    var slides = slider.querySelectorAll(".slide");
    var bulletBox = slider.querySelector(".slider-bullets");
    var current = 0;
    var bullets = [];
    slides.forEach(function (_, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Slide " + (i + 1));
      b.addEventListener("click", function () { show(i); });
      bulletBox.appendChild(b);
      bullets.push(b);
    });
    var show = function (n) {
      current = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle("is-active", i === current); });
      bullets.forEach(function (b, i) { b.setAttribute("aria-current", i === current); });
    };
    slider.querySelector(".prev").addEventListener("click", function () { show(current - 1); });
    slider.querySelector(".next").addEventListener("click", function () { show(current + 1); });
    // Swipe on touch screens
    var startX = null;
    slider.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });
    show(0);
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
    var go = function (i) {
      loadAll();
      i = (i + imgs.length) % imgs.length;
      mark(i);
      slideTo(i * track.clientWidth);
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
    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        if (track.style.scrollSnapType === "none") return; // our own animation is running
        var i = Math.round(track.scrollLeft / track.clientWidth);
        if (i !== current && i >= 0 && i < imgs.length) { loadAll(); mark(i); }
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
  });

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
