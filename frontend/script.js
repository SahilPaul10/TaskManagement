// API Base URL
const API_BASE_URL = 'http://localhost:8080/api';

// Global variables
let currentUser = null;
let allTasks = [];
let allUsers = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is already logged in (stored in localStorage)
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showMainContent();
    }

    // Set up event listeners
    setupEventListeners();
});

// Set up all event listeners
function setupEventListeners() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Register form
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    
    // Task form
    document.getElementById('taskFormElement').addEventListener('submit', handleTaskSubmit);
}

function scrollToEditForm() {
    const editForm = document.getElementById('edit-task-form');
    if (editForm) {
        editForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// Attach scroll to edit form on edit button click
function attachEditButtonScroll() {
    // Assuming edit buttons have a class 'edit-btn' on each task card
    const editButtons = document.querySelectorAll('.edit-btn');
    editButtons.forEach(btn => {
        btn.addEventListener('click', scrollToEditForm);
    });
}

// Call this after tasks are rendered
attachEditButtonScroll();
// If tasks are dynamically rendered, call attachEditButtonScroll() after rendering

// Authentication functions
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/users/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });
        
        if (response.ok) {
            currentUser = await response.json();
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showMainContent();
            showAlert('Login successful!', 'success');
        } else {
            showAlert('Invalid username or password', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('Login failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const username = document.getElementById('regUsername').value;
    const password = document.getElementById('regPassword').value;
    const role = "USER"; // All new registrations are USER role only
    
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/users`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password, role })
        });
        
        if (response.ok) {
            showAlert('Registration successful! Please login.', 'success');
            showLoginForm();
            document.getElementById('registerForm').reset();
        } else {
            showAlert('Registration failed. Username might already exist.', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showAlert('Registration failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    document.getElementById('loginSection').style.display = 'flex';
    document.getElementById('mainContent').style.display = 'none';
    document.getElementById('userInfo').style.display = 'none';
    document.getElementById('loginForm').reset();
}

// UI Navigation functions
function showLoginForm() {
    document.getElementById('loginSection').style.display = 'flex';
    document.getElementById('registerSection').style.display = 'none';
}

function showRegisterForm() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('registerSection').style.display = 'flex';
}

function showMainContent() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('registerSection').style.display = 'none';
    document.getElementById('mainContent').style.display = 'block';
    document.getElementById('userInfo').style.display = 'flex';
    
    // Update welcome message
    document.getElementById('welcomeMessage').textContent = `Welcome, ${currentUser.username} (${currentUser.role})`;
    
    // Setup role-based UI
    setupRoleBasedUI();
    
    // Load initial data
    loadTasks();
    if (currentUser.role === 'ADMIN') {
        loadUsers();
    }
}

function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active class from all tab buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    if (tabName === 'users') {
        document.getElementById('usersContent').classList.add('active');
        loadUsers(); // Load users when tab is opened
    } else {
        document.getElementById(tabName + 'Tab').classList.add('active');
    }
    
    // Add active class to clicked button
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    // Load data for the selected tab
    if (tabName === 'tasks') {
        loadTasks();
    } else if (tabName === 'users') {
        loadUsers();
    }
}

// Task Management Functions
async function loadTasks() {
    try {
        showLoading(true);
        
        if (currentUser.role === 'ADMIN') {
            // Admin can see all tasks
            const response = await fetch(`${API_BASE_URL}/tasks`);
            if (response.ok) {
                allTasks = await response.json();
                filterTasks(); // Apply current filters
            } else {
                showAlert('Failed to load tasks', 'error');
            }
        } else {
            // Regular users only see their assigned tasks
            const response = await fetch(`${API_BASE_URL}/tasks/user/${currentUser.userId}`);
            if (response.ok) {
                allTasks = await response.json();
                filterTasks(); // Apply status filters only
            } else {
                showAlert('Failed to load your tasks', 'error');
            }
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
        showAlert('Failed to load tasks', 'error');
    } finally {
        showLoading(false);
    }
}

// Load tasks for a specific user
async function loadMyTasks() {
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/tasks/user/${currentUser.userId}`);
        if (response.ok) {
            const myTasks = await response.json();
            displayTasks(myTasks);
        } else {
            showAlert('Failed to load your tasks', 'error');
        }
    } catch (error) {
        console.error('Error loading user tasks:', error);
        showAlert('Failed to load your tasks', 'error');
    } finally {
        showLoading(false);
    }
}

