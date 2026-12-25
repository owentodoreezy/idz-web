const SIZE = 4;
const GROUPS = [[1, 2], [3, 4], [5, 6], [7, 8],
  [9, 13], [10, 14], [11, 12, 15]];

let board = [];
let plan = [];
let stepNumber = 0;
let timer = null;
let paused = false;

function createTiles() {
  for (let number = 1; number < SIZE * SIZE; number++) {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.id = "tile" + number;
    tile.textContent = number;
    document.getElementById("board").append(tile);
  }
}

function draw(fixed) {
  for (let number = 1; number < SIZE * SIZE; number++) {
    const cell = board.indexOf(number);
    const tile = document.getElementById("tile" + number);
    tile.style.left = (cell % SIZE) * 25 + "%";
    tile.style.top = Math.floor(cell / SIZE) * 25 + "%";
    tile.classList.toggle("fixed", fixed.includes(number));
  }
}

function showText(status, counter) {
  document.getElementById("status").textContent = status;
  document.getElementById("counter").textContent = counter;
}

function shuffle() {
  const cells = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    cells.push(i);
  }
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

function countInversions(cells) {
  let count = 0;
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      if (cells[j] !== 0 && cells[i] > cells[j]) {
        count++;
      }
    }
  }
  return count;
}

function isSolvable(cells) {
  const emptyRow = Math.floor(cells.indexOf(0) / SIZE) + 1;
  return (countInversions(cells) + emptyRow) % 2 === 0;
}

function neighbours(cell) {
  const row = Math.floor(cell / SIZE);
  const col = cell % SIZE;
  const result = [];
  if (row > 0) result.push(cell - SIZE);
  if (row < SIZE - 1) result.push(cell + SIZE);
  if (col > 0) result.push(cell - 1);
  if (col < SIZE - 1) result.push(cell + 1);
  return result;
}

function findPath(cells, group, fixed) {
  const start = [0, ...group].map(number => cells.indexOf(number));
  const queue = [{ places: start, previous: null }];
  const visited = new Set([start.join()]);

  for (let i = 0; i < queue.length; i++) {
    const places = queue[i].places;
    const empty = places[0];

    if (group.every((number, k) => places[k + 1] === number - 1)) {
      const path = [];
      for (let s = queue[i]; s.previous !== null; s = s.previous) {
        path.unshift(s.places[0]);
      }
      return path;
    }

    for (const next of neighbours(empty)) {
      if (fixed.includes(cells[next])) {
        continue;
      }
      const moved = places.map(place => place === next ? empty : place);
      moved[0] = next;
      if (!visited.has(moved.join())) {
        visited.add(moved.join());
        queue.push({ places: moved, previous: queue[i] });
      }
    }
  }
  return null;
}

function moveEmpty(cells, next) {
  const empty = cells.indexOf(0);
  cells[empty] = cells[next];
  cells[next] = 0;
}

function solve(cells) {
  const copy = cells.slice();
  const steps = [];
  let fixed = [];
  for (const group of GROUPS) {
    const path = findPath(copy, group, fixed);
    for (const next of path) {
      moveEmpty(copy, next);
      steps.push({ next: next, group: group, fixed: fixed });
    }
    fixed = fixed.concat(group);
  }
  return steps;
}

function getDelay() {
  return 1100 - document.getElementById("speed").value * 100;
}

function startGame(cells) {
  clearTimeout(timer);
  board = cells;
  plan = [];
  stepNumber = 0;
  paused = false;
  document.getElementById("pause").textContent = "Пауза";
  document.getElementById("pause").disabled = false;
  draw([]);
  showText("Бот перевіряє, чи можна зібрати цю позицію.", "");
  timer = setTimeout(checkPosition, 1500);
}

function newGame() {
  startGame(shuffle());
}

function showImpossible() {
  startGame([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0]);
}

function checkPosition() {
  if (!isSolvable(board)) {
    const row = Math.floor(board.indexOf(0) / SIZE) + 1;
    const inversions = countInversions(board);
    showText("Цю позицію неможливо зібрати: інверсій " + inversions +
      ", порожня клітинка в рядку " + row + ", сума " + (inversions + row) +
      " непарна. Зараз бот візьме іншу.", "");
    timer = setTimeout(newGame, 6000);
    return;
  }
  plan = solve(board);
  makeStep();
}

function makeStep() {
  if (stepNumber === plan.length) {
    draw(board);
    showText("Готово, бот зібрав послідовність.", "Ходів: " + plan.length);
    document.getElementById("pause").disabled = true;
    return;
  }
  const step = plan[stepNumber];
  moveEmpty(board, step.next);
  stepNumber++;
  draw(step.fixed);
  showText("Бот ставить на місце: " + step.group.join(", ") + ".",
    "Хід " + stepNumber + " з " + plan.length);
  timer = setTimeout(makeStep, getDelay());
}

function togglePause() {
  paused = !paused;
  document.getElementById("pause").textContent =
    paused ? "Продовжити" : "Пауза";
  if (paused) {
    clearTimeout(timer);
  } else if (plan.length > 0) {
    makeStep();
  } else {
    checkPosition();
  }
}

createTiles();
newGame();
