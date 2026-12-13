const selection = document.getElementById('learn-options');
const content = document.getElementById('learn-content');

let fidelData;
let languageData;
let allItems;
let allFidel;
let currentIndex = 0;

async function initialize() {
    const [fidelResponse, languageResponse] = await Promise.all([
        fetch("./files/amharic-fidel.json"),
        fetch("./files/amharic-vocab-and-phrases.json")
    ]);

    fidelData = await fidelResponse.json();
    languageData = await languageResponse.json();

    allItems = [
        ...languageData.vocab,
        ...languageData.phrases
    ];

    allFidel = fidelData.families.flatMap(family =>
        family.orders
    );

    updateContent();
}

/* ========================================
   FIDEL CHART
======================================== */

function createFidelChart() {
    const families = fidelData.families;
    const midpoint = Math.ceil(families.length / 2);

    return `
        <div class="fidel-chart">
            ${createFidelTable(families.slice(0, midpoint))}
            ${createFidelTable(families.slice(midpoint))}
        </div>

        <dialog id="fidel-modal"></dialog>
    `;
}


function createFidelTable(families) {
    const headers = fidelData.orderDefinitions.map(order => `
        <th>${order.name}</th>
    `).join("");

    const rows = families.map(family => `
        <tr>
            <th class="family">${family.sound}</th>

            ${family.orders.map(order => `
                <td class="fidel" data-fidel="${order.fidel}">
                    ${order.fidel}
                </td>
            `).join("")}
        </tr>
    `).join("");

    return `
        <table>
            <thead>
                <tr>
                    <th></th>
                    ${headers}
                </tr>
            </thead>

            <tbody>
                ${rows}
            </tbody>
        </table>
    `;
}

/* ========================================
   FIDEL MODAL
======================================== */

function underlineText(text, start, length = 1) {
    return (
        text.slice(0, start) +
        "<u>" +
        text.slice(start, start + length) +
        "</u>" +
        text.slice(start + length)
    );
}


function showFidelModal(fidel) {
    const character = allFidel.find(item =>
        item.fidel === fidel
    );

    const {sound, soundExample, wordExample} = character;

    const soundWord = soundExample
        ? underlineText(
            soundExample.word,
            soundExample.underlineStart,
            soundExample.underlineLength
        )
        : "";

    const exampleWord = wordExample
        ? underlineText(
            wordExample.word,
            wordExample.fidelIndex
        )
        : "";

    const modal = document.getElementById('fidel-modal');

    modal.innerHTML = `
        <div class="selected-fidel">
            <p><strong>Selected:</strong> ${character.fidel}</p>
        </div>

        <div class="fidel-information">
            <p>
                <strong>Sound:</strong>
                <span>${soundWord}</span>
            </p>

            <p>
                <strong>Example:</strong>
                <span>${exampleWord}</span>
            </p>

            <p>
                <strong>Translation:</strong>
                <span>${wordExample.translation}</span>
            </p>
        </div>

        <button class="close-modal">Close</button>
    `;

    modal.showModal();
}


function closeFidelModal() {
    document.getElementById('fidel-modal').close();
}


/* ========================================
   FLASHCARDS
======================================== */

function createFlashcard(items) {
    const {amharic, pronunciation, english} = items[currentIndex];

    return `
        <div class="flashcard">

            <p class="card-counter">
                ${currentIndex + 1} / ${items.length}
            </p>

            <div class="front">
                <p class="amharic">${amharic}</p>
                <p class="pronunciation">(${pronunciation})</p>

                <button class="flip-button">
                    Show Translation
                </button>
            </div>

            <div class="back hidden">
                <p class="english">${english}</p>

                <button class="flip-button">
                    Show Word
                </button>
            </div>

            <div class="card-controls">
                <button class="previous-button">
                    Previous
                </button>

                <button class="next-button">
                    Next
                </button>
            </div>

        </div>
    `;
}


function flipFlashcard(button) {
    const flashcard = button.closest('.flashcard');

    const front = flashcard.querySelector('.front');
    const back = flashcard.querySelector('.back');

    front.classList.toggle('hidden');
    back.classList.toggle('hidden');
}


function moveFlashcard(direction) {
    const items = languageData[selection.value];

    currentIndex = (
        currentIndex + direction + items.length
    ) % items.length;

    updateContent();
}


/* ========================================
   VOCABULARY AND PHRASE SEARCH
======================================== */

function createVocabSearch() {
    const tags = [...new Set(
        allItems.flatMap(item => item.tags ?? [])
    )].sort();

    return `
        <div class="search-container">
            <label class="visually-hidden" for="vocab-search-input">
                Search words and phrases
            </label>
            <input
                type="text"
                id="vocab-search-input"
                placeholder="Search words and phrases..."
            >

            <button id="vocab-search-button" aria-label="Search">
                &#128269;
            </button>
        </div>

        <div id="search-tags">
            ${tags.map(tag => `
                <button class="search-tag" data-tag="${tag}">
                    ${tag}
                </button>
            `).join("")}
        </div>

        <div id="vocab-search-results"></div>
    `;
}


function searchVocab() {
    const query = document
        .getElementById('vocab-search-input')
        .value.trim().toLowerCase();

    const matches = allItems.filter(item =>
        item.amharic.toLowerCase().includes(query) ||
        item.pronunciation.toLowerCase().includes(query) ||
        item.english.toLowerCase().includes(query)
    );

    displaySearchResults(matches);
}


function searchByTag(tag) {
    const matches = allItems.filter(item =>
        (item.tags ?? []).includes(tag)
    );

    displaySearchResults(matches);
}


function displaySearchResults(matches) {
    const results = document.getElementById(
        'vocab-search-results'
    );

    results.innerHTML = matches.map(item => `
        <div class="search-result">
            <h3>${item.amharic}</h3>
            <p>(${item.pronunciation})</p>
            <p>${item.english}</p>
        </div>
    `).join("") || "<p>No results found.</p>";
}


/* ========================================
   PAGE MANAGEMENT
======================================== */

const pages = {
    fidel: createFidelChart,

    vocab: () => createFlashcard(languageData.vocab),

    phrases: () => createFlashcard(languageData.phrases),

    vocabSearch: createVocabSearch
};


function updateContent() {
    if (!languageData || !fidelData) return;

    content.innerHTML = pages[selection.value]();
}


/* ========================================
   EVENT LISTENERS
======================================== */

selection.addEventListener('change', () => {
    currentIndex = 0;
    updateContent();
});


content.addEventListener('click', event => {
    const fidelCell = event.target.closest('td[data-fidel]');

    if (fidelCell) {
        showFidelModal(fidelCell.dataset.fidel);
        return;
    }

    const modal = document.getElementById('fidel-modal');

    if (modal?.open && event.target === modal) {
        const bounds = modal.getBoundingClientRect();

        if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
        ) {
            closeFidelModal();
            return;
        }
    }

    const button = event.target.closest('button');

    if (!button) return;

    if (button.matches('.flip-button')) {
        flipFlashcard(button);
    }

    else if (button.matches('.next-button')) {
        moveFlashcard(1);
    }

    else if (button.matches('.previous-button')) {
        moveFlashcard(-1);
    }

    else if (button.matches('#vocab-search-button')) {
        searchVocab();
    }

    else if (button.matches('.search-tag')) {
        searchByTag(button.dataset.tag);
    }

    else if (button.matches('.close-modal')) {
        closeFidelModal();
    }
});


initialize();