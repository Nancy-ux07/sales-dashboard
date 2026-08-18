/**
 * VOYX TV PRESENTATION & KIOSK SLIDESHOW MODE ENGINE
 * Multi-Slide Presentation: Performance Matrix, Top Rep Spotlight, Destinations, Growth Chart
 */

window.VoyxSlideshow = (function() {
  let isPlaying = false;
  let currentSlideIndex = 0;
  let timerInterval = null;
  const slideIntervalMs = 6000; // 6 seconds auto-rotation

  const slides = ["slide1", "slide2", "slide3", "slide4"];

  function init() {
    const slideshowBtn = document.getElementById("slideshowBtn");
    const exitBtn = document.getElementById("exitSlideshowBtn");
    const playPauseBtn = document.getElementById("slidePlayPauseBtn");
    const prevBtn = document.getElementById("slidePrevBtn");
    const nextBtn = document.getElementById("slideNextBtn");

    if (slideshowBtn) slideshowBtn.addEventListener("click", startSlideshow);
    if (exitBtn) exitBtn.addEventListener("click", stopSlideshow);

    if (playPauseBtn) {
      playPauseBtn.addEventListener("click", () => {
        if (isPlaying) pauseSlideshow();
        else resumeSlideshow();
      });
    }

    if (prevBtn) prevBtn.addEventListener("click", prevSlide);
    if (nextBtn) nextBtn.addEventListener("click", nextSlide);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.getElementById("slideshowOverlay").classList.contains("active")) {
        stopSlideshow();
      }
    });
  }

  function startSlideshow() {
    const overlay = document.getElementById("slideshowOverlay");
    if (!overlay) return;

    overlay.classList.add("active");
    currentSlideIndex = 0;
    showSlide(currentSlideIndex);
    resumeSlideshow();

    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }

    triggerConfetti();
  }

  function stopSlideshow() {
    const overlay = document.getElementById("slideshowOverlay");
    if (overlay) overlay.classList.remove("active");
    pauseSlideshow();

    if (document.exitFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  function showSlide(index) {
    slides.forEach((slideId, idx) => {
      const slideEl = document.getElementById(slideId);
      if (slideEl) {
        if (idx === index) slideEl.classList.add("active");
        else slideEl.classList.remove("active");
      }
    });

    const indicator = document.getElementById("slideIndicator");
    if (indicator) indicator.textContent = `Slide ${index + 1} of ${slides.length}`;

    if (index === 1) {
      triggerConfetti();
    }
  }

  function nextSlide() {
    currentSlideIndex = (currentSlideIndex + 1) % slides.length;
    showSlide(currentSlideIndex);
  }

  function prevSlide() {
    currentSlideIndex = (currentSlideIndex - 1 + slides.length) % slides.length;
    showSlide(currentSlideIndex);
  }

  function resumeSlideshow() {
    isPlaying = true;
    const playPauseBtn = document.getElementById("slidePlayPauseBtn");
    if (playPauseBtn) {
      playPauseBtn.innerHTML = `<i data-lucide="pause"></i>`;
      playPauseBtn.classList.add("active");
      if (window.lucide) lucide.createIcons();
    }

    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      nextSlide();
    }, slideIntervalMs);
  }

  function pauseSlideshow() {
    isPlaying = false;
    clearInterval(timerInterval);
    const playPauseBtn = document.getElementById("slidePlayPauseBtn");
    if (playPauseBtn) {
      playPauseBtn.innerHTML = `<i data-lucide="play"></i>`;
      playPauseBtn.classList.remove("active");
      if (window.lucide) lucide.createIcons();
    }
  }

  function triggerConfetti() {
    if (typeof confetti === "function") {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }

  return {
    init,
    startSlideshow,
    stopSlideshow,
    nextSlide,
    prevSlide
  };
})();

document.addEventListener("DOMContentLoaded", window.VoyxSlideshow.init);
