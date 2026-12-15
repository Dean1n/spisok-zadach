"use strict";

const storageKey = "spisok-zadach.tasks.v1";
const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const titleError = document.querySelector("#title-error");
const list = document.querySelector("#task-list");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyHint = document.querySelector("#empty-hint");
const activity = document.querySelector("#activity");
const storageWarning = document.querySelector("#storage-warning");
const visibleCount = document.querySelector("#visible-count");
const activeCount = document.querySelector("#active-count");
const doneCount = document.querySelector("#done-count");
const progressMeter = document.querySelector("#progress-meter");
const progressPercent = document.querySelector("#progress-percent");

const emptyMessages = {
  all: ["Задач пока нет", "Добавьте первую задачу выше."],
  active: ["Активных задач нет", "Все задачи выполнены."],
  done: ["Выполненных задач пока нет", "Отметьте задачу галочкой, когда закончите."],
};

let tasks = readTasks();
let filter = "all";

function showStorageWarning(message) {
  storageWarning.textContent = message;
  storageWarning.hidden = !message;
}

function readTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (!Array.isArray(saved)) throw new TypeError("Expected a task list");
    const ids = new Set();
    return saved.filter((task) => {
      if (!task || typeof task.id !== "string" || ids.has(task.id) ||
          typeof task.title !== "string" || !task.title.trim() ||
          typeof task.done !== "boolean") {
        return false;
      }
      ids.add(task.id);
      return true;
    });
  } catch {
    showStorageWarning("Не удалось загрузить сохранённые задачи.");
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(tasks));
    showStorageWarning("");
  } catch {
    showStorageWarning("Не удалось сохранить задачи в браузере. После обновления изменения могут исчезнуть.");
  }
}

function visibleTasks() {
  if (filter === "all") return tasks;
  return tasks.filter((task) => task.done === (filter === "done"));
}

function render() {
  const visible = visibleTasks();
  list.replaceChildren(...visible.map(createRow));
  emptyState.hidden = visible.length > 0;
  [emptyTitle.textContent, emptyHint.textContent] = emptyMessages[tasks.length ? filter : "all"];

  for (const button of filterButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  }

  const done = tasks.filter((task) => task.done).length;
  const percent = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  visibleCount.hidden = !tasks.length || filter === "all";
  visibleCount.textContent = `Показано ${visible.length} из ${tasks.length}`;
  activeCount.textContent = tasks.length - done;
  doneCount.textContent = done;
  progressPercent.textContent = `${percent}%`;
  progressMeter.style.setProperty("--progress", `${percent}%`);
  progressMeter.setAttribute("aria-valuenow", String(percent));
  progressMeter.setAttribute("aria-valuetext", `Выполнено ${done} из ${tasks.length}`);
}

function restoreRowFocus(index, selector) {
  const nextRow = list.children[Math.min(index, list.children.length - 1)];
  (nextRow?.querySelector(selector) ?? filterButtons.find((button) => button.dataset.filter === filter)).focus();
}

function createRow(task, index) {
  const row = document.createElement("li");
  row.className = "task-row";

  const label = document.createElement("label");
  label.className = "task-label";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  const title = document.createElement("span");
  title.className = "task-title";
  title.textContent = task.title;
  label.append(checkbox, title);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.className = "delete-button";
  deleteButton.title = "Удалить задачу";
  deleteButton.setAttribute("aria-label", `Удалить задачу «${task.title}»`);
  const trashIcon = document.createElement("span");
  trashIcon.className = "trash-icon";
  trashIcon.setAttribute("aria-hidden", "true");
  deleteButton.append(trashIcon);
  row.append(label, deleteButton);

  checkbox.addEventListener("change", () => {
    task.done = checkbox.checked;
    saveTasks();
    render();
    restoreRowFocus(index, "input");
    activity.textContent = task.done
      ? `Выполнено: ${task.title}`
      : `Возвращено в работу: ${task.title}`;
  });

  deleteButton.addEventListener("click", () => {
    tasks = tasks.filter((item) => item.id !== task.id);
    saveTasks();
    render();
    restoreRowFocus(index, "button");
    activity.textContent = `Удалена задача: ${task.title}`;
  });

  return row;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    titleInput.setAttribute("aria-invalid", "true");
    titleError.hidden = false;
    titleError.textContent = "Введите название задачи.";
    titleInput.focus();
    return;
  }
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  tasks.unshift({ id, title, done: false });
  if (filter === "done") filter = "all";
  saveTasks();
  render();
  form.reset();
  titleInput.focus();
  activity.textContent = `Добавлена задача: ${title}`;
});

titleInput.addEventListener("input", () => {
  if (!titleInput.value.trim()) return;
  titleInput.removeAttribute("aria-invalid");
  titleError.hidden = true;
  titleError.textContent = "";
});

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
    activity.textContent = `Показано задач: ${visibleTasks().length}`;
  });
}

window.addEventListener("storage", (event) => {
  if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) {
    tasks = readTasks();
    render();
  }
});

render();