// Check if a specific task is already assigned to a user
async function checkTaskAlreadyAssignedToUser(taskId, userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/check-assignment/${taskId}/${userId}`);
        if (response.ok) {
            return await response.json();
        }
        return false;
    } catch (error) {
        console.error('Error checking task assignment:', error);
        return false;
    }
}

// Check if a duplicate task already exists for a user
async function checkDuplicateTask(title, description, userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/check-duplicate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                title: title,
                description: description,
                userId: userId
            })
        });
        if (response.ok) {
            return await response.json();
        }
        return false;
    } catch (error) {
        console.error('Error checking duplicate task:', error);
        return false;
    }
}

// Check if a user has any tasks (for display purposes)
async function checkUserHasTask(userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/user/${userId}`);
        if (response.ok) {
            const userTasks = await response.json();
            // Check if user has any tasks assigned
            return userTasks.length > 0;
        }
        return false;
    } catch (error) {
        console.error('Error checking user tasks:', error);
        return false;
    }
}

// Get the count of tasks assigned to a user
async function getUserTaskCount(userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/user/${userId}`);
        if (response.ok) {
            const userTasks = await response.json();
            return userTasks.length;
        }
        return 0;
    } catch (error) {
        console.error('Error getting user task count:', error);
        return 0;
    }
}

function displayTasks(tasks) {
    const container = document.getElementById('tasksList');
    
    if (tasks.length === 0) {
        container.innerHTML = '<div class="text-center text-muted">No tasks found</div>';
        return;
    }
    
    container.innerHTML = tasks.map(task => {
        const isMyTask = task.assignedTo && task.assignedTo.userId === currentUser.userId;
        
        // For regular users, don't show assignment info since all tasks are theirs
        // For admin, show full assignment details
        let assignedToText = 'Unassigned';
        let showMyTaskBadge = false;
        
        if (currentUser.role === 'ADMIN') {
            assignedToText = task.assignedTo ? 
                (isMyTask ? `${task.assignedTo.username} (You)` : task.assignedTo.username) : 
                'Unassigned';
            showMyTaskBadge = isMyTask;
        } else {
            // For regular users, don't show assignment info
            assignedToText = 'Assigned to you';
        }
        
        const isUnassigned = !task.assignedTo || task.assignedTo === null;
        
        return `
        <div class="task-card ${isMyTask && currentUser.role === 'ADMIN' ? 'my-task' : ''} ${isUnassigned && currentUser.role === 'ADMIN' ? 'unassigned-task' : ''}">
            <h3>${escapeHtml(task.title)} ${showMyTaskBadge ? '<span class="my-task-badge">My Task</span>' : ''} ${isUnassigned && currentUser.role === 'ADMIN' ? '<span class="unassigned-badge">Unassigned</span>' : ''}</h3>
            <div class="task-meta">
                <span><strong>Status:</strong> <span class="status-badge status-${task.status.toLowerCase().replace('-', '')}">${task.status}</span></span>
                <span><strong>Due Date:</strong> ${task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span>
                ${currentUser.role === 'ADMIN' ? `<span><strong>Assigned to:</strong> ${assignedToText}</span>` : ''}
            </div>
            <p>${escapeHtml(task.description || 'No description')}</p>
            <div class="task-actions">
                ${getTaskActionButtons(task)}
            </div>
        </div>
        `;
    }).join('');
}

function canEditTask(task) {
    return currentUser.role === 'ADMIN' || (task.assignedTo && task.assignedTo.userId === currentUser.userId);
}

function canDeleteTask(task) {
    return currentUser.role === 'ADMIN' || (task.assignedTo && task.assignedTo.userId === currentUser.userId);
}

function getUserActionButtons(user) {
    if (currentUser.role === 'ADMIN') {
        // Admin gets user management functionality (without edit)
        let buttons = '';
        buttons += `<button onclick="viewUserDetails(${user.userId})" class="btn btn-secondary btn-small">View Details</button>`;
        buttons += `<button onclick="viewUserTasks(${user.userId})" class="btn btn-info btn-small">View Tasks</button>`;
        
        // Don't allow deleting yourself
        if (user.userId !== currentUser.userId) {
            buttons += `<button onclick="deleteUser(${user.userId})" class="btn btn-danger btn-small">Delete</button>`;
        }
        return buttons;
    } else {
        // Regular users have no user management capabilities
        return '';
    }
}

function getTaskActionButtons(task) {
    if (currentUser.role === 'ADMIN') {
        // Admin gets full edit and delete functionality
        let buttons = '';
        if (canEditTask(task)) {
            buttons += `<button onclick="editTask(${task.taskId})" class="btn btn-primary btn-small">Edit</button>`;
        }
        if (canDeleteTask(task)) {
            buttons += `<button onclick="deleteTask(${task.taskId})" class="btn btn-danger btn-small">Delete</button>`;
        }
        return buttons;
    } else {
        // Regular users can edit and delete their own tasks
        if (task.assignedTo && task.assignedTo.userId === currentUser.userId) {
            return `
                <button onclick="editTask(${task.taskId})" class="btn btn-primary btn-small">Edit</button>
                <button onclick="viewTask(${task.taskId})" class="btn btn-secondary btn-small">View Details</button>
                <button onclick="deleteTask(${task.taskId})" class="btn btn-danger btn-small">Delete</button>
            `;
        }
        return '';
    }
}

function filterTasks() {
    let filteredTasks = allTasks;
    
    if (currentUser.role === 'ADMIN') {
        // Admin can filter by view (all vs unassigned tasks)
        const statusFilter = document.getElementById('statusFilter') ? document.getElementById('statusFilter').value : '';
        const viewFilter = document.getElementById('taskViewFilter') ? document.getElementById('taskViewFilter').value : 'all';
        
        if (viewFilter === 'unassigned') {
            filteredTasks = filteredTasks.filter(task => 
                !task.assignedTo || task.assignedTo === null
            );
        }
        
        // Filter by status (admin only)
        if (statusFilter) {
            filteredTasks = filteredTasks.filter(task => task.status === statusFilter);
        }
    }
    // For regular users, show all their tasks without any filters
    
    displayTasks(filteredTasks);
}

// Setup UI based on user role
function setupRoleBasedUI() {
    const taskHeaderButtons = document.getElementById('taskHeaderButtons');
    const taskFilterSection = document.getElementById('taskFilterSection');
    
    if (currentUser.role === 'ADMIN') {
        // Admin can see Users tab
        document.getElementById('usersTab').style.display = 'block';
        
        // Setup user section UI
        setupUserSectionUI();
        
        // Admin header buttons
        taskHeaderButtons.innerHTML = `
            <button onclick="showAllTasks()" class="btn btn-secondary btn-small">All Tasks</button>
            <button onclick="showUnassignedTasks()" class="btn btn-warning btn-small">Unassigned Tasks</button>
            <button onclick="showTaskForm()" class="btn btn-primary">Add New Task</button>
        `;
        
        // Admin filter options
        taskFilterSection.innerHTML = `
            <label for="taskViewFilter">View:</label>
            <select id="taskViewFilter" onchange="filterTasks()">
                <option value="all">All Tasks</option>
                <option value="unassigned">Unassigned Tasks</option>
            </select>
            
            <label for="statusFilter">Filter by Status:</label>
            <select id="statusFilter" onchange="filterTasks()">
                <option value="">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Completed">Completed</option>
            </select>
        `;
    } else {
        // Regular user - hide Users tab
        document.getElementById('usersTab').style.display = 'none';
        
        // User header with task creation button
        taskHeaderButtons.innerHTML = `
            <span class="user-info-text">Your Tasks</span>
            <button onclick="showTaskForm()" class="btn btn-primary">Add New Task</button>
        `;
        
        // Simple filter for users
        taskFilterSection.innerHTML = `
            <label for="statusFilter">Filter by Status:</label>
            <select id="statusFilter" onchange="filterTasks()">
                <option value="">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In-Progress">In-Progress</option>
                <option value="Completed">Completed</option>
            </select>
        `;
    }
}

// Setup User Section UI (matching task section pattern)
function setupUserSectionUI() {
    const userHeaderButtons = document.getElementById('userHeaderButtons');
    const userFilterSection = document.getElementById('userFilterSection');
    
    if (currentUser.role === 'ADMIN') {
        // Admin header buttons for user management
        userHeaderButtons.innerHTML = `
            <button onclick="showAllUsers()" class="btn btn-secondary btn-small">All Users</button>
            <button onclick="showAdminUsers()" class="btn btn-secondary btn-small">Admins</button>
            <button onclick="showRegularUsers()" class="btn btn-warning btn-small">Regular Users</button>
        `;
        
        // Admin filter options for users
        userFilterSection.innerHTML = `
            <label for="userViewFilter">View:</label>
            <select id="userViewFilter" onchange="filterUsers()">
                <option value="all">All Users</option>
                <option value="admin">Admins Only</option>
                <option value="user">Regular Users</option>
            </select>
            
            <label for="userStatusFilter">Filter by Status:</label>
            <select id="userStatusFilter" onchange="filterUsers()">
                <option value="">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
            </select>
            
            <label for="userSearchInput">Search:</label>
            <input type="text" id="userSearchInput" placeholder="Search users..." oninput="filterUsers()" class="search-input">
        `;
    }
}

// Quick action functions for user management (for admin only)
function showAllUsers() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('userViewFilter').value = 'all';
    document.getElementById('userStatusFilter').value = '';
    document.getElementById('userSearchInput').value = '';
    filterUsers();
}

function showAdminUsers() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('userViewFilter').value = 'admin';
    document.getElementById('userStatusFilter').value = '';
    filterUsers();
}

function showRegularUsers() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('userViewFilter').value = 'user';
    document.getElementById('userStatusFilter').value = '';
    filterUsers();
}

// Quick action functions (for admin only)
function showAllTasks() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('taskViewFilter').value = 'all';
    document.getElementById('statusFilter').value = '';
    filterTasks();
}

function showMyTasks() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('taskViewFilter').value = 'my';
    document.getElementById('statusFilter').value = '';
    filterTasks();
}

function showUnassignedTasks() {
    if (currentUser.role !== 'ADMIN') return;
    document.getElementById('taskViewFilter').value = 'unassigned';
    document.getElementById('statusFilter').value = '';
    filterTasks();
}

function showTaskForm() {
    document.getElementById('taskForm').style.display = 'block';
    document.getElementById('taskFormTitle').textContent = 'Add New Task';
    document.getElementById('taskFormElement').reset();
    document.getElementById('taskId').value = '';
    
    if (currentUser.role === 'ADMIN') {
        // Admin can assign to any user
        loadUsersForSelect();
        document.getElementById('taskAssignedTo').closest('.form-group').style.display = 'block';
    } else {
        // Regular user can only create tasks for themselves
        const assignedToSelect = document.getElementById('taskAssignedTo');
        assignedToSelect.innerHTML = `<option value="${currentUser.userId}" selected>${currentUser.username} (You)</option>`;
        assignedToSelect.closest('.form-group').style.display = 'none'; // Hide the assignment field
    }
}

function hideTaskForm() {
    document.getElementById('taskForm').style.display = 'none';
    
    // Reset form fields to editable state (in case they were made read-only)
    document.getElementById('taskTitle').readOnly = false;
    document.getElementById('taskDescription').readOnly = false;
    document.getElementById('taskStatus').disabled = false;
    document.getElementById('taskDueDate').readOnly = false;
    
    // Show assignment field again
    const assignmentField = document.getElementById('taskAssignedTo').closest('.form-group');
    if (assignmentField) {
        assignmentField.style.display = 'block';
    }
    
    // Reset form buttons
    document.querySelector('.form-actions').innerHTML = `
        <button type="submit" class="btn btn-primary">Save Task</button>
        <button type="button" onclick="hideTaskForm()" class="btn btn-secondary">Cancel</button>
    `;
}

async function loadUsersForSelect() {
    try {
        const response = await fetch(`${API_BASE_URL}/users`);
        if (response.ok) {
            const users = await response.json();
            const select = document.getElementById('taskAssignedTo');
            select.innerHTML = '<option value="">Select User</option>';
            
            // Check each user's task count (exclude admin users)
            for (const user of users) {
                // Skip admin users from the dropdown
                if (user.role === 'ADMIN') {
                    continue;
                }
                const taskCount = await getUserTaskCount(user.userId);
                const statusText = taskCount > 0 ? ` (${taskCount} task${taskCount > 1 ? 's' : ''})` : ' (Available)';
                select.innerHTML += `<option value="${user.userId}">${user.username}${statusText}</option>`;
            }
        }
    } catch (error) {
        console.error('Error loading users for select:', error);
    }
}

async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('taskId').value;
    const assignedToUserId = document.getElementById('taskAssignedTo').value;
    
    // Check for duplicate tasks or reassignment issues
    if (assignedToUserId && currentUser.role === 'ADMIN') {
        const title = document.getElementById('taskTitle').value;
        const description = document.getElementById('taskDescription').value;
        
        if (!taskId) {
            // NEW TASK: Check if identical task already exists for this user
            const duplicateExists = await checkDuplicateTask(title, description, assignedToUserId);
            if (duplicateExists) {
                const assignedUser = allUsers.find(u => u.userId == assignedToUserId);
                const userName = assignedUser ? assignedUser.username : 'Selected user';
                showAlert(`A task with the same title and description is already assigned to ${userName}. Cannot create duplicate tasks.`, 'error');
                return;
            }
        } else {
            // EXISTING TASK: Check for reassignment issues
            const currentTask = allTasks.find(t => t.taskId == taskId);
            const currentlyAssignedUserId = currentTask ? (currentTask.assignedTo ? currentTask.assignedTo.userId : null) : null;
            
            if (currentlyAssignedUserId != assignedToUserId) {
                // Task being reassigned to different user - check if new user already has this exact task
                const taskAlreadyAssigned = await checkTaskAlreadyAssignedToUser(taskId, assignedToUserId);
                if (taskAlreadyAssigned) {
                    const assignedUser = allUsers.find(u => u.userId == assignedToUserId);
                    const userName = assignedUser ? assignedUser.username : 'Selected user';
                    showAlert(`This task is already assigned to ${userName}. Cannot assign the same task to the same user twice.`, 'error');
                    return;
                }
            }
        }
    }
    
    const taskData = {
        title: document.getElementById('taskTitle').value,
        description: document.getElementById('taskDescription').value,
        status: document.getElementById('taskStatus').value,
        dueDate: document.getElementById('taskDueDate').value || null,
        assignedToUserId: assignedToUserId || null
    };
    
    try {
        showLoading(true);
        const url = taskId ? `${API_BASE_URL}/tasks/${taskId}` : `${API_BASE_URL}/tasks`;
        const method = taskId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData)
        });
        
        if (response.ok) {
            showAlert(taskId ? 'Task updated successfully!' : 'Task created successfully!', 'success');
            hideTaskForm();
            loadTasks();
        } else {
            showAlert('Failed to save task', 'error');
        }
    } catch (error) {
        console.error('Error saving task:', error);
        showAlert('Failed to save task', 'error');
    } finally {
        showLoading(false);
    }
}

async function editTask(taskId) {
    const task = allTasks.find(t => t.taskId === taskId);
    if (!task) return;
    // Check if user can edit this task
    if (currentUser.role !== 'ADMIN' && task.assignedTo?.userId !== currentUser.userId) {
        showAlert('You can only edit tasks assigned to you', 'error');
        return;
    }
    document.getElementById('taskForm').style.display = 'block';
    document.getElementById('taskFormTitle').textContent = 'Edit Task';
    document.getElementById('taskId').value = task.taskId;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description || '';
    document.getElementById('taskStatus').value = task.status;
    document.getElementById('taskDueDate').value = task.dueDate || '';
    if (currentUser.role === 'ADMIN') {
        // Admin can change assignment
        await loadUsersForSelect();
        if (task.assignedTo) {
            document.getElementById('taskAssignedTo').value = task.assignedTo.userId;
        }
        document.getElementById('taskAssignedTo').closest('.form-group').style.display = 'block';
    } else {
        // Regular user cannot change assignment
        const assignedToSelect = document.getElementById('taskAssignedTo');
        assignedToSelect.innerHTML = `<option value="${currentUser.userId}" selected>${currentUser.username} (You)</option>`;
        assignedToSelect.closest('.form-group').style.display = 'none';
    }
    // Scroll to the edit form after it is shown
    const editForm = document.getElementById('edit-task-form') || document.getElementById('taskForm');
    if (editForm) {
        editForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

async function viewTask(taskId) {
    const task = allTasks.find(t => t.taskId === taskId);
    if (!task) return;
    
    // Show task details in view-only mode
    document.getElementById('taskForm').style.display = 'block';
    document.getElementById('taskFormTitle').textContent = 'Task Details';
    document.getElementById('taskId').value = task.taskId;
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description || '';
    document.getElementById('taskStatus').value = task.status;
    document.getElementById('taskDueDate').value = task.dueDate || '';
    
    // For regular users, make fields read-only and hide assignment
    if (currentUser.role !== 'ADMIN') {
        document.getElementById('taskTitle').readOnly = true;
        document.getElementById('taskDescription').readOnly = true;
        document.getElementById('taskStatus').disabled = true;
        document.getElementById('taskDueDate').readOnly = true;
        
        // Hide assignment field for regular users
        const assignmentField = document.getElementById('taskAssignedTo').closest('.form-group');
        if (assignmentField) {
            assignmentField.style.display = 'none';
        }
        
        // Change form buttons for view mode
        document.querySelector('.form-actions').innerHTML = `
            <button type="button" onclick="hideTaskForm()" class="btn btn-secondary">Close</button>
        `;
    } else {
        await loadUsersForSelect();
        if (task.assignedTo) {
            document.getElementById('taskAssignedTo').value = task.assignedTo.userId;
        }
    }
}

async function deleteTask(taskId) {
    const task = allTasks.find(t => t.taskId === taskId);
    if (!task) return;
    
    // Check if user can delete this task
    if (!canDeleteTask(task)) {
        showAlert('You can only delete tasks assigned to you', 'error');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showAlert('Task deleted successfully!', 'success');
            loadTasks();
        } else {
            showAlert('Failed to delete task', 'error');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        showAlert('Failed to delete task', 'error');
    } finally {
        showLoading(false);
    }
}

// User Management Functions (Admin only)
async function loadUsers() {
    if (currentUser.role !== 'ADMIN') return;
    
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/users`);
        if (response.ok) {
            allUsers = await response.json();
            displayUsers(allUsers);
        } else {
            showAlert('Failed to load users', 'error');
        }
    } catch (error) {
        console.error('Error loading users:', error);
        showAlert('Failed to load users', 'error');
    } finally {
        showLoading(false);
    }
}

