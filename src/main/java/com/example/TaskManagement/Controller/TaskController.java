package com.example.TaskManagement.Controller;

import com.example.TaskManagement.Model.Task;
import com.example.TaskManagement.Service.TaskService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/tasks")
@CrossOrigin(origins = "*")
public class TaskController {

    @Autowired
    private TaskService taskService;

    // Get all tasks
    @GetMapping
    public List<Task> getAllTasks() {
        return taskService.getAllTasks();
    }

    // Get task by ID
    @GetMapping("/{id}")
    public ResponseEntity<Task> getTaskById(@PathVariable int id) {
        Optional<Task> task = taskService.getTaskById(id);
        return task.map(ResponseEntity::ok)
                  .orElse(ResponseEntity.notFound().build());
    }

    // Get tasks by user ID
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Task>> getTasksByUserId(@PathVariable int userId) {
        Optional<List<Task>> tasks = taskService.getTasksByUserId(userId);
        return tasks.map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
    }
    
    // Check if a specific task is already assigned to a specific user
    @GetMapping("/check-assignment/{taskId}/{userId}")
    public ResponseEntity<Boolean> checkTaskAssignment(@PathVariable int taskId, @PathVariable int userId) {
        Optional<Boolean> result = taskService.checkTaskAssignment(taskId, userId);
        return result.map(ResponseEntity::ok)
                     .orElse(ResponseEntity.notFound().build());
    }
    
    // Check if a duplicate task already exists for a user
    @PostMapping("/check-duplicate")
    public ResponseEntity<Boolean> checkDuplicateTask(@RequestBody DuplicateCheckRequest request) {
        boolean duplicateExists = taskService.checkDuplicateTask(
            request.getTitle(), 
            request.getDescription(), 
            request.getUserId()
        );
        return ResponseEntity.ok(duplicateExists);
    }

    // Create new task
    @PostMapping
    public ResponseEntity<?> createTask(@RequestBody TaskRequest taskRequest) {
        TaskService.TaskValidationResult result = taskService.createTask(
            taskRequest.getTitle(),
            taskRequest.getDescription(),
            taskRequest.getStatus(),
            taskRequest.getDueDate(),
            taskRequest.getAssignedToUserId()
        );
        
        if (result.isValid()) {
            return ResponseEntity.ok(result.getTask());
        } else {
            return ResponseEntity.badRequest().body(new ErrorResponse(result.getErrorMessage()));
        }
    }

    // Update task
    @PutMapping("/{id}")
    public ResponseEntity<?> updateTask(@PathVariable int id, @RequestBody TaskRequest taskRequest) {
        TaskService.TaskValidationResult result = taskService.updateTask(
            id,
            taskRequest.getTitle(),
            taskRequest.getDescription(),
            taskRequest.getStatus(),
            taskRequest.getDueDate(),
            taskRequest.getAssignedToUserId()
        );
        
        if (result.isValid()) {
            return ResponseEntity.ok(result.getTask());
        } else {
            return ResponseEntity.badRequest().body(new ErrorResponse(result.getErrorMessage()));
        }
    }

    // Delete task
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable int id) {
        if (taskService.deleteTask(id)) {
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    // DTO class for task requests
    public static class TaskRequest {
        private String title;
        private String description;
        private String status;
        private LocalDate dueDate;
        private Integer assignedToUserId;

        // Getters and setters
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        
        public LocalDate getDueDate() { return dueDate; }
        public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }
        
        public Integer getAssignedToUserId() { return assignedToUserId; }
        public void setAssignedToUserId(Integer assignedToUserId) { this.assignedToUserId = assignedToUserId; }
    }
    
    // DTO class for error responses
    public static class ErrorResponse {
        private String message;
        
        public ErrorResponse(String message) {
            this.message = message;
        }
        
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
    
    // DTO class for duplicate check requests
    public static class DuplicateCheckRequest {
        private String title;
        private String description;
        private Integer userId;
        
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        
        public Integer getUserId() { return userId; }
        public void setUserId(Integer userId) { this.userId = userId; }
    }
}