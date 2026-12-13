const menuButton = document.getElementById('practice-menu');
const quiz = document.getElementById('practice-content');

let quizItems = [];
let quizOn;
let questionsIn;
let answerType;
let score = 0;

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

    quiz.innerHTML = "<p id='start-msg'>Enter the menu to create a quiz</p>"
}

/* ========================================
   MENU
======================================== */

function openMenu() {
    const menuModal = document.getElementById('menu-modal');
    menuModal.innerHTML = `
    <h3 id="menu-title">Quiz options</h3>
    <div>
        <label for="quiz-on-option">Quiz on:</label>
        <select id="quiz-on-option">
            <option value="alphabet">Alphabet</option>
            <option value="vocab">Vocabulary</option>
            <option value="phrases">Phrases</option>
            <option value="all">All</option>
        </select>
    </div>

    <div>
        <label for="questions-in-option">Questions in:</label>
        <select id="questions-in-option">
            <option value="amharic">Amharic</option>
            <option value="english">English</option>
        </select>
    </div>

    <div>
        <label for="answer-type-option">Answer type:</label>
        <select id="answer-type-option">
            <option value="multiple-choice">Multiple choice</option>
            <option value="free-response">Free response</option>
        </select>
    </div>

    <div id="button-ctnr">
        <button id="new-quiz" type="button">Create quiz</button>
        <button id="close-menu" type="button">Cancel</button>
    </div>
    `;

    menuModal.showModal();
    menuButton.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
    document.getElementById('menu-modal').close();
}

/* ========================================
   CREATE QUIZ
======================================== */

function createNewQuiz() {
    quizOn = document.getElementById('quiz-on-option').value;
    questionsIn = document.getElementById('questions-in-option').value;
    answerType = document.getElementById('answer-type-option').value;

    switch (quizOn) {
        case 'alphabet':
            quizItems = [...allFidel];
            break;

        case 'vocab':
            quizItems = [...languageData.vocab];
            break;

        case 'phrases':
            quizItems = [...languageData.phrases];
            break;

        case 'all':
            quizItems = [...allItems];
            break;
    }

    shuffle(quizItems);

    currentIndex = 0;
    score = 0;

    closeMenu();
    displayQuestion();
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [array[i], array[j]] = [array[j], array[i]];
    }

    return array;
}

function displayQuestion() {
    if (currentIndex >= quizItems.length) {
        displayResults();
        return;
    }

    const item = quizItems[currentIndex];

    const amharic = quizOn === 'alphabet'
        ? item.fidel
        : item.amharic;

    const english = quizOn === 'alphabet'
        ? item.sound
        : item.english;

    const question = questionsIn === 'amharic'
        ? amharic
        : english;

    const answer = questionsIn === 'amharic'
        ? english
        : amharic;
    
    document.getElementById('practice-score').innerHTML = `
        Score: ${score}
    `;

    quiz.innerHTML = `
        <div id="quiz-card">
            <div id="quiz-header">
                <p>Question ${currentIndex + 1} of ${quizItems.length}</p>
                <h2>${question}</h2>
            </div>
            <div id="answer-container"></div>
        </div>
    `;

    if (answerType === 'multiple-choice') {
        displayMultipleChoice(answer);
    } else {
        displayFreeResponse(answer);
    }
}

function getAnswer(item) {
    if (quizOn === 'alphabet') {
        return questionsIn === 'amharic'
            ? item.sound
            : item.fidel;
    }

    return questionsIn === 'amharic'
        ? item.english
        : item.amharic;
}

function getOptions(answer) {
    const distractors = [...new Set(
        quizItems.map(getAnswer)
    )].filter(option => option !== answer);

    shuffle(distractors);

    return shuffle([
        answer,
        ...distractors.slice(0, 3)
    ]);
}

function checkAnswer(response, answer) {
    if (response.trim().toLowerCase() ===
        answer.trim().toLowerCase()) {
        score++;
    }

    currentIndex++;
    displayQuestion();
}

function displayMultipleChoice(answer) {
    const answerContainer = document.getElementById('answer-container');
    const options = getOptions(answer);

    answerContainer.innerHTML = `
        <form id="answer-form">
            <fieldset>
                <legend>Select an answer:</legend>

                ${options.map((option, index) => `
                    <label>
                        <input type="radio"
                               name="answer"
                               value="${index}"
                               required>
                        ${option}
                    </label>
                `).join('')}
            </fieldset>

            <button type="submit">Submit</button>
        </form>
    `;

    document.getElementById('answer-form')
        .addEventListener('submit', event => {
            event.preventDefault();

            const formData = new FormData(event.target);
            const selected = options[Number(formData.get('answer'))];

            checkAnswer(selected, answer);
        });
}

function displayFreeResponse(answer) {
    const answerContainer = document.getElementById('answer-container');

    answerContainer.innerHTML = `
        <form id="answer-form">
            <label for="free-response-answer">Your answer</label>
            <input type="text"
                   id="free-response-answer"
                   name="answer"
                   placeholder="Enter your answer"
                   autocomplete="off"
                   required>

            <button type="submit">Submit</button>
        </form>
    `;

    document.getElementById('answer-form')
        .addEventListener('submit', event => {
            event.preventDefault();

            const formData = new FormData(event.target);
            const response = formData.get('answer');

            checkAnswer(response, answer);
        });
}

function displayResults() {
    const percentage = quizItems.length
        ? Math.round(score / quizItems.length * 100)
        : 0;

    quiz.innerHTML = `
        <div id="quiz-completed-card">
            <h2>Quiz Complete!</h2>
            <div>
                <p>Score: ${score} / ${quizItems.length}</p>
                <p>Percentage: ${percentage}%</p>
                <p>Enter the menu to make another quiz.</p>
            </div>
        </div>
    `;
    document.getElementById('practice-score').innerHTML="";
}

/* ========================================
   EVENT LISTENERS
======================================== */

menuButton.addEventListener('click', event => {
    openMenu();
});

document.getElementById('menu-modal').addEventListener('close', () => {
    menuButton.setAttribute('aria-expanded', 'false');
});

document.addEventListener('click', event => {
    const modal = document.getElementById('menu-modal')

    if (modal?.open && event.target === modal) {
        const bounds = modal.getBoundingClientRect();

        if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
        ) {
            closeMenu();
            return;
        }
    }

    if (event.target.closest('#close-menu')) {
        closeMenu();
        return;
    }

    if (event.target.closest('#new-quiz')) {
        createNewQuiz();
        return;
}
});



initialize();