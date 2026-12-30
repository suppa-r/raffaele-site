// Opens/closes the mobile nav menu on intro-1.html
(function () {
  if (window.__introOneNavBarLoaded) {
    return;
  }
  window.__introOneNavBarLoaded = true;

  const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
  const reducedMotionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  const NAV_ITEM_SELECTOR = ".nav-item";
  const SECTION_CONTAINER_SELECTOR = [
    ".section-container",
    ".section-container-intro",
    ".section-container-early",
    ".section-container-ryerson",
    ".section-container-revit",
    ".section-container-architecture",
    ".section-container-stuff",
    ".section-container-contact",
  ].join(", ");
  const mobileQuery = window.matchMedia("(width < 48rem)");

  let menuButton = null;
  let navLinks = null;
  let backToTop = null;
  let firstNavLink = null;
  let isMenuOpen = false;
  let boundMenuButton = null;
  let boundNavLinks = null;
  let boundBackToTop = null;
  let navCloseTimeoutId = null;
  let inertBackgroundElements = [];
  let navItemsTween = null;
  const NAV_CLOSE_DURATION_MS = 520;

  function isIntroOnePage() {
    return document.body?.dataset?.page === "intro-1";
  }

  function getGsap() {
    return typeof window !== "undefined" ? window.gsap : null;
  }

  function refreshElements() {
    const introOnePage = document.querySelector('body[data-page="intro-1"]');
    menuButton = introOnePage?.querySelector(".intro-1-page-title-trigger") || null;
    navLinks = introOnePage?.querySelector(".nav-links") || null;
    backToTop = introOnePage?.querySelector(".back-to-top") || null;
    firstNavLink = navLinks ? navLinks.querySelector("a[href]") : null;
  }

  function syncBackToTopTarget() {
    if (!backToTop) {
      return;
    }

    backToTop.setAttribute(
      "href",
      mobileQuery.matches ? "#open-nav" : "#site_nav_links",
    );
  }

  function handleBackToTopClick(event) {
    if (!mobileQuery.matches) {
      return;
    }

    event.preventDefault();
    setMenuState(true);
  }

  function setActiveNavLink() {
    if (!navLinks) {
      return;
    }

    const currentHash = window.location.hash;
    const links = [...navLinks.querySelectorAll("a[href]")];
    const hasActiveSection = links.some(
      (link) => link.getAttribute("href") === currentHash,
    );

    document.documentElement.classList.toggle(
      "intro-1-section-active",
      hasActiveSection,
    );

    links.forEach((link) => {
      const isCurrent =
        currentHash !== "" && link.getAttribute("href") === currentHash;
      link.classList.toggle("is-current", isCurrent);
      if (isCurrent) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });

    resetActiveSectionScroll();
  }

  function resetActiveSectionScroll() {
    const section = document.querySelector("main > section[id]:target");
    if (!section) {
      return;
    }

    // Hidden sections retain scroll offsets, including after history restoration.
    [section.parentElement, section, ...section.querySelectorAll(SECTION_CONTAINER_SELECTOR)]
      .forEach((element) => {
        element.scrollTo({ top: 0, left: 0, behavior: "instant" });
      });
    section.querySelectorAll(SECTION_CONTAINER_SELECTOR)
      .forEach(updateSectionOverflowCue);
  }

  function updateSectionOverflowCue(container) {
    const hasMoreContent =
      container.scrollHeight > container.clientHeight + 2;
    const atBottom =
      container.scrollTop + container.clientHeight >= container.scrollHeight - 1;

    container.classList.toggle("has-more-content", hasMoreContent);
    container.classList.toggle("at-bottom", !hasMoreContent || atBottom);
  }

  function attachSectionOverflowCues() {
    document
      .querySelectorAll(SECTION_CONTAINER_SELECTOR)
      .forEach((container) => {
        if (container.dataset.overflowCueBound === "true") {
          updateSectionOverflowCue(container);
          return;
        }

        container.addEventListener(
          "scroll",
          () => updateSectionOverflowCue(container),
          { passive: true },
        );
        container.dataset.overflowCueBound = "true";
        updateSectionOverflowCue(container);
      });
  }

  function isReducedMotionPreferred() {
    return reducedMotionQuery.matches;
  }

  function resetNavItems() {
    navItemsTween?.kill();
    navItemsTween = null;
    const gsapLib = getGsap();
    if (!navLinks) {
      return;
    }

    const navItems = navLinks.querySelectorAll(NAV_ITEM_SELECTOR);
    if (gsapLib) {
      gsapLib.killTweensOf(navItems);
      if (!mobileQuery.matches) {
        gsapLib.set(navItems, { clearProps: "opacity,transform" });
        return;
      }
      gsapLib.set(navItems, {
        opacity: 0,
        y: -24,
      });
    } else {
      navItems.forEach((item) => {
        item.style.opacity = mobileQuery.matches ? "0" : "";
        item.style.transform = mobileQuery.matches ? "translateY(-24px)" : "";
      });
    }
  }

  function animateNavItemsIn() {
    const gsapLib = getGsap();
    if (!navLinks || !mobileQuery.matches) {
      return;
    }

    const navItems = navLinks.querySelectorAll(NAV_ITEM_SELECTOR);
    navItemsTween?.kill();
    navItemsTween = null;
    if (!gsapLib || isReducedMotionPreferred()) {
      if (gsapLib) {
        gsapLib.killTweensOf(navItems);
        gsapLib.set(navItems, { opacity: 1, clearProps: "transform" });
      } else {
        navItems.forEach((item) => {
          item.style.opacity = "1";
          item.style.transform = "none";
        });
      }
      return;
    }

    gsapLib.killTweensOf(navItems);
    navItemsTween = gsapLib.fromTo(
      navItems,
      { opacity: 0, y: -24 },
      {
        opacity: 1,
        y: 0,
        duration: 0.95,
        ease: "power2.out",
        stagger: 0.16,
        overwrite: "auto",
      },
    );
  }

  function setMenuState(isOpen, options = {}) {
    refreshElements();
    if (!menuButton || !navLinks) {
      return;
    }

    const { isKeyboard = false, returnFocus = true } = options;
    clearTimeout(navCloseTimeoutId);
    isMenuOpen = Boolean(isOpen);
    const navHasFocus = navLinks.contains(document.activeElement);
    const shouldReturnFocus =
      !isMenuOpen && returnFocus && (isKeyboard || navHasFocus);
    const focusTarget = !isMenuOpen && navHasFocus
      ? document.getElementById("main-content")
      : null;

    if (!isMenuOpen) {
      inertBackgroundElements.forEach((element) => {
        element.inert = false;
      });
      inertBackgroundElements = [];
    }
    focusTarget?.focus({ preventScroll: true });

    navLinks.classList.toggle("open", isMenuOpen);
    navLinks.setAttribute("aria-hidden", isMenuOpen ? "false" : "true");
    if ("inert" in navLinks) {
      navLinks.inert = !isMenuOpen;
    }

    menuButton.setAttribute("aria-expanded", isMenuOpen ? "true" : "false");

    document.documentElement.classList.toggle("intro-1-nav-open", isMenuOpen);
    if (!isMenuOpen) {
      document.documentElement.classList.remove("intro-1-nav-title-visible");
    }

    if (isMenuOpen) {
      animateNavItemsIn();
      if (firstNavLink) {
        firstNavLink.focus({ preventScroll: true });
      }
      document.querySelectorAll("main, footer").forEach((element) => {
        if (!element.inert) {
          element.inert = true;
          inertBackgroundElements.push(element);
        }
      });
    } else {
      resetNavItems();
      if (shouldReturnFocus) {
        requestAnimationFrame(() => {
          const titleIsVisible =
            menuButton.isConnected &&
            !menuButton.disabled &&
            menuButton.getClientRects().length > 0 &&
            getComputedStyle(menuButton).visibility === "visible";

          if (titleIsVisible) {
            menuButton.focus({ preventScroll: true });
          } else if (isKeyboard) {
            document.getElementById("main-content")?.focus({
              preventScroll: true,
            });
          }
        });
      }
    }
  }

  function handleToggleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    setMenuState(!isMenuOpen);
  }

  function handleCloseNavigation(event) {
    event.preventDefault();
    window.history.pushState(
      {},
      "",
      `${window.location.pathname}${window.location.search}`,
    );
    document.documentElement.classList.remove("intro-1-nav-closing");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    setMenuState(false, { returnFocus: false });
    menuButton.focus({ preventScroll: true });
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: isReducedMotionPreferred() ? "instant" : "smooth",
    });
  }

  function handleNavLinksClick(event) {
    if (event.target.closest(".nav-close")) {
      handleCloseNavigation(event);
      return;
    }

    const link = event.target.closest("a[href]");
    if (!link) {
      return;
    }

    if (!mobileQuery.matches) {
      const destination = link.getAttribute("href");
      if (destination?.startsWith("#")) {
        document.documentElement.classList.add("intro-1-nav-closing");
        setMenuState(false, { returnFocus: false });
        window.setTimeout(() => {
          setActiveNavLink();
          document.documentElement.classList.remove("intro-1-nav-closing");
        }, 0);
        return;
      }

      event.preventDefault();
      document.documentElement.classList.add("intro-1-nav-closing");
      window.location.assign(link.href);
      return;
    }

    event.preventDefault();
    navLinks.classList.add("closing");
    document.documentElement.classList.add("intro-1-nav-closing");
    setMenuState(false, { returnFocus: false });

    navCloseTimeoutId = window.setTimeout(() => {
      navLinks.classList.remove("closing");
      const destination = link.getAttribute("href");
      if (destination?.startsWith("#")) {
        window.location.hash = destination;
        window.scrollTo(0, 0);
        setActiveNavLink();
        document.documentElement.classList.remove("intro-1-nav-closing");
        document.getElementById("main-content")?.focus({ preventScroll: true });
      } else {
        window.location.assign(link.href);
      }
    }, isReducedMotionPreferred() ? 0 : NAV_CLOSE_DURATION_MS);
  }

  function handleDocumentKeydown(event) {
    if (event.key === "Escape" && isMenuOpen) {
      setMenuState(false, { isKeyboard: true });
    }
    if (event.key === "Tab" && isMenuOpen) {
      const controls = [...navLinks.querySelectorAll("a[href], button:not(:disabled)")];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  }

  function handleViewportChange() {
    if (!menuButton || !navLinks) {
      return;
    }
    setMenuState(false, {
      returnFocus: navLinks.contains(document.activeElement),
    });
    syncBackToTopTarget();
    // setMenuState() re-queries the DOM and may null navLinks after a page swap
    navLinks?.classList.remove("closing");
    document.documentElement.classList.remove("intro-1-nav-closing");
  }

  function attachEvents() {
    refreshElements();
    if (!menuButton || !navLinks) {
      return;
    }
    syncBackToTopTarget();
    menuButton.setAttribute("aria-expanded", "false");
    navLinks.setAttribute("aria-hidden", "true");
    if ("inert" in navLinks) {
      navLinks.inert = true;
    }

    if (boundMenuButton !== menuButton) {
      boundMenuButton = menuButton;
      menuButton.addEventListener("click", handleToggleClick);
    }

    if (boundNavLinks !== navLinks) {
      boundNavLinks = navLinks;
      navLinks.addEventListener("click", handleNavLinksClick);
    }

    if (boundBackToTop !== backToTop && backToTop) {
      boundBackToTop = backToTop;
      backToTop.addEventListener("click", handleBackToTopClick);
    }

    resetNavItems();
    setActiveNavLink();
    attachSectionOverflowCues();
  }

  function init() {
    if (!isIntroOnePage()) {
      menuButton = null;
      navLinks = null;
      firstNavLink = null;
      boundMenuButton = null;
      boundNavLinks = null;
      isMenuOpen = false;
      return;
    }
    attachEvents();
  }

  document.addEventListener("keydown", handleDocumentKeydown);
  window.addEventListener("hashchange", setActiveNavLink);
  window.addEventListener("pageshow", () => {
    if (isIntroOnePage()) {
      requestAnimationFrame(setActiveNavLink);
    }
  });
  window.addEventListener("resize", attachSectionOverflowCues);
  reducedMotionQuery.addEventListener("change", () => {
    if (isMenuOpen && isReducedMotionPreferred()) {
      animateNavItemsIn();
    }
  });

  if (typeof mobileQuery.addEventListener === "function") {
    mobileQuery.addEventListener("change", handleViewportChange);
  } else {
    mobileQuery.addListener(handleViewportChange);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  document.addEventListener("page:transitioned", init);
})();
