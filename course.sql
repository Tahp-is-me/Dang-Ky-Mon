
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `course` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `course`;
DROP TABLE IF EXISTS `academic_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `academic_results` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `course_id` int NOT NULL,
  `section_id` int DEFAULT NULL,
  `total_score` decimal(4,2) DEFAULT NULL,
  `status` enum('passed','failed','studying','debt') DEFAULT 'studying',
  `updated_at` timestamp NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `student_id` (`student_id`),
  KEY `course_id` (`course_id`),
  KEY `section_id` (`section_id`),
  CONSTRAINT `academic_results_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  CONSTRAINT `academic_results_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
  CONSTRAINT `academic_results_ibfk_3` FOREIGN KEY (`section_id`) REFERENCES `sections` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `academic_results` WRITE;
/*!40000 ALTER TABLE `academic_results` DISABLE KEYS */;
INSERT INTO `academic_results` VALUES (1,1,1,8,8.50,'passed','2026-09-20 03:00:00'),(2,1,2,9,7.80,'passed','2026-09-20 03:05:00'),(3,1,4,NULL,7.00,'passed','2026-09-20 03:10:00'),(4,2,1,8,5.50,'passed','2026-09-20 03:15:00'),(5,2,2,NULL,3.20,'failed','2026-09-20 03:20:00'),(6,3,1,NULL,6.00,'passed','2026-09-20 03:25:00'),(7,3,2,NULL,8.00,'passed','2026-09-20 03:30:00'),(8,3,3,NULL,7.00,'passed','2026-09-20 03:35:00'),(9,4,1,NULL,4.00,'passed','2026-09-20 03:40:00'),(10,5,3,NULL,7.50,'passed','2026-09-20 03:45:00');
/*!40000 ALTER TABLE `academic_results` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `courses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `course_code` varchar(50) NOT NULL,
  `course_name` varchar(255) NOT NULL,
  `credits` int NOT NULL,
  `description` text,
  `is_public` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `course_code` (`course_code`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` VALUES (1,'INT001','Lập trình C/C++',3,'Môn học nhập môn lập trình',1),(2,'INT1306','Cấu trúc dữ liệu và giải thuật',3,'Cấu trúc dữ liệu, độ phức tạp thuật toán',1),(3,'INT1307','Cơ sở dữ liệu',3,'Mô hình quan hệ, SQL, thiết kế cơ sở dữ liệu',1),(4,'INT1308','Lập trình hướng đối tượng',3,'Lập trình hướng đối tượng với Java',1),(5,'INT2203','Lập trình Java',3,'Lập trình ứng dụng với Java và Spring',1),(6,'INT2204','Lập trình Web',3,'Xây dựng ứng dụng web với React và Spring Boot',1),(7,'INT3306','Phát triển ứng dụng di động',3,'Lập trình ứng dụng trên Android',1);
/*!40000 ALTER TABLE `courses` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enrollments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `section_id` int NOT NULL,
  `registered_at` timestamp NULL DEFAULT (now()),
  `status` varchar(255) DEFAULT 'registered',
  PRIMARY KEY (`id`),
  KEY `student_id` (`student_id`),
  KEY `section_id` (`section_id`),
  CONSTRAINT `enrollments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  CONSTRAINT `enrollments_ibfk_2` FOREIGN KEY (`section_id`) REFERENCES `sections` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `enrollments` WRITE;
/*!40000 ALTER TABLE `enrollments` DISABLE KEYS */;
INSERT INTO `enrollments` VALUES (1,1,2,'2026-12-02 02:00:00','registered'),(2,1,3,'2026-12-02 02:02:00','registered'),(3,2,1,'2026-12-02 02:05:00','registered'),(4,3,4,'2026-12-03 03:00:00','registered'),(5,4,7,'2026-12-03 03:15:00','registered'),(6,5,1,'2026-12-04 07:00:00','registered');
/*!40000 ALTER TABLE `enrollments` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `lecturers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lecturers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `lecturer_code` varchar(50) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `department` varchar(100) DEFAULT NULL,
  `is_public` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `lecturer_code` (`lecturer_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `lecturers` WRITE;
/*!40000 ALTER TABLE `lecturers` DISABLE KEYS */;
INSERT INTO `lecturers` VALUES (1,'GV001','Nguyễn Văn An','nguyenvana@ptit.edu.vn','Công nghệ thông tin',1),(2,'GV002','Trần Thị Mai','tranthimai@ptit.edu.vn','Công nghệ phần mềm',1),(3,'GV003','Lê Quang Huy','lequanghuy@ptit.edu.vn','Hệ thống thông tin',1),(4,'GV004','Phạm Thu Trang','phamthutrang@ptit.edu.vn','An toàn thông tin',1),(5,'GV005','Hoàng Đức Anh','hoangducanh@ptit.edu.vn','Khoa học máy tính',1);
/*!40000 ALTER TABLE `lecturers` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `major_courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `major_courses` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `major_id` int NOT NULL,
  `course_id` int NOT NULL,
  `course_type` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `major_id` (`major_id`),
  KEY `course_id` (`course_id`),
  CONSTRAINT `major_courses_ibfk_1` FOREIGN KEY (`major_id`) REFERENCES `majors` (`id`),
  CONSTRAINT `major_courses_ibfk_2` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `major_courses` WRITE;
/*!40000 ALTER TABLE `major_courses` DISABLE KEYS */;
INSERT INTO `major_courses` VALUES (1,1,1,'mandatory'),(2,1,2,'mandatory'),(3,1,3,'mandatory'),(4,1,4,'mandatory'),(5,1,5,'mandatory'),(6,1,6,'mandatory'),(7,1,7,'elective'),(8,2,1,'mandatory'),(9,2,2,'mandatory'),(10,2,3,'mandatory'),(11,2,5,'elective'),(12,3,1,'mandatory'),(13,3,3,'mandatory'),(14,3,6,'mandatory'),(15,3,2,'elective'),(16,4,1,'mandatory'),(17,4,2,'mandatory'),(18,4,4,'mandatory'),(19,4,5,'mandatory'),(20,4,6,'mandatory'),(21,5,1,'mandatory'),(22,5,6,'mandatory'),(23,5,3,'elective');
/*!40000 ALTER TABLE `major_courses` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `majors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `majors` (
  `id` int NOT NULL AUTO_INCREMENT,
  `major_code` varchar(255) NOT NULL,
  `major_name` varchar(255) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `is_public` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `major_code` (`major_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `majors` WRITE;
/*!40000 ALTER TABLE `majors` DISABLE KEYS */;
INSERT INTO `majors` VALUES (1,'CNTT','Công nghệ thông tin','Chương trình chuẩn ngành Công nghệ thông tin',1),(2,'ATTT','An toàn thông tin','An ninh mạng và bảo mật hệ thống',1),(3,'HTTT','Hệ thống thông tin','Quản trị và phân tích hệ thống thông tin',1),(4,'KTPM','Kỹ thuật phần mềm','Phát triển và kiểm thử phần mềm',1),(5,'TMDT','Thương mại điện tử','Kinh doanh và công nghệ thương mại điện tử',1);
/*!40000 ALTER TABLE `majors` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `prerequisites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prerequisites` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `course_id` int NOT NULL,
  `prerequisite_course_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_course_prerequisite` (`course_id`,`prerequisite_course_id`),
  UNIQUE KEY `UK74ayvmqdruprxmk7n170elmpu` (`course_id`,`prerequisite_course_id`),
  KEY `prerequisite_course_id` (`prerequisite_course_id`),
  CONSTRAINT `prerequisites_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
  CONSTRAINT `prerequisites_ibfk_2` FOREIGN KEY (`prerequisite_course_id`) REFERENCES `courses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `prerequisites` WRITE;
/*!40000 ALTER TABLE `prerequisites` DISABLE KEYS */;
INSERT INTO `prerequisites` VALUES (1,2,1),(2,3,2),(3,4,1),(4,5,4),(5,6,3);
/*!40000 ALTER TABLE `prerequisites` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_name` varchar(100) NOT NULL,
  `capacity` int NOT NULL,
  `is_public` int NOT NULL,
  `building` varchar(100) DEFAULT NULL,
  `room_code` varchar(50) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `room_name` (`room_name`),
  UNIQUE KEY `room_code` (`room_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
INSERT INTO `rooms` VALUES (1,'Phòng máy thực hành 01',60,1,'Tòa nhà A','A101'),(2,'Phòng máy thực hành 02',50,1,'Tòa nhà A','A102'),(3,'Giảng đường B201',80,1,'Tòa nhà B','B201'),(4,'Giảng đường B202',80,1,'Tòa nhà B','B202'),(5,'Phòng học C301',40,1,'Tòa nhà C','C301');
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `schedules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schedules` (
  `id` int NOT NULL AUTO_INCREMENT,
  `section_id` int NOT NULL,
  `day_of_week` tinyint NOT NULL,
  `start_period` tinyint NOT NULL,
  `end_period` tinyint NOT NULL,
  `room_id` int NOT NULL,
  `start_week` tinyint NOT NULL DEFAULT '1',
  `end_week` tinyint NOT NULL DEFAULT '15',
  `is_public` tinyint DEFAULT '1',
  PRIMARY KEY (`id`),
  KEY `section_id` (`section_id`),
  KEY `room_id` (`room_id`),
  CONSTRAINT `schedules_ibfk_1` FOREIGN KEY (`section_id`) REFERENCES `sections` (`id`),
  CONSTRAINT `schedules_ibfk_2` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `schedules` WRITE;
/*!40000 ALTER TABLE `schedules` DISABLE KEYS */;
INSERT INTO `schedules` VALUES (1,1,3,1,3,1,1,15,1),(2,2,4,4,6,2,1,15,1),(3,3,5,1,3,3,1,15,1),(4,4,2,1,3,4,1,15,1),(5,5,6,4,6,5,1,15,1),(6,6,2,4,6,5,1,15,1),(7,7,4,1,3,3,1,15,1),(8,8,3,1,3,2,1,15,0),(9,9,4,4,6,1,1,15,0);
/*!40000 ALTER TABLE `schedules` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `sections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sections` (
  `id` int NOT NULL AUTO_INCREMENT,
  `section_code` varchar(255) NOT NULL,
  `course_id` int NOT NULL,
  `semester_id` int NOT NULL,
  `lecturer_id` int NOT NULL,
  `max_capacity` int NOT NULL,
  `current_enrollment` int DEFAULT '0',
  `status` varchar(255) NOT NULL,
  `is_public` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `section_code` (`section_code`),
  KEY `course_id` (`course_id`),
  KEY `semester_id` (`semester_id`),
  KEY `lecturer_id` (`lecturer_id`),
  CONSTRAINT `sections_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
  CONSTRAINT `sections_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `semesters` (`id`),
  CONSTRAINT `sections_ibfk_3` FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `sections` WRITE;
/*!40000 ALTER TABLE `sections` DISABLE KEYS */;
INSERT INTO `sections` VALUES (1,'INT1306-01',2,4,1,40,2,'open',1),(2,'INT1307-01',3,4,2,40,1,'open',1),(3,'INT2203-01',5,4,3,35,1,'open',1),(4,'INT2204-01',6,4,4,45,1,'open',1),(5,'INT2204-02',6,4,5,45,0,'open',1),(6,'INT001-01',1,4,1,50,0,'open',1),(7,'INT1308-01',4,4,2,40,1,'open',1),(8,'INT001-02',1,3,1,50,0,'closed',1),(9,'INT1306-02',2,3,2,45,0,'closed',1);
/*!40000 ALTER TABLE `sections` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `semesters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `semesters` (
  `id` int NOT NULL AUTO_INCREMENT,
  `semester_code` varchar(50) NOT NULL,
  `semester_name` varchar(100) NOT NULL,
  `is_registration_open` tinyint DEFAULT '0',
  `is_public` int NOT NULL,
  `end_date` date NOT NULL,
  `is_active` int NOT NULL,
  `registration_end` datetime DEFAULT NULL,
  `registration_start` datetime DEFAULT NULL,
  `start_date` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `semester_code` (`semester_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `semesters` WRITE;
/*!40000 ALTER TABLE `semesters` DISABLE KEYS */;
INSERT INTO `semesters` VALUES (1,'HK1_2025_2026','Học kỳ 1 năm học 2025 - 2026',0,1,'2026-01-18',0,'2025-09-05 17:00:00','2025-08-25 08:00:00','2025-09-08'),(2,'HK2_2025_2026','Học kỳ 2 năm học 2025 - 2026',0,1,'2026-06-14',0,'2026-01-25 17:00:00','2026-01-12 08:00:00','2026-02-02'),(3,'HK1_2026_2027','Học kỳ 1 năm học 2026 - 2027',0,1,'2027-01-20',0,'2026-09-05 17:00:00','2026-08-24 08:00:00','2026-09-07'),(4,'HK2_2026_2027','Học kỳ 2 năm học 2026 - 2027',1,1,'2027-06-30',1,'2027-02-14 23:59:00','2026-12-01 08:00:00','2027-02-15'),(5,'HK_HE_2026_2027','Học kỳ hè năm học 2026 - 2027',0,1,'2027-08-15',0,'2027-06-20 17:00:00','2027-06-07 08:00:00','2027-07-05');
/*!40000 ALTER TABLE `semesters` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `students`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `students` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `student_code` varchar(255) NOT NULL,
  `major_id` int NOT NULL,
  `academic_status` varchar(255) DEFAULT NULL,
  `is_public` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  UNIQUE KEY `student_code` (`student_code`),
  KEY `major_id` (`major_id`),
  CONSTRAINT `students_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  CONSTRAINT `students_ibfk_2` FOREIGN KEY (`major_id`) REFERENCES `majors` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `students` WRITE;
/*!40000 ALTER TABLE `students` DISABLE KEYS */;
INSERT INTO `students` VALUES (1,3,'SV2026001',1,'studying',1),(2,4,'SV2026002',2,'studying',1),(3,5,'SV2026003',1,'studying',1),(4,6,'SV2026004',4,'studying',1),(5,7,'SV2026005',3,'studying',1);
/*!40000 ALTER TABLE `students` ENABLE KEYS */;
UNLOCK TABLES;
DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) NOT NULL,
  `role` varchar(255) NOT NULL,
  `status` varchar(255) NOT NULL,
  `is_public` int NOT NULL,
  `last_login` datetime DEFAULT NULL,
  `refresh_token` varchar(255) DEFAULT NULL,
  `refresh_token_expiry` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `phone` (`phone`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin001','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Nguyễn Văn Khang','quantrivien001@gmail.com','0912345678','admin','active',1,'2026-12-10 08:15:00',NULL,NULL,'2026-11-02 00:14:21'),(2,'admin002','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Lê Đức Vân Phong','phong.ldvp@ptit.edu.vn','0912345679','admin','active',1,'2026-12-11 07:30:00',NULL,NULL,'2026-11-02 00:20:00'),(3,'SV2026001','$2a$10$vPg9p1KqMywwTcZbJJquS.EeOVi9FQ81CojDDe2nMdqRiZ7cLrMdy','Nguyễn Văn Tuấn','nguyenvantuan@gmail.com','0912355678','student','active',1,'2026-12-12 00:55:53','6c40af30-1b59-4fce-97bb-d40218ff7f8e','2026-12-19 00:55:53','2026-11-04 18:22:57'),(4,'SV2026002','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Trần Thị Bình','tranbinh001@gmail.com','0991237866','student','active',1,'2026-12-09 20:10:00',NULL,NULL,'2026-11-04 18:30:00'),(5,'SV2026003','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Lê Hoàng Nam','lehoangnam@gmail.com','0987654321','student','active',1,'2026-12-08 09:00:00',NULL,NULL,'2026-11-04 19:00:00'),(6,'SV2026004','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Phạm Minh Anh','phamminhanh@gmail.com','0901122334','student','active',1,NULL,NULL,NULL,'2026-11-05 20:00:00'),(7,'SV2026005','$2b$10$bNr0./Q2eXkee.uA.ISxT./9QXGbg8OmS3HwEUokG4KfRkZqEB5p2','Đỗ Thu Hà','dothuha@gmail.com','0933445566','student','locked',1,'2026-11-20 10:00:00',NULL,NULL,'2026-11-05 21:00:00');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

