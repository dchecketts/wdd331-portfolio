const grid = document.querySelector('#card-grid');
const detail = document.querySelector('#detail');
const cards = [...document.querySelectorAll('.idea-card')];
const animate = document.querySelector('#animate');
const slow = document.querySelector('#slow');
const support = document.querySelector('#support');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const supported = typeof document.startViewTransition === 'function';

const ideas = {
    tokens: {
        title: 'Design tokens', tag: 'CSS / Foundations', number: '01',
        body: 'Tokens turn raw values into reusable decisions. Name a color by its purpose, then change that decision in one place. Every component that uses the token follows along.',
        code: ':root { --color-action: #305a94; }\n.button {\n  background: var(--color-action);\n}'
    },
    grid: {
        title: 'Grid systems', tag: 'CSS / Layout', number: '02',
        body: 'Grid gives rows and columns a shared structure. These cards use three equal tracks on wide screens and a single track on narrow screens. The layout adapts while the reading order stays the same.',
        code: '.card-grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, minmax(0, 1fr));\n}'
    },
    motion: {
        title: 'Meaningful motion', tag: 'CSS / Interaction', number: '03',
        body: 'Motion can explain a change of context. A card expanding into this panel helps you follow the selected idea. Returning to its original position makes the relationship clear in both directions.',
        code: '::view-transition-group(active-card) {\n  animation-duration: 750ms;\n}'
    }
};

let activeCard = null;
let busy = false;

function describeMode() {
    support.textContent = !supported
        ? 'This browser has no View Transitions API. Cards still open instantly.'
        : reducedMotion.matches
            ? 'Reduced motion is on. Cards open instantly to respect your preference.'
            : !animate.checked
                ? 'Transitions are off. Compare the instant swap with the animated version.'
                : `View Transitions API available. Morph duration: ${slow.checked ? '2.5 seconds' : '750 milliseconds'}.`;
    slow.disabled = !supported || reducedMotion.matches || !animate.checked;
    document.documentElement.classList.toggle('slow-motion', slow.checked && !slow.disabled);
}

async function changeView(from, to, update, focusTarget) {
    if (busy) return;
    busy = true;
    let updated = false;
    const applyUpdate = () => {
        if (updated) return;
        updated = true;
        from.style.viewTransitionName = '';
        update();
        to.style.viewTransitionName = 'active-card';
        focusTarget.focus({ preventScroll: true });
    };

    try {
        if (supported && animate.checked && !reducedMotion.matches) {
            // Only one rendered element owns this name in each snapshot.
            from.style.viewTransitionName = 'active-card';
            const transition = document.startViewTransition(applyUpdate);
            await transition.finished;
        } else {
            applyUpdate();
        }
    } catch {
        // A skipped/failed animation must never prevent the content update.
        applyUpdate();
    } finally {
        from.style.viewTransitionName = '';
        to.style.viewTransitionName = '';
        busy = false;
    }
}

cards.forEach((card) => {
    card.disabled = false;
    card.addEventListener('click', () => {
        if (busy) return;
        const idea = ideas[card.dataset.idea];
        activeCard = card;
        document.querySelector('#detail-title').textContent = idea.title;
        document.querySelector('#detail-tag').textContent = idea.tag;
        document.querySelector('#detail-body').textContent = idea.body;
        document.querySelector('#detail-code').textContent = idea.code;
        document.querySelector('#detail-number').textContent = idea.number;
        document.querySelector('#detail-art').className = `card-art art-${card.dataset.idea}`;
        changeView(card, detail, () => {
            grid.hidden = true;
            detail.hidden = false;
        }, document.querySelector('#detail-title'));
    });
});

function showCards() {
    if (busy || !activeCard || detail.hidden) return;
    const card = activeCard;
    changeView(detail, card, () => {
        detail.hidden = true;
        grid.hidden = false;
        activeCard = null;
    }, card);
}

document.querySelector('#back').addEventListener('click', showCards);
document.querySelector('#stage').addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !detail.hidden) showCards();
});
animate.disabled = !supported;
animate.addEventListener('change', describeMode);
slow.addEventListener('change', describeMode);
reducedMotion.addEventListener('change', describeMode);
document.querySelector('#controls').hidden = false;
describeMode();