async function displayUsers(users) {
    const container = document.getElementById('usersList');
    
    if (users.length === 0) {
        container.innerHTML = '<div class="text-center text-muted">No users found</div>';
        return;
    }
    
    // Check task count for each user
    const userCards = await Promise.all(users.map(async (user) => {
        const taskCount = await getUserTaskCount(user.userId);
        const isCurrentUser = user.userId === currentUser.userId;
        const isAdmin = user.role === 'ADMIN';
        
        return `
        <div class="user-card ${isCurrentUser ? 'current-user' : ''} ${isAdmin ? 'admin-user' : ''}">
            <h3>${escapeHtml(user.username)} ${isCurrentUser ? '<span class="current-user-badge">You</span>' : ''} ${isAdmin ? '<span class="admin-badge">Admin</span>' : ''}</h3>
            <div class="user-meta">
                <span><strong>Role:</strong> <span class="status-badge status-${user.role.toLowerCase()}">${user.role}</span></span>
                <span><strong>Status:</strong> Active</span>
                <span><strong>Tasks:</strong> ${taskCount > 0 ? `${taskCount} Active Task${taskCount > 1 ? 's' : ''}` : 'No Active Tasks'}</span>
            </div>
            <p>${taskCount > 0 ? `Currently working on ${taskCount} task${taskCount > 1 ? 's' : ''}` : 'Available for new task assignments'}</p>
            <div class="user-actions">
                ${getUserActionButtons(user)}
            </div>
        </div>
        `;
    }));
    
    container.innerHTML = userCards.join('');
}

