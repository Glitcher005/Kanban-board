const columns = {
  todo: document.getElementById('todo'),
  'in-progress': document.getElementById('in-progress'),
  done: document.getElementById('done'),
};

const addTaskButton = document.getElementById('add-task-button');
const clearBoardButton = document.getElementById('clear-board-button');
const themeToggleButton = document.getElementById('theme-toggle-button');
const newTaskInput = document.getElementById('new-task-input');
const newTaskColumn = document.getElementById('new-task-column');
const todoCount = document.getElementById('todo-count');
const inProgressCount = document.getElementById('in-progress-count');
const doneCount = document.getElementById('done-count');
const boardSummary = document.getElementById('board-summary');
const deleteZone = document.getElementById('delete-zone');
const body = document.body;

let tasks = {
  todo: [],
  'in-progress': [],
  done: [],
};

let draggedTaskId = null;
let draggedFromColumn = null;

function saveTasks() {
  localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
}

function loadTasks() {
  const stored = localStorage.getItem('kanbanTasks');
  if (!stored) {
    tasks = {
      todo: [],
      'in-progress': [],
      done: [],
    };
    saveTasks();
    return;
  }

  try {
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed === 'object') {
      tasks = {
        todo: Array.isArray(parsed.todo) ? parsed.todo : [],
        'in-progress': Array.isArray(parsed['in-progress']) ? parsed['in-progress'] : [],
        done: Array.isArray(parsed.done) ? parsed.done : [],
      };
    }
  } catch (error) {
    console.warn('Invalid saved tasks, resetting state.', error);
  }
}

function createTaskId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createTaskCard(task, columnKey) {
  const card = document.createElement('div');
  card.className = 'task-card';
  card.draggable = true;
  card.dataset.taskId = task.id;
  card.dataset.columnKey = columnKey;

  const textNode = document.createElement('div');
  textNode.textContent = task.text;
  card.appendChild(textNode);

  const actions = document.createElement('div');
  actions.className = 'task-card-actions';

  const editButton = document.createElement('button');
  editButton.className = 'action-button';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', () => editTask(task.id, columnKey));

  const deleteButton = document.createElement('button');
  deleteButton.className = 'action-button';
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', () => removeTask(task.id, columnKey));

  actions.appendChild(editButton);
  actions.appendChild(deleteButton);
  card.appendChild(actions);

  card.addEventListener('dragstart', () => {
    draggedTaskId = task.id;
    draggedFromColumn = columnKey;
    card.classList.add('dragging');
  });

  card.addEventListener('dragend', () => {
    draggedTaskId = null;
    draggedFromColumn = null;
    card.classList.remove('dragging');
  });

  return card;
}

function renderColumn(columnKey) {
  const column = columns[columnKey];
  column.innerHTML = '';

  tasks[columnKey].forEach((task) => {
    const card = createTaskCard(task, columnKey);
    column.appendChild(card);
  });
}

function renderBoard() {
  Object.keys(columns).forEach(renderColumn);
  updateCounts();
}

function addTask(text, columnKey) {
  const trimmed = text.trim();
  if (!trimmed) return;

  const task = {
    id: createTaskId(),
    text: trimmed,
  };

  tasks[columnKey].push(task);
  saveTasks();
  renderBoard();
  updateSummary();
}

function editTask(taskId, columnKey) {
  const task = tasks[columnKey].find((entry) => entry.id === taskId);
  if (!task) return;

  const updatedText = prompt('Edit task text', task.text);
  if (updatedText === null) return;

  task.text = updatedText.trim() || task.text;
  saveTasks();
  renderBoard();
}

function removeTask(taskId, columnKey) {
  const fromTasks = tasks[columnKey];
  const index = fromTasks.findIndex((entry) => entry.id === taskId);
  if (index === -1) return;

  fromTasks.splice(index, 1);
  saveTasks();
  renderBoard();
  updateSummary();
}

function moveTask(taskId, fromColumn, toColumn) {
  if (fromColumn === toColumn) return;

  const fromTasks = tasks[fromColumn];
  const taskIndex = fromTasks.findIndex((entry) => entry.id === taskId);
  if (taskIndex === -1) return;

  const [task] = fromTasks.splice(taskIndex, 1);
  tasks[toColumn].push(task);
  saveTasks();
  renderBoard();
  updateSummary();
}

addTaskButton.addEventListener('click', () => {
  addTask(newTaskInput.value, newTaskColumn.value);
  newTaskInput.value = '';
  newTaskInput.focus();
});

newTaskInput.addEventListener('keypress', (event) => {
  if (event.key === 'Enter') {
    addTask(newTaskInput.value, newTaskColumn.value);
    newTaskInput.value = '';
  }
});

clearBoardButton.addEventListener('click', () => {
  if (!confirm('Clear all tasks from the board?')) return;
  tasks = { todo: [], 'in-progress': [], done: [] };
  saveTasks();
  renderBoard();
  updateSummary();
});

Object.values(columns).forEach((column) => {
  column.addEventListener('dragover', (event) => {
    event.preventDefault();
    column.classList.add('drag-over');
  });

  column.addEventListener('dragleave', () => {
    column.classList.remove('drag-over');
  });

  column.addEventListener('drop', () => {
    column.classList.remove('drag-over');
    if (!draggedTaskId || !draggedFromColumn) return;
    moveTask(draggedTaskId, draggedFromColumn, column.dataset.status);
  });
});

deleteZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  deleteZone.classList.add('drag-over');
});

deleteZone.addEventListener('dragleave', () => {
  deleteZone.classList.remove('drag-over');
});

deleteZone.addEventListener('drop', () => {
  deleteZone.classList.remove('drag-over');
  if (!draggedTaskId || !draggedFromColumn) return;
  removeTask(draggedTaskId, draggedFromColumn);
});

function updateCounts() {
  todoCount.textContent = tasks.todo.length;
  inProgressCount.textContent = tasks['in-progress'].length;
  doneCount.textContent = tasks.done.length;
}

function updateSummary() {
  const total = tasks.todo.length + tasks['in-progress'].length + tasks.done.length;
  if (total === 0) {
    boardSummary.textContent = 'The board is empty. Add a task to get started.';
    return;
  }

  boardSummary.textContent = `${total} task${total === 1 ? '' : 's'} across all columns.`;
}

function setTheme(theme) {
  if (theme === 'dark') {
    body.classList.add('dark-mode');
    themeToggleButton.textContent = 'Light Mode';
  } else {
    body.classList.remove('dark-mode');
    themeToggleButton.textContent = 'Night Mode';
  }
  localStorage.setItem('kanbanTheme', theme);
}

function loadTheme() {
  const savedTheme = localStorage.getItem('kanbanTheme');
  setTheme(savedTheme === 'dark' ? 'dark' : 'light');
}

themeToggleButton.addEventListener('click', () => {
  const currentTheme = body.classList.contains('dark-mode') ? 'dark' : 'light';
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
});

loadTheme();
loadTasks();
renderBoard();
updateSummary();
