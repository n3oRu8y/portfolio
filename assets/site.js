const root = document.documentElement;
const themeButton = document.querySelector("#theme");

function applyTheme(theme) {
    root.dataset.bsTheme = theme;
    themeButton.setAttribute("aria-pressed", String(theme === "light"));
}

applyTheme(root.dataset.bsTheme);
themeButton.addEventListener("click", () => {
    const theme = root.dataset.bsTheme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
        localStorage.setItem("portfolio-theme", theme);
    } catch {
        // The current page still supports toggling when storage is unavailable.
    }
});

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting) {
                entry.target.classList.remove("is-visible");
            } else if (entry.intersectionRatio >= 0.08) {
                entry.target.classList.add("is-visible");
            }
        }
    }, { threshold: [0, 0.08] });

    const reveals = document.querySelectorAll(".reveal, .entrance");
    root.classList.add("motion-ready");
    reveals.forEach((element) => revealObserver.observe(element));
}

const topbar = document.querySelector(".topbar");
const menuToggle = document.querySelector("#mobile-menu-toggle");
const navMenu = document.querySelector("#nav-sections");
const mobileViewport = window.matchMedia("(max-width:575.98px)");

function syncHeaderHeight() {
    root.style.setProperty("--nav-height", `${topbar.offsetHeight}px`);
}

function setMobileMenu(open) {
    navMenu.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    syncHeaderHeight();
    scheduleScrollUpdate();
}

root.classList.add("mobile-menu-ready");
menuToggle.hidden = false;
syncHeaderHeight();

menuToggle.addEventListener("click", () => {
    setMobileMenu(menuToggle.getAttribute("aria-expanded") !== "true");
});

navMenu.addEventListener("click", (event) => {
    if (mobileViewport.matches && event.target.closest("a")) {
        setMobileMenu(false);
    }
});

topbar.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileViewport.matches && navMenu.classList.contains("is-open")) {
        setMobileMenu(false);
        menuToggle.focus();
    }
});

mobileViewport.addEventListener("change", () => setMobileMenu(false));

if ("ResizeObserver" in window) {
    const headerObserver = new ResizeObserver(() => {
        syncHeaderHeight();
        scheduleScrollUpdate();
    });
    headerObserver.observe(topbar);
}

const navLinks = [...document.querySelectorAll(".nav-sections a[href^=\"#\"]")];
const navSections = navLinks.map((link) => document.querySelector(link.hash));
const progress = document.querySelector(".reading-progress");
const sectionNavigations = [...document.querySelectorAll(".section-navigation")].map(
    (navigation) => ({ navigation, section: navigation.closest("section") }),
);
let framePending = false;

function updateSectionNavigation() {
    const visibleTop = topbar.getBoundingClientRect().bottom;
    let currentNavigation;
    let maxVisibleHeight = 0;

    for (const { navigation, section } of sectionNavigations) {
        const { top, bottom } = section.getBoundingClientRect();
        const visibleHeight = Math.min(bottom, window.innerHeight) - Math.max(top, visibleTop);
        if (visibleHeight > maxVisibleHeight) {
            currentNavigation = navigation;
            maxVisibleHeight = visibleHeight;
        }
    }

    for (const { navigation } of sectionNavigations) {
        navigation.hidden = navigation !== currentNavigation;
    }
}

function updateScroll() {
    framePending = false;
    const scrollRange = root.scrollHeight - window.innerHeight;
    const fraction = scrollRange > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollRange)) : 0;
    progress.style.setProperty("--progress", fraction);
    updateSectionNavigation();
    const activeIndex = fraction >= 0.99
        ? navSections.length - 1
        : navSections.findLastIndex((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.35);
    navLinks.forEach((link, index) => {
        if (index === activeIndex) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
    });
}

function scheduleScrollUpdate() {
    if (!framePending) {
        framePending = true;
        window.requestAnimationFrame(updateScroll);
    }
}

window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
window.addEventListener("resize", scheduleScrollUpdate);
window.addEventListener("load", scheduleScrollUpdate);
updateScroll();
