package com.example.TaskManagement;

import com.example.TaskManagement.Model.User;
import com.example.TaskManagement.Repository.UserRepository;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

@SpringBootApplication
public class TaskManagementApplication {

	public static void main(String[] args) {
        // Run as web application
        ConfigurableApplicationContext context = SpringApplication.run(TaskManagementApplication.class, args);

        // Ensure an ADMIN exists for initial setup
        UserRepository userRepository = context.getBean(UserRepository.class);
        userRepository.findByUsername("admin").orElseGet(() -> {
            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword("admin"); // Simple password for development
            admin.setRole("ADMIN");
            userRepository.save(admin);
            System.out.println("✅ Default admin user created:");
            System.out.println("   Username: admin");
            System.out.println("   Password: admin");
            System.out.println("   Role: ADMIN");
            return admin;
        });

        System.out.println("🚀 Task Management System started successfully!");
        System.out.println("📖 Backend API running at: http://localhost:8080");
        System.out.println("🌐 Open your frontend HTML file to access the web interface");
        System.out.println("📄 Frontend location: frontend/index.html");
    }
}
