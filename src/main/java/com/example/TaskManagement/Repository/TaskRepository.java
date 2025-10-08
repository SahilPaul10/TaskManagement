package com.example.TaskManagement.Repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import com.example.TaskManagement.Model.Task;
import com.example.TaskManagement.Model.User;

public interface TaskRepository extends JpaRepository<Task, Integer> {
    List<Task> findByAssignedTo(User user);
    
    // Check if a specific task is already assigned to a specific user
    @Query("SELECT COUNT(t) > 0 FROM Task t WHERE t.taskId = :taskId AND t.assignedTo = :user")
    boolean existsByTaskIdAndAssignedTo(@Param("taskId") int taskId, @Param("user") User user);
    
    // Check if a duplicate task already exists for the same user
    @Query("SELECT COUNT(t) > 0 FROM Task t WHERE t.title = :title AND t.description = :description AND t.assignedTo = :user")
    boolean existsByTitleAndDescriptionAndAssignedTo(@Param("title") String title, @Param("description") String description, @Param("user") User user);
}