// Toggle user dropdown menu
function toggleUserDropdown(userId, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    const dropdown = document.getElementById(`dropdown-${userId}`);
    if (!dropdown) {
        console.error(`Dropdown not found for user ${userId}`);
        return;
    }
    
    const button = dropdown.parentElement.querySelector('.dropdown-btn');
    const allDropdowns = document.querySelectorAll('.dropdown-menu');
    const allButtons = document.querySelectorAll('.dropdown-btn');
    
    // Close all other dropdowns and remove active state from buttons
    allDropdowns.forEach(d => {
        if (d.id !== `dropdown-${userId}`) {
            d.classList.remove('show');
        }
    });
    allButtons.forEach(b => {
        if (b !== button) {
            b.classList.remove('active');
        }
    });
    
    // Toggle current dropdown
    const isCurrentlyVisible = dropdown.classList.contains('show');
    dropdown.classList.toggle('show', !isCurrentlyVisible);
    button.classList.toggle('active', !isCurrentlyVisible);
    
    console.log(`Dropdown ${userId} is now ${!isCurrentlyVisible ? 'visible' : 'hidden'}`);
}

// Close dropdowns when clicking outside
document.addEventListener('click', function(event) {
    // Check if click is inside dropdown or on dropdown button
    const isDropdownButton = event.target.closest('.dropdown-btn');
    const isDropdownMenu = event.target.closest('.dropdown-menu');
    
    if (!isDropdownButton && !isDropdownMenu) {
        const dropdowns = document.querySelectorAll('.dropdown-menu');
        const buttons = document.querySelectorAll('.dropdown-btn');
        
        dropdowns.forEach(dropdown => {
            dropdown.classList.remove('show');
        });
        buttons.forEach(button => {
            button.classList.remove('active');
        });
    }
});

