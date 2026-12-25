const SIZE = 10;
const LETTERS = "АБВГҐДЕЄЖЗ";
const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
const BOT_DELAY = 800;

let myShips = [];
let pcShips = [];
let myShots = [];
let pcShots = [];
let wounded = [];
let targets = [];
let lastShot = null;
let horizontal = true;
let phase = "placing";
let timer = null;

function getShipCells(start, size, isHorizontal) {
  const row = Math.floor(start / SIZE);
  const col = start % SIZE;
  if ((isHorizontal ? col : row) + size > SIZE) {
    return null;
  }
  const cells = [];
  for (let i = 0; i < size; i++) {
    cells.push(start + i * (isHorizontal ? 1 : SIZE));
  }
  return cells;
}

function getAllPlaces(size) {
  const places = [];
  for (let start = 0; start < SIZE * SIZE; start++) {
    for (const direction of size === 1 ? [true] : [true, false]) {
      const cells = getShipCells(start, size, direction);
      if (cells !== null) {
        places.push(cells);
      }
    }
  }
  return places;
}

function isNear(a, b) {
  const rows = Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
  const cols = Math.abs(a % SIZE - b % SIZE);
  return rows <= 1 && cols <= 1;
}

function canPlace(ships, cells) {
  return cells !== null &&
    !ships.flat().some(busy => cells.some(cell => isNear(busy, cell)));
}

function getRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function createFleet() {
  let ships = [];
  while (ships.length < FLEET.length) {
    const size = FLEET[ships.length];
    const places = getAllPlaces(size).filter(cells => canPlace(ships, cells));
    if (places.length === 0) {
      ships = [];
    } else {
      ships.push(getRandom(places));
    }
  }
  return ships;
}

function isSunk(ship, shots) {
  return ship.every(cell => shots.includes(cell));
}

function shoot(ships, shots, target) {
  shots.push(target);
  const ship = ships.find(cells => cells.includes(target));
  if (ship === undefined) {
    return "мимо";
  }
  if (!isSunk(ship, shots)) {
    return "влучання";
  }
  for (let cell = 0; cell < SIZE * SIZE; cell++) {
    if (!shots.includes(cell) && ship.some(part => isNear(part, cell))) {
      shots.push(cell);
    }
  }
  return "корабель потоплено";
}

function chooseTarget() {
  const weights = new Array(SIZE * SIZE).fill(0);
  for (const size of targets) {
    for (const cells of getAllPlaces(size)) {
      const isFree = cells.every(cell =>
        !pcShots.includes(cell) || wounded.includes(cell));
      const hasWounded = wounded.every(cell => cells.includes(cell));
      if (isFree && hasWounded) {
        cells.forEach(cell => weights[cell]++);
      }
    }
  }
  pcShots.forEach(cell => weights[cell] = 0);
  const best = Math.max(...weights);
  const candidates = [];
  weights.forEach((weight, cell) => {
    if (weight === best) {
      candidates.push(cell);
    }
  });
  const close = candidates.filter(cell =>
    wounded.some(hit => isNear(hit, cell)));
  return getRandom(close.length > 0 ? close : candidates);
}

function pcTurn() {
  const target = chooseTarget();
  const result = shoot(myShips, pcShots, target);
  lastShot = target;

  if (result !== "мимо") {
    wounded.push(target);
  }
  if (result === "корабель потоплено") {
    targets.splice(targets.indexOf(wounded.length), 1);
    wounded = [];
  }

  const text = "Постріл ПК у " + getName(target) + ": " + result + ". ";
  if (targets.length === 0) {
    finish(text + "ПК переміг.");
  } else if (result === "мимо") {
    phase = "player";
    showMessage(text + "Ваш хід.");
  } else {
    showMessage(text + "ПК стріляє ще раз.");
    timer = setTimeout(pcTurn, BOT_DELAY);
  }
  draw();
}

function playerTurn(target) {
  if (phase !== "player" || myShots.includes(target)) {
    return;
  }
  const result = shoot(pcShips, myShots, target);
  const text = "Ваш постріл у " + getName(target) + ": " + result + ". ";
  if (pcShips.every(ship => isSunk(ship, myShots))) {
    finish(text + "Ви перемогли!");
  } else if (result === "мимо") {
    phase = "pc";
    showMessage(text + "Хід ПК.");
    timer = setTimeout(pcTurn, BOT_DELAY);
  } else {
    showMessage(text + "Стріляйте ще раз.");
  }
  draw();
}

function finish(text) {
  phase = "over";
  showMessage(text);
}

