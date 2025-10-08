
package com.example.TaskManagement.Service;

import com.example.TaskManagement.Model.Task;
import com.example.TaskManagement.Model.User;
import com.example.TaskManagement.Repository.TaskRepository;
import com.example.TaskManagement.Repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class TaskService {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private UserRepository userRepository;

    // Business logic methods for REST API

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public Optional<Task> getTaskById(int id) {
        return taskRepository.findById(id);
    }

    public Optional<List<Task>> getTasksByUserId(int userId) {
        Optional<User> user = userRepository.findById(userId);
        if (user.isPresent()) {
            List<Task> tasks = taskRepository.findByAssignedTo(user.get());
            return Optional.of(tasks);
        }
        return Optional.empty();
    }

    public Optional<Boolean> checkTaskAssignment(int taskId, int userId) {
        Optional<User> user = userRepository.findById(userId);
        if (user.isPresent()) {
            boolean isAssigned = taskRepository.existsByTaskIdAndAssignedTo(taskId, user.get());
            return Optional.of(isAssigned);
        }
        return Optional.empty();
    }

    public boolean checkDuplicateTask(String title, String description, Integer userId) {
        if (userId != null) {
            Optional<User> user = userRepository.findById(userId);
            if (user.isPresent()) {
                return taskRepository.existsByTitleAndDescriptionAndAssignedTo(title, description, user.get());
            }
        }
        return false;
    }

    public static class TaskValidationResult {
        private boolean isValid;
        private String errorMessage;
        private Task task;

        public TaskValidationResult(boolean isValid, String errorMessage, Task task) {
            this.isValid = isValid;
            this.errorMessage = errorMessage;
            this.task = task;
        }

        public boolean isValid() { return isValid; }
        public String getErrorMessage() { return errorMessage; }
        public Task getTask() { return task; }
    }

    public TaskValidationResult createTask(String title, String description, String status, LocalDate dueDate, Integer assignedToUserId) {
        // Check for duplicate task if user is assigned
        if (assignedToUserId != null) {
            Optional<User> userOpt = userRepository.findById(assignedToUserId);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                
                // Check if identical task already exists for this user
                boolean duplicateExists = taskRepository.existsByTitleAndDescriptionAndAssignedTo(title, description, user);
                
                if (duplicateExists) {
                    return new TaskValidationResult(false, "A task with the same title and description is already assigned to this user.", null);
                }
            }
        }
        
        Task task = new Task();
        task.setTitle(title);
        task.setDescription(description);
        task.setStatus(status != null ? status : "Pending");
        task.setDueDate(dueDate);
        
        // Handle assignment during creation
        if (assignedToUserId != null) {
            Optional<User> userOpt = userRepository.findById(assignedToUserId);
            if (userOpt.isPresent()) {
                task.setAssignedTo(userOpt.get());
            }
        }
        
        Task savedTask = taskRepository.save(task);
        return new TaskValidationResult(true, null, savedTask);
    }

    public TaskValidationResult updateTask(int id, String title, String description, String status, LocalDate dueDate, Integer assignedToUserId) {
        Optional<Task> optionalTask = taskRepository.findById(id);
        if (!optionalTask.isPresent()) {
            return new TaskValidationResult(false, "Task not found", null);
        }

        Task task = optionalTask.get();
        task.setTitle(title);
        task.setDescription(description);
        task.setStatus(status);
        task.setDueDate(dueDate);
        
        if (assignedToUserId != null) {
            Optional<User> userOpt = userRepository.findById(assignedToUserId);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                
                // Check if this task is already assigned to this user (and it's a different assignment)
                if (task.getAssignedTo() == null || task.getAssignedTo().getUserId() != user.getUserId()) {
                    if (taskRepository.existsByTaskIdAndAssignedTo(task.getTaskId(), user)) {
                        return new TaskValidationResult(false, "This task is already assigned to the selected user.", null);
                    }
                }
                
                task.setAssignedTo(user);
            }
        } else {
            task.setAssignedTo(null); // Unassign task
        }
        
        Task updatedTask = taskRepository.save(task);
        return new TaskValidationResult(true, null, updatedTask);
    }

    public boolean deleteTask(int id) {
        if (taskRepository.existsById(id)) {
            taskRepository.deleteById(id);
            return true;
        }
        return false;
    }
    
}