// View user details
async function viewUserDetails(userId) {
    const user = allUsers.find(u => u.userId === userId);
    if (!user) return;
    
    const taskCount = await getUserTaskCount(userId);
    const tasks = await getUserTasks(userId);
    
    const tasksList = tasks.length > 0 ? 
        tasks.map(task => `<li>${task.title} - <span class="status-${task.status.toLowerCase()}">${task.status}</span></li>`).join('') :
        '<li class="no-tasks">No tasks assigned</li>';
    
    const modalContent = `
        <div class="user-details-modal">
            <h2><i class="fas fa-user"></i> User Details</h2>
            <div class="user-info">
                <div class="info-row">
                    <strong>Username:</strong> ${escapeHtml(user.username)}
                </div>
                <div class="info-row">
                    <strong>User ID:</strong> ${user.userId}
                </div>
                <div class="info-row">
                    <strong>Role:</strong> <span class="role-badge role-${user.role.toLowerCase()}">${user.role}</span>
                </div>
                <div class="info-row">
                    <strong>Task Count:</strong> ${taskCount}
                </div>
                <div class="info-row">
                    <strong>Status:</strong> ${taskCount > 0 ? `Active (${taskCount} task${taskCount > 1 ? 's' : ''})` : 'Available'}
                </div>
            </div>
            <div class="user-tasks">
                <h3><i class="fas fa-tasks"></i> Assigned Tasks</h3>
                <ul class="tasks-list">
                    ${tasksList}
                </ul>
            </div>
            <div class="modal-actions">
                <button onclick="closeModal()" class="btn btn-secondary">Close</button>
            </div>
        </div>
    `;
    
    showModal(modalContent);
    toggleUserDropdown(userId); // Close dropdown
}

