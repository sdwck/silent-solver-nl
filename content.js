let overlay = null;
let hideTimeout = null;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log("Action received:", request.action);

    if (request.action === "click_targets") {
        console.log("Targets: ", request.targets);
        clickElements(request.targets);
    } else if (request.action === "show_answer") {
        showOverlay(request.text);
    } else if (request.action === "toggle") {
        toggleOverlayVisibility();
    }
});

function clickElements(targets) {
    targets.forEach(rawText => {
        const text = rawText.trim().replace(/\s+/g, ' ');

        let xpath = `//*[contains(text(), '${text.replace(/'/g, "\\'")}')]`;
        let el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;

        if (el) {
            console.log("Found element:", text);
            const input = findAssociatedInput(el);
            if (input) {
                input.click();
                console.log("Clicked input");
            } else {
                const link = el.closest('a');

                if (link && link.hasAttribute('href')) {
                    const href = link.getAttribute('href').trim();
                    if (href !== '#' && !href.startsWith('javascript') && href !== '') {
                        console.log("SKIPPED CLICK: Element is a link to " + href);
                        return;
                    }
                }

                el.click();
                console.log("Clicked element text");
            }
        } else {
            console.log("Element not found:", text);
        }
    });
}

function findAssociatedInput(element) {
    if (element.tagName === 'INPUT') return element;
    if (element.closest('label')) return element.closest('label').querySelector('input') || element.closest('label');

    let sibling = element.previousElementSibling;
    while (sibling) {
        if (sibling.tagName === 'INPUT') return sibling;
        sibling = sibling.previousElementSibling;
    }

    sibling = element.nextElementSibling;
    while (sibling) {
        if (sibling.tagName === 'INPUT') return sibling;
        sibling = sibling.nextElementSibling;
    }

    return element.querySelector('input');
}

function initOverlay() {
    if (overlay) return;

    overlay = document.createElement('div');
    overlay.style.cssText = "position:fixed; right:0; top:20%; transform:translateY(-50%); width:auto; height:auto; max-width: 300px; background:#fff; color:#000; font-size:12px; font-family:sans-serif; z-index:2147483647; padding:10px; border:1px solid #ccc; border-radius: 4px 0 0 4px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); display:none; opacity:0.3; transition: opacity 0.3s; cursor: pointer;";

    overlay.addEventListener('click', () => {
        minimizeOverlay();
    });

    document.body.appendChild(overlay);
}

function showOverlay(text) {
    initOverlay();
    overlay.innerText = text;

    overlay.style.display = 'block';
    maximizeOverlay();

    if (hideTimeout) clearTimeout(hideTimeout);

    hideTimeout = setTimeout(minimizeOverlay, 5000);
}

function maximizeOverlay() {
    if (!overlay) return;
    overlay.style.opacity = '0.3';
    overlay.style.width = 'auto';
    overlay.style.padding = '10px';
    overlay.style.background = '#fff';
    overlay.style.pointerEvents = 'auto';
}

function minimizeOverlay() {
    if (!overlay) return;
    overlay.style.opacity = '0.01';
    overlay.style.width = '10px';
    overlay.style.padding = '0';
    overlay.style.overflow = 'hidden';
    overlay.style.pointerEvents = 'auto';
}

function toggleOverlayVisibility() {
    initOverlay();

    const isHidden = overlay.style.display === 'none';
    const isMinimized = overlay.style.opacity < 0.1;

    if (isHidden || isMinimized) {
        console.log("Toggle: Showing overlay");
        overlay.style.display = 'block';
        maximizeOverlay();

        if (hideTimeout) clearTimeout(hideTimeout);
    } else {
        console.log("Toggle: Hiding overlay");
        overlay.style.display = 'none';
    }
}