package com.lucky.StudentManagment.repository;

import com.lucky.StudentManagment.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {
}