function getName(cell) {
  return LETTERS[cell % SIZE] + (Math.floor(cell / SIZE) + 1);
}

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

function getNextSize() {
  const sizes = FLEET.slice();
  myShips.forEach(ship => sizes.splice(sizes.indexOf(ship.length), 1));
  return sizes[0];
}

function showPlacingMessage() {
  const size = getNextSize();
  showMessage(size === undefined
    ? "Усі кораблі розставлено. Можна починати бій."
    : "Поставте корабель, клітинок: " + size +
      ". Щоб прибрати корабель, натисніть на нього.");
}

function placeShip(cell) {
  if (phase !== "placing") {
    return;
  }
  const ship = myShips.find(cells => cells.includes(cell));
  if (ship !== undefined) {
    myShips.splice(myShips.indexOf(ship), 1);
  } else if (getNextSize() !== undefined) {
    const cells = getShipCells(cell, getNextSize(), horizontal);
    if (!canPlace(myShips, cells)) {
      showMessage("Сюди не можна: корабель виходить за поле " +
        "або стоїть поруч з іншим.");
      return;
    }
    myShips.push(cells);
  }
  showPlacingMessage();
  draw();
}

function showPreview(cell) {
  clearPreview();
  const size = getNextSize();
  if (phase !== "placing" || size === undefined ||
      myShips.flat().includes(cell)) {
    return;
  }
  const cells = getShipCells(cell, size, horizontal);
  if (canPlace(myShips, cells)) {
    cells.forEach(index =>
      document.getElementById("myField" + index).classList.add("preview"));
  }
}

function clearPreview() {
  document.querySelectorAll(".preview").forEach(element =>
    element.classList.remove("preview"));
}

function turnShip() {
  horizontal = !horizontal;
  draw();
}

function placeRandomly() {
  myShips = createFleet();
  showPlacingMessage();
  draw();
}

function clearShips() {
  myShips = [];
  showPlacingMessage();
  draw();
}

function startBattle() {
  phase = "player";
  showMessage("Ваш хід: оберіть клітинку на полі ПК.");
  draw();
}

function newGame() {
  clearTimeout(timer);
  myShips = [];
  pcShips = createFleet();
  myShots = [];
  pcShots = [];
  wounded = [];
  targets = FLEET.slice();
  lastShot = null;
  phase = "placing";
  showPlacingMessage();
  draw();
}

function createField(id, onClick) {
  const field = document.getElementById(id);
  const addLabel = text => {
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = text;
    field.append(label);
  };
  addLabel("");
  for (const letter of LETTERS) {
    addLabel(letter);
  }
  for (let cell = 0; cell < SIZE * SIZE; cell++) {
    if (cell % SIZE === 0) {
      addLabel(cell / SIZE + 1);
    }
    const button = document.createElement("button");
    button.id = id + cell;
    button.onclick = () => onClick(cell);
    field.append(button);
  }
}

function drawField(id, ships, shots, showShips) {
  for (let cell = 0; cell < SIZE * SIZE; cell++) {
    const ship = ships.find(cells => cells.includes(cell));
    const isShot = shots.includes(cell);
    let style = "cell";
    let state = "";
    let mark = "";
    if (ship !== undefined && isShot) {
      style += isSunk(ship, shots) ? " sunk" : "";
      mark = "×";
      state = ", влучання";
    } else if (isShot) {
      mark = "·";
      state = ", порожньо";
    } else if (ship !== undefined && showShips) {
      style += " ship";
      state = ", корабель";
    }
    if (id === "myField" && cell === lastShot) {
      style += " last";
    }
    const button = document.getElementById(id + cell);
    button.className = style;
    button.textContent = mark;
    button.ariaLabel = getName(cell) + state;
    button.disabled = id === "myField"
      ? phase !== "placing"
      : phase !== "player" || isShot;
  }
}

function draw() {
  drawField("myField", myShips, pcShots, true);
  drawField("pcField", pcShips, myShots, phase === "over");
  document.getElementById("placing").hidden = phase !== "placing";
  document.getElementById("playing").hidden = phase === "placing";
  document.getElementById("start").disabled = myShips.length < FLEET.length;
  document.getElementById("turn").textContent =
    horizontal ? "Горизонтально" : "Вертикально";
}

createField("myField", placeShip);
createField("pcField", playerTurn);
for (let cell = 0; cell < SIZE * SIZE; cell++) {
  const button = document.getElementById("myField" + cell);
  button.onmouseenter = () => showPreview(cell);
  button.onmouseleave = clearPreview;
}
newGame();
