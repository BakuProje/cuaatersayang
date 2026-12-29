(function () {
  "use strict";

  const THEME_KEY = "cuaatersayang_theme_v1";
  const content = window.LETTER_CONTENT;

  const htmlEl = document.documentElement;
  const introStage = document.getElementById("intro-stage");
  const introVideoBg = document.getElementById("intro-video-bg");
  const introVideo = document.getElementById("intro-video");
  const introSoundBtn = document.getElementById("intro-sound-btn");
  const envelopeStage = document.getElementById("envelope-stage");
  const envelopeTrigger = document.getElementById("envelope-trigger");
  const openTextTrigger = document.getElementById("open-text-trigger");
  const letterExperience = document.getElementById("letter-experience");
  const progressBar = document.getElementById("read-progress-bar");
  const themeToggleBtn = document.getElementById("theme-toggle");
  const iconMoon = document.getElementById("theme-icon-moon");
  const iconSun = document.getElementById("theme-icon-sun");
  const bgmAudio = document.getElementById("bgm-audio");

  const zoomModal = document.getElementById("photo-zoom-modal");
  const zoomBackdrop = document.getElementById("photo-zoom-backdrop");
  const zoomCloseBtn = document.getElementById("photo-zoom-close");
  const zoomScaleBtn = document.getElementById("photo-zoom-scale-btn");
  const zoomStage = document.getElementById("photo-zoom-stage");
  const zoomImg = document.getElementById("photo-zoom-img");
  const zoomVideo = document.getElementById("photo-zoom-video");

  const videoEls = [];
  let isTransitioning = false;
  let introFinished = false;
  let mediaCounter = 0;
  let currentTrackIdx = 0;
  let audioStarted = false;
  let lastFocusedEl = null;

  function renderParagraph(item, isFirstInSection) {
    const p = document.createElement("p");
    p.textContent = item.text;
    if (item.strong) p.classList.add("para-emphasis");
    if (isFirstInSection) p.classList.add("drop-cap-first");
    return p;
  }

  function renderQuote(item) {
    const bq = document.createElement("blockquote");
    bq.className = "novel-quote";
    bq.textContent = item.text;
    return bq;
  }

  function applyAspectClass(fig, width, height) {
    if (width > 0 && height > 0 && width > height) {
      fig.classList.add("is-landscape");
      const group = fig.closest(".flow-group");
      if (group) group.classList.add("has-landscape");
    }
  }

  function setPhotoZoomScale(zoomed) {
    zoomStage.classList.toggle("is-zoomed", zoomed);
    zoomScaleBtn.classList.toggle("is-zoomed", zoomed);
  }

  function openPhotoZoom(src, alt) {
    lastFocusedEl = document.activeElement;
    zoomVideo.pause();
    zoomVideo.removeAttribute("src");
    zoomVideo.hidden = true;

    zoomImg.src = src;
    zoomImg.alt = alt || "Foto kenangan";
    zoomImg.hidden = false;
    zoomScaleBtn.hidden = false;
    setPhotoZoomScale(false);

    zoomModal.hidden = false;
    document.body.style.overflow = "hidden";
    zoomCloseBtn.focus();
  }

  function openVideoZoom(src) {
    lastFocusedEl = document.activeElement;
    zoomImg.hidden = true;
    zoomImg.src = "";
    zoomScaleBtn.hidden = true;
    setPhotoZoomScale(false);

    zoomVideo.src = src;
    zoomVideo.muted = true;
    zoomVideo.loop = true;
    zoomVideo.hidden = false;
    zoomVideo.play().catch(() => {});

    zoomModal.hidden = false;
    document.body.style.overflow = "hidden";
    zoomCloseBtn.focus();
  }

  function closePhotoZoom() {
    zoomModal.hidden = true;
    setPhotoZoomScale(false);
    zoomImg.src = "";
    zoomImg.hidden = true;
    zoomVideo.pause();
    zoomVideo.removeAttribute("src");
    zoomVideo.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  zoomBackdrop.addEventListener("click", closePhotoZoom);
  zoomCloseBtn.addEventListener("click", closePhotoZoom);
  zoomScaleBtn.addEventListener("click", () => {
    setPhotoZoomScale(!zoomStage.classList.contains("is-zoomed"));
  });
  zoomImg.addEventListener("click", () => {
    setPhotoZoomScale(!zoomStage.classList.contains("is-zoomed"));
  });

  function createMediaCard(item) {
    const fig = document.createElement("figure");
    const sideClass = mediaCounter % 2 === 0 ? "side-right" : "side-left";
    mediaCounter++;
    fig.className = `side-media ${sideClass}`;

    const frame = document.createElement("div");
    frame.className = "compact-photo-frame";

    if (item.type === "video") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-zoom-trigger";
      btn.setAttribute("aria-label", "Perbesar video kenangan");

      const video = document.createElement("video");
      video.src = item.src;
      video.autoplay = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "auto";
      video.addEventListener("loadedmetadata", () => {
        applyAspectClass(fig, video.videoWidth, video.videoHeight);
      });

      btn.appendChild(video);
      btn.addEventListener("click", () => {
        openVideoZoom(item.src);
      });
      frame.appendChild(btn);
      videoEls.push(video);
    } else {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-zoom-trigger";
      btn.setAttribute("aria-label", `Perbesar ${item.alt || "foto kenangan"}`);

      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.alt || "Foto kenangan";
      img.loading = "lazy";
      if (img.complete) {
        applyAspectClass(fig, img.naturalWidth, img.naturalHeight);
      } else {
        img.addEventListener("load", () => {
          applyAspectClass(fig, img.naturalWidth, img.naturalHeight);
        });
      }
      btn.appendChild(img);
      btn.addEventListener("click", () => {
        openPhotoZoom(item.src, item.alt);
      });
      frame.appendChild(btn);
    }

    fig.appendChild(frame);
    return fig;
  }

  /**
   * Memasangkan setiap foto/video secara berdampingan (kiri/kanan)
   * dengan paragraf sebelumnya (atau berikutnya) agar teks dan foto
   * tampil bersebelahan dan enak dibaca tanpa deskripsi tambahan.
   */
  function renderBlocks(container, blocks, useDropCap) {
    container.innerHTML = "";
    let usedDropCap = !useDropCap;

    let i = 0;
    while (i < blocks.length) {
      const curr = blocks[i];

      if (curr.type === "quote") {
        container.appendChild(renderQuote(curr));
        i += 1;
        continue;
      }

      if (curr.type === "p") {
        const next = blocks[i + 1];
        if (next && (next.type === "photo" || next.type === "video")) {
          const group = document.createElement("div");
          group.className = "flow-group";
          group.appendChild(createMediaCard(next));
          group.appendChild(renderParagraph(curr, !usedDropCap));
          usedDropCap = true;

          const afterNext = blocks[i + 2];
          const afterTwo = blocks[i + 3];
          if (afterNext && afterNext.type === "p" && (!afterTwo || afterTwo.type === "p")) {
            group.appendChild(renderParagraph(afterNext, false));
            i += 3;
          } else {
            i += 2;
          }

          container.appendChild(group);
          continue;
        }

        const prose = document.createElement("div");
        prose.className = "chapter-prose";
        while (i < blocks.length && blocks[i].type === "p") {
          const upcoming = blocks[i + 1];
          if (upcoming && (upcoming.type === "photo" || upcoming.type === "video")) {
            break;
          }
          prose.appendChild(renderParagraph(blocks[i], !usedDropCap));
          usedDropCap = true;
          i++;
        }
        if (prose.childNodes.length > 0) {
          container.appendChild(prose);
        } else {
          continue;
        }
      } else {
        const group = document.createElement("div");
        group.className = "flow-group";
        group.appendChild(createMediaCard(curr));
        if (blocks[i + 1] && blocks[i + 1].type === "p") {
          group.appendChild(renderParagraph(blocks[i + 1], !usedDropCap));
          usedDropCap = true;
          i += 2;
        } else {
          i += 1;
        }
        container.appendChild(group);
      }
    }
  }

  function updateTrackDisplay() {
    const playlist = content.audioPlaylist || [];
    const track = playlist[currentTrackIdx];
    if (track) {
      document.getElementById("header-music").textContent = track.label;
    }
  }

  function renderLetter() {
    document.getElementById("envelope-script-text").textContent = content.envelope.scriptTitle;
    document.getElementById("envelope-prompt-text").textContent = content.envelope.prompt;
    document.getElementById("header-brand").textContent = content.headerTitle;
    updateTrackDisplay();
    document.getElementById("salutation").textContent = content.salutation;
    document.getElementById("closing-signature").textContent = content.closingSignature;
    document.getElementById("closing-footnote").textContent = `${content.closingFootnote} \u{1F90D}`;

    const playlist = content.audioPlaylist || [];
    if (bgmAudio && playlist.length > 0) {
      bgmAudio.loop = false;
      bgmAudio.src = playlist[0].src;
    }

    videoEls.length = 0;
    mediaCounter = 0;

    const introEl = document.getElementById("intro-paragraphs");
    renderBlocks(introEl, content.introBlocks, true);

    const chaptersEl = document.getElementById("chapters-container");
    chaptersEl.innerHTML = "";

    content.sections.forEach((sec) => {
      const sectionEl = document.createElement("section");
      sectionEl.id = `sec-${sec.id}`;
      sectionEl.className = "letter-chapter";

      const header = document.createElement("header");
      header.className = "chapter-header";

      const h2 = document.createElement("h2");
      h2.className = "chapter-heading";
      h2.textContent = sec.heading;
      header.appendChild(h2);

      const ornament = document.createElement("div");
      ornament.className = "chapter-ornament";
      ornament.setAttribute("aria-hidden", "true");
      ornament.textContent = "* * *";
      header.appendChild(ornament);

      sectionEl.appendChild(header);

      const bodyWrap = document.createElement("div");
      renderBlocks(bodyWrap, sec.blocks, true);
      sectionEl.appendChild(bodyWrap);

      chaptersEl.appendChild(sectionEl);
    });
  }

  function playTrackAt(index) {
    const playlist = content.audioPlaylist || [];
    if (!bgmAudio || playlist.length === 0) return;
    currentTrackIdx = ((index % playlist.length) + playlist.length) % playlist.length;
    const track = playlist[currentTrackIdx];
    if (!bgmAudio.src.endsWith(track.src)) {
      bgmAudio.src = track.src;
    }
    bgmAudio.loop = false;
    bgmAudio.volume = 0.65;
    updateTrackDisplay();
    const p = bgmAudio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        audioStarted = true;
      }).catch(() => {});
    }
  }

  function startBackgroundMusic() {
    if (!bgmAudio) return;
    if (audioStarted && !bgmAudio.paused) return;
    playTrackAt(currentTrackIdx);
  }

  if (bgmAudio) {
    bgmAudio.addEventListener("ended", () => {
      playTrackAt(currentTrackIdx + 1);
    });
  }

  function startAllVideos() {
    videoEls.forEach((video) => {
      video.muted = true;
      video.loop = true;
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    });
  }

  function transitionIntroToEnvelope() {
    if (introFinished) return;
    introFinished = true;

    if (introVideo && !introVideo.paused) {
      introVideo.pause();
    }
    if (introVideoBg && !introVideoBg.paused) {
      introVideoBg.pause();
    }

    envelopeStage.hidden = false;
    envelopeStage.classList.add("is-morphing-in");
    introStage.classList.add("is-morphing-out");

    window.setTimeout(() => {
      introStage.hidden = true;
      introStage.classList.remove("is-morphing-out");
      envelopeStage.classList.remove("is-morphing-in");
      envelopeTrigger.focus();
    }, 950);
  }

  function initIntroVideo() {
    if (!introStage || !introVideo) return;

    introVideo.muted = false;
    const p = introVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        // Browser memblokir autoplay bersuara; jalankan mute agar video tetap langsung bergerak
        introVideo.muted = true;
        introSoundBtn.hidden = false;
        introVideo.play().catch(() => {});
      });
    }

    if (introVideoBg) {
      introVideoBg.muted = true;
      introVideoBg.play().catch(() => {});
    }

    introVideo.addEventListener("ended", transitionIntroToEnvelope);
    introVideo.addEventListener("error", transitionIntroToEnvelope);

    introSoundBtn.addEventListener("click", () => {
      introVideo.muted = false;
      introVideo.play().catch(() => {});
      introSoundBtn.hidden = true;
    });
  }

  function openEnvelope() {
    if (isTransitioning) return;
    isTransitioning = true;

    startBackgroundMusic();
    envelopeStage.classList.add("is-opening");

    window.setTimeout(() => {
      envelopeStage.classList.add("is-fading-out");
    }, 1150);

    window.setTimeout(() => {
      envelopeStage.hidden = true;
      envelopeStage.classList.remove("is-opening", "is-fading-out");
      letterExperience.hidden = false;
      window.scrollTo({ top: 0, behavior: "instant" });
      updateScrollProgress();
      startBackgroundMusic();
      startAllVideos();
      isTransitioning = false;
    }, 1550);
  }

  envelopeTrigger.addEventListener("click", openEnvelope);
  openTextTrigger.addEventListener("click", openEnvelope);

  function ensureAudioOnInteraction() {
    if (!letterExperience.hidden && bgmAudio && bgmAudio.paused) {
      startBackgroundMusic();
    }
  }
  document.addEventListener("pointerdown", ensureAudioOnInteraction, { passive: true });
  document.addEventListener("keydown", (event) => {
    ensureAudioOnInteraction();
    if (!zoomModal.hidden && event.key === "Escape") {
      closePhotoZoom();
    }
  });

  function applyTheme(theme) {
    htmlEl.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    themeToggleBtn.setAttribute("aria-pressed", String(isDark));
    themeToggleBtn.setAttribute("aria-label", isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  themeToggleBtn.addEventListener("click", () => {
    const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "dark" || savedTheme === "light") applyTheme(savedTheme);
  } catch (_err) {
    // Ignore storage errors
  }

  function updateScrollProgress() {
    if (letterExperience.hidden) return;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
    progressBar.style.width = `${pct.toFixed(1)}%`;
  }

  window.addEventListener("scroll", updateScrollProgress, { passive: true });
  window.addEventListener("resize", updateScrollProgress, { passive: true });

  renderLetter();
  initIntroVideo();
})();
