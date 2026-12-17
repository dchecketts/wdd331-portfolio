const navigation = document.querySelector(".site-header nav");
const heading = document.querySelector(".dashboard-header h1");
const summary = document.querySelector(".dashboard-header p");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const views = {
    Home: {
        title: "Activity Dashboard",
        summary: "Your work at a glance."
    },
    Projects: {
        title: "Projects",
        summary: "Browse the projects and work in progress."
    },
    About: {
        title: "About this portfolio",
        summary: "A snapshot of the systems and skills behind the work."
    },
    Contact: {
        title: "Contact",
        summary: "Choose a project to start a conversation."
    }
};

let transitionInProgress = false;

summary.setAttribute("aria-live", "polite");

navigation.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    const view = link && views[link.textContent.trim()];

    if (!view) return;

    event.preventDefault();

    const updateView = () => {
        heading.textContent = view.title;
        summary.textContent = view.summary;
    };

    if (
        typeof document.startViewTransition !== "function" ||
        reducedMotion.matches
    ) {
        updateView();
        return;
    }

    if (transitionInProgress) return;
    transitionInProgress = true;

    const transition = document.startViewTransition(updateView);
    const finishTransition = () => {
        transitionInProgress = false;
    };

    transition.finished.then(finishTransition, finishTransition);
});