// View user tasks
async function viewUserTasks(userId) {
    const user = allUsers.find(u => u.userId === userId);
    if (!user) return;
    
    const tasks = await getUserTasks(userId);
    
    const tasksList = tasks.length > 0 ? 
        tasks.map(task => `
            <div class="task-item">
                <h4>${escapeHtml(task.title)}</h4>
                <p>${escapeHtml(task.description)}</p>
                <div class="task-meta">
                    <span class="status-badge status-${task.status.toLowerCase()}">${task.status}</span>
                    ${task.dueDate ? `<span class="due-date"><i class="fas fa-calendar"></i> ${task.dueDate}</span>` : ''}
                </div>
            </div>
        `).join('') :
        '<div class="no-tasks">No tasks assigned to this user</div>';
    
    const modalContent = `
        <div class="user-tasks-modal">
            <h2><i class="fas fa-tasks"></i> Tasks for ${escapeHtml(user.username)}</h2>
            <div class="tasks-container">
                ${tasksList}
            </div>
            <div class="modal-actions">
                <button onclick="closeModal()" class="btn btn-secondary">Close</button>
            </div>
        </div>
    `;
    
    showModal(modalContent);
    toggleUserDropdown(userId); // Close dropdown
}

// Get user tasks
async function getUserTasks(userId) {
    try {
        const response = await fetch(`${API_BASE_URL}/tasks/user/${userId}`);
        if (response.ok) {
            return await response.json();
        }
        return [];
    } catch (error) {
        console.error('Error fetching user tasks:', error);
        return [];
    }
}

