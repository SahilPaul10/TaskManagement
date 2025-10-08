package com.example.TaskManagement.Service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Optional;
import com.example.TaskManagement.Model.Task;
import com.example.TaskManagement.Model.User;
import com.example.TaskManagement.Repository.TaskRepository;
import com.example.TaskManagement.Repository.UserRepository;

@Service
public class UserService {
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private TaskRepository taskRepository;

    // Business logic methods for REST API
    
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public Optional<User> getUserById(int id) {
        return userRepository.findById(id);
    }

    public Optional<User> getUserByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    public static class UserValidationResult {
        private boolean isValid;
        private String errorMessage;
        private User user;

        public UserValidationResult(boolean isValid, String errorMessage, User user) {
            this.isValid = isValid;
            this.errorMessage = errorMessage;
            this.user = user;
        }

        public boolean isValid() { return isValid; }
        public String getErrorMessage() { return errorMessage; }
        public User getUser() { return user; }
    }

    public UserValidationResult createUser(String username, String password, String role) {
        // Check if username already exists
        if (userRepository.findByUsername(username).isPresent()) {
            return new UserValidationResult(false, "Username already exists", null);
        }
        
        User user = new User();
        user.setUsername(username);
        user.setPassword(password);
        user.setRole(role != null ? role : "USER");
        
        User savedUser = userRepository.save(user);
        return new UserValidationResult(true, null, savedUser);
    }

    public UserValidationResult updateUser(int id, String username, String password, String role) {
        Optional<User> optionalUser = userRepository.findById(id);
        if (!optionalUser.isPresent()) {
            return new UserValidationResult(false, "User not found", null);
        }

        User user = optionalUser.get();
        
        // Check if new username conflicts with existing users (excluding current user)
        Optional<User> conflictUser = userRepository.findByUsername(username);
        if (conflictUser.isPresent() && conflictUser.get().getUserId() != id) {
            return new UserValidationResult(false, "Username already exists", null);
        }
        
        user.setUsername(username);
        user.setPassword(password);
        user.setRole(role);
        
        User updatedUser = userRepository.save(user);
        return new UserValidationResult(true, null, updatedUser);
    }

    public boolean deleteUser(int id) {
        if (userRepository.existsById(id)) {
            // First, unassign all tasks from this user
            Optional<User> userOptional = userRepository.findById(id);
            if (userOptional.isPresent()) {
                User user = userOptional.get();
                List<Task> userTasks = taskRepository.findByAssignedTo(user);
                
                // Set assignedTo to null for all tasks assigned to this user
                for (Task task : userTasks) {
                    task.setAssignedTo(null);
                    taskRepository.save(task);
                }
            }
            
            // Now delete the user
            userRepository.deleteById(id);
            return true;
        }
        return false;
    }

    public Optional<User> authenticateUser(String username, String password) {
        Optional<User> user = userRepository.findByUsername(username);
        if (user.isPresent() && user.get().getPassword().equals(password)) {
            return user;
        }
        return Optional.empty();
    }
    
}