// Show modal
function showModal(content) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal-content">
            ${content}
        </div>
    `;
    document.body.appendChild(modal);
    
    // Close on overlay click
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeModal();
        }
    });
}

// Close modal
function closeModal() {
    const modal = document.querySelector('.modal-overlay');
    if (modal) {
        modal.remove();
    }
}







async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
        showLoading(true);
        const response = await fetch(`${API_BASE_URL}/users/${userId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showAlert('User deleted successfully!', 'success');
            loadUsers();
        } else {
            showAlert('Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showAlert('Failed to delete user', 'error');
    } finally {
        showLoading(false);
    }
}

// Utility Functions
function showLoading(show) {
    document.getElementById('loadingSpinner').style.display = show ? 'flex' : 'none';
}

function showAlert(message, type) {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    // Create new alert
    const alert = document.createElement('div');
    alert.className = `alert alert-${type === 'error' ? 'error' : 'success'}`;
    alert.textContent = message;
    
    // Insert at the top of main content or login section
    const targetContainer = document.getElementById('mainContent').style.display !== 'none' 
        ? document.getElementById('mainContent').querySelector('.container')
        : document.querySelector('.login-container');
    
    if (targetContainer) {
        targetContainer.insertBefore(alert, targetContainer.firstChild);
        
        // Remove alert after 5 seconds
        setTimeout(() => {
            alert.remove();
        }, 5000);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// User management utility functions
function refreshUserList() {
    loadUsers();
}

// Filter users function (matching task filtering pattern)
function filterUsers() {
    if (!allUsers) return;
    
    const viewFilter = document.getElementById('userViewFilter')?.value || 'all';
    const statusFilter = document.getElementById('userStatusFilter')?.value || '';
    const searchTerm = document.getElementById('userSearchInput')?.value.toLowerCase() || '';
    
    let filteredUsers = [...allUsers];
    
    // Filter by view type
    if (viewFilter === 'admin') {
        filteredUsers = filteredUsers.filter(user => user.role === 'ADMIN');
    } else if (viewFilter === 'user') {
        filteredUsers = filteredUsers.filter(user => user.role === 'USER');
    }
    
    // Filter by status (if we had status in backend, we'd use it here)
    // For now, we'll treat all users as Active
    if (statusFilter === 'Inactive') {
        filteredUsers = []; // No inactive users for now
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredUsers = filteredUsers.filter(user => 
            user.username.toLowerCase().includes(searchTerm) ||
            user.role.toLowerCase().includes(searchTerm)
        );
    }
    
    displayUsers(filteredUsers);
}

// Legacy filter functions for compatibility
function filterUsersByRole(role) {
    if (role === 'ALL') showAllUsers();
    else if (role === 'ADMIN') showAdminUsers();
    else if (role === 'USER') showRegularUsers();
}

function searchUsers(searchTerm) {
    const searchInput = document.getElementById('userSearchInput');
    if (searchInput) {
        searchInput.value = searchTerm;
        filterUsers();
    }
}