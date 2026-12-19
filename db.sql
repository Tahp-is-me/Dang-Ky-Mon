-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: course
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `academic_results`
--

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

--
-- Dumping data for table `academic_results`
--

LOCK TABLES `academic_results` WRITE;
/*!40000 ALTER TABLE `academic_results` DISABLE KEYS */;
INSERT INTO `academic_results` VALUES (1,1,3,3,NULL,'studying','2026-12-14 07:42:00'),(2,1,7,6,NULL,'studying','2026-12-14 07:42:00'),(3,3,4,4,NULL,'studying','2026-12-14 07:42:00'),(4,4,5,5,NULL,'studying','2026-12-14 07:42:00'),(5,1,1,9,8.50,'passed','2026-12-14 07:42:00'),(6,3,1,9,4.00,'failed','2026-12-14 07:42:00'),(7,4,2,10,0.00,'debt','2026-12-14 07:42:00'),(8,4,3,3,7.50,'passed','2026-12-14 07:42:00'),(9,2,3,7,10.00,'passed','2026-12-14 07:42:00'),(10,3,3,7,3.00,'failed','2026-12-14 07:42:00');
/*!40000 ALTER TABLE `academic_results` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `courses`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `courses`
--

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` VALUES (1,'INT001','Lap trinh C/C++',3,'Mon hoc nhap mon lap trinh',1),(2,'INT1306','Cấu trúc dữ liệu và giải thuật',3,NULL,1),(3,'INT1307','Cơ sở dữ liệu',3,'Thiết kế và truy vấn cơ sở dữ liệu quan hệ',1),(4,'INT1308','Lập trình hướng đối tượng',3,'Lập trình OOP với Java',1),(5,'INT1309','Mạng máy tính',3,NULL,1),(6,'INT1310','Hệ điều hành',3,'Quản lý tiến trình, bộ nhớ, tệp tin',1),(7,'MAT1101','Giải tích 1',4,'Môn 4 tín chỉ để test credits',1),(8,'INT1311','Kỹ thuật phần mềm',3,NULL,1),(9,'INT1312','Trí tuệ nhân tạo',3,'Nhập môn AI',1),(10,'INT9999','Môn học ẩn',2,'Môn để test is_public = 0',0),(11,'CRS001','Tiếng Anh Course 1',3,'',1),(12,'CRS002','Tiếng Anh Course 2',3,'',1),(13,'CRS003','Tiếng Anh Course 3',3,'',1);
/*!40000 ALTER TABLE `courses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enrollments`
--

DROP TABLE IF EXISTS `enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enrollments` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `student_id` int NOT NULL,
  `section_id` int NOT NULL,
  `registered_at` timestamp NULL DEFAULT (now()),
  `status` enum('registered','cancelled','completed') DEFAULT 'registered',
  PRIMARY KEY (`id`),
  KEY `student_id` (`student_id`),
  KEY `section_id` (`section_id`),
  CONSTRAINT `enrollments_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  CONSTRAINT `enrollments_ibfk_2` FOREIGN KEY (`section_id`) REFERENCES `sections` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enrollments`
--

LOCK TABLES `enrollments` WRITE;
/*!40000 ALTER TABLE `enrollments` DISABLE KEYS */;
INSERT INTO `enrollments` VALUES (1,1,3,'2026-08-26 01:00:00','registered'),(2,1,6,'2026-08-26 01:05:00','cancelled'),(3,2,7,'2026-08-27 02:10:00','completed'),(4,3,7,'2026-08-27 02:20:00','completed'),(5,3,4,'2026-08-27 02:30:00','registered'),(6,4,5,'2026-08-28 03:00:00','registered'),(7,4,3,'2026-08-28 03:05:00','completed'),(8,1,9,'2026-02-03 01:00:00','completed'),(9,3,9,'2026-02-03 01:20:00','completed'),(10,4,10,'2025-08-30 01:30:00','completed'),(11,1,10,'2026-12-18 18:46:22','cancelled');
/*!40000 ALTER TABLE `enrollments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lecturers`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lecturers`
--

LOCK TABLES `lecturers` WRITE;
/*!40000 ALTER TABLE `lecturers` DISABLE KEYS */;
INSERT INTO `lecturers` VALUES (1,'GV001','Nguyen Van A','nguyenvana@gmail.com','Cong nghe thong tin',1),(2,'GV002','Trần Thị B','tranthib@gmail.com','Công nghệ thông tin',1),(3,'GV003','Lê Văn C','levanc@gmail.com','Công nghệ thông tin',1),(4,'GV004','Phạm Thị D',NULL,'Mạng máy tính và truyền thông dữ liệu',1),(5,'GV005','Hoàng Văn E','hoangvane@gmail.com','Công nghệ thông tin',1),(6,'GV006','Vũ Thị F','vuthif@gmail.com','Trí tuệ nhân tạo',1),(7,'GV007','Đặng Văn G','dangvang@gmail.com','Hệ thống thông tin',1),(8,'GV008','Bùi Thị H','buithih@gmail.com','Khoa học máy tính',1),(9,'GV009','Ngô Văn I',NULL,'Điện tử viễn thông',1),(10,'GV010','Đỗ Thị K','dothik@gmail.com','Điện tử viễn thông',0),(11,'GV011','Cao Thị Khoa','khoa@gmail.com','Tiếng Anh',1),(12,'GV012','Trương Mỹ Lan','mylan@gmail.com','Văn Phòng',1);
/*!40000 ALTER TABLE `lecturers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `major_courses`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `major_courses`
--

LOCK TABLES `major_courses` WRITE;
/*!40000 ALTER TABLE `major_courses` DISABLE KEYS */;
INSERT INTO `major_courses` VALUES (1,1,1,'mandatory'),(2,1,2,'mandatory'),(3,1,3,'mandatory'),(4,1,4,'mandatory'),(5,1,5,'mandatory'),(6,1,6,'mandatory'),(7,2,1,'mandatory'),(8,2,7,'mandatory'),(9,3,3,'mandatory'),(10,4,8,'mandatory');
/*!40000 ALTER TABLE `major_courses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `majors`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `majors`
--

LOCK TABLES `majors` WRITE;
/*!40000 ALTER TABLE `majors` DISABLE KEYS */;
INSERT INTO `majors` VALUES (1,'CNTT','Công nghệ thông tin CLC','Chương trình nâng cao',1),(2,'KHMT','Khoa học máy tính','Chương trình đại trà',1),(3,'HTTT','Hệ thống thông tin',NULL,1),(4,'KTPM','Kỹ thuật phần mềm','Chương trình đại trà',1),(5,'MMT','Mạng máy tính và truyền thông dữ liệu',NULL,1),(6,'TTNT','Trí tuệ nhân tạo','Chương trình mới',1),(7,'DPT','Công nghệ đa phương tiện',NULL,1),(8,'TMDT','Thương mại điện tử',NULL,1),(9,'VT','Điện tử viễn thông','Chương trình đại trà',1),(10,'ATTT','An toàn thông tin','',1),(11,'TA001','Tiếng Anh','',0);
/*!40000 ALTER TABLE `majors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prerequisites`
--

DROP TABLE IF EXISTS `prerequisites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prerequisites` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `course_id` int NOT NULL,
  `prerequisite_course_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK74ayvmqdruprxmk7n170elmpu` (`course_id`,`prerequisite_course_id`),
  KEY `prerequisite_course_id` (`prerequisite_course_id`),
  CONSTRAINT `prerequisites_ibfk_1` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
  CONSTRAINT `prerequisites_ibfk_2` FOREIGN KEY (`prerequisite_course_id`) REFERENCES `courses` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prerequisites`
--

LOCK TABLES `prerequisites` WRITE;
/*!40000 ALTER TABLE `prerequisites` DISABLE KEYS */;
INSERT INTO `prerequisites` VALUES (12,12,11),(13,13,12);
/*!40000 ALTER TABLE `prerequisites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rooms`
--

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
  UNIQUE KEY `UKejc4trkinbxtajwetru2o8kdo` (`room_code`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rooms`
--

LOCK TABLES `rooms` WRITE;
/*!40000 ALTER TABLE `rooms` DISABLE KEYS */;
INSERT INTO `rooms` VALUES (1,'Phong may thuc hanh 01',60,1,'Toa nha A','A101'),(2,'Phòng lý thuyết 201',80,1,'Tòa nhà A','A201'),(3,'Phòng máy thực hành 02',40,1,'Tòa nhà B','B102'),(4,'Giảng đường lớn',200,1,'Tòa nhà C','C301'),(5,'Phòng lý thuyết 102',60,1,'Tòa nhà A','A102'),(6,'Phòng máy thực hành 03',50,1,'Tòa nhà B','B101'),(7,'Giảng đường 1',150,1,'Tòa nhà C','C101'),(8,'Giảng đường 2',150,1,'Tòa nhà C','C102'),(9,'Phòng seminar',25,1,'Tòa nhà D','D101'),(10,'Phòng đang bảo trì',30,0,'Tòa nhà B','B201');
/*!40000 ALTER TABLE `rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schedules`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schedules`
--

LOCK TABLES `schedules` WRITE;
/*!40000 ALTER TABLE `schedules` DISABLE KEYS */;
INSERT INTO `schedules` VALUES (1,1,2,1,3,1,1,15,1),(2,2,3,1,3,3,1,15,1),(3,3,2,7,9,2,1,15,1),(4,4,2,7,9,3,1,15,1),(5,5,4,1,3,2,1,15,1),(6,6,5,1,4,4,1,15,1),(7,7,6,1,3,5,1,15,1),(8,8,6,7,9,1,1,15,1),(9,9,3,4,6,1,1,15,1),(10,10,4,7,9,6,1,15,1);
/*!40000 ALTER TABLE `schedules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sections`
--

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
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sections`
--

LOCK TABLES `sections` WRITE;
/*!40000 ALTER TABLE `sections` DISABLE KEYS */;
INSERT INTO `sections` VALUES (1,'INT1306-01',2,1,1,50,0,'open',1),(2,'INT001-01',1,1,1,60,0,'open',1),(3,'INT1307-01',3,1,2,40,1,'open',1),(4,'INT1308-01',4,1,3,40,1,'open',1),(5,'INT1309-01',5,1,4,2,1,'open',1),(6,'MAT1101-01',7,1,3,2,0,'open',1),(7,'INT1307-02',3,1,5,2,2,'closed',1),(8,'INT1310-01',6,1,1,40,0,'open',1),(9,'INT001-P01',1,1,1,60,2,'open',1),(10,'INT1306-P01',2,1,2,50,1,'open',1),(11,'BAS001',11,1,11,40,0,'open',1);
/*!40000 ALTER TABLE `sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `semesters`
--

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
  `registration_end` datetime(6) DEFAULT NULL,
  `registration_start` datetime(6) DEFAULT NULL,
  `start_date` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `semester_code` (`semester_code`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `semesters`
--

LOCK TABLES `semesters` WRITE;
/*!40000 ALTER TABLE `semesters` DISABLE KEYS */;
INSERT INTO `semesters` VALUES (1,'HK1_2026_2027','Học kỳ 1 năm học 2026 - 2027',1,1,'2027-01-20',1,'2026-12-20 16:59:59.000000','2026-08-25 01:00:00.000000','2026-09-07'),(2,'HK2_2026_2027','Học kỳ 2 năm học 2026 - 2027',0,1,'2027-06-30',0,'2027-02-14 16:59:59.000000','2027-02-01 01:00:00.000000','2027-02-15'),(3,'HK1_2025_2026','Học kỳ 1 năm học 2025 - 2026',0,1,'2026-01-18',0,'2025-09-06 16:59:59.000000','2025-08-25 01:00:00.000000','2025-09-08'),(4,'HK2_2025_2026','Học kỳ 2 năm học 2025 - 2026',0,1,'2026-06-30',0,'2026-02-14 16:59:59.000000','2026-02-01 01:00:00.000000','2026-02-16'),(5,'HK1_2027_2028','Học kỳ 1 năm học 2027 - 2028',0,1,'2028-01-16',0,'2027-09-04 16:59:59.000000','2027-08-25 01:00:00.000000','2027-09-06');
/*!40000 ALTER TABLE `semesters` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `students`
--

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

--
-- Dumping data for table `students`
--

LOCK TABLES `students` WRITE;
/*!40000 ALTER TABLE `students` DISABLE KEYS */;
INSERT INTO `students` VALUES (1,3,'SV2026001',1,'studying',1),(2,4,'SV2026002',1,'studying',1),(3,5,'SV2026003',1,'studying',1),(4,6,'SV2026004',2,'studying',1),(5,7,'SV2026005',6,'studying',1);
/*!40000 ALTER TABLE `students` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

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

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin001','$2a$10$BLL/8BJPen/lFsCzr4HQg.LWg3vUFcESzdQ0o9M/0PR9b0F5/deyO','Nguyen Van Khang','quantrivien001@gmail.com','0912345678','admin','active',1,'2026-11-02 07:42:11','32beb9fb-9ee1-42f1-8a5f-92eb29891133','2026-11-09 07:42:11','2026-11-02 07:14:21'),(2,'student001','$2a$10$hJpt78.nJEVmVwveSDlKSu3S3Xc16tiHOKaYTW8rUnfbnH8PMax2a','Trần Thị Bình','tranbinh001@gmail.com','0991237866','student','locked',1,'2026-11-02 07:48:35','e5fba17d-fcd7-49ac-b6eb-6f3e52116df4','2026-11-09 07:48:35','2026-11-02 07:38:57'),(3,'SV2026001','$2a$10$Ep7JbQQoinruJHe0EboO3esPUQBDHYMRmm20rISsSaiA2NTJE4ayq','Nguyen Van Tuan','nguyenvantuan@gmail.com','0912355678','student','active',1,NULL,NULL,NULL,'2026-11-05 01:22:57'),(4,'SV2026002','$2a$10$1Cb8qLrR6kkq4MfNYfLDgO3oZJk8L7xAtVOQ0EVmDBVpxKiyQGNda','Nguyễn Văn Test','sv202602@example.com','0987654321','student','active',1,NULL,NULL,NULL,'2026-12-11 23:54:52'),(5,'SV2026003','$2a$10$y9ReB/ZnQEt/FrTZSNom.OV6pHuQ2cL4FN.CazM.tXB7Pe.YdXBIi','Lê Minh Cường','leminhcuong@gmail.com','0901000004','student','active',1,NULL,NULL,NULL,'2026-12-10 01:00:00'),(6,'SV2026004','$2a$10$y9ReB/ZnQEt/FrTZSNom.OV6pHuQ2cL4FN.CazM.tXB7Pe.YdXBIi','Phạm Thu Hà','phamthuha@gmail.com','0901000005','student','active',1,NULL,NULL,NULL,'2026-12-10 01:05:00'),(7,'SV2026005','$2a$10$8VWmkVndnVwQX.yhbwLbTeCld1BUoFlt/tQQduDjl4SHjKTZSok8a','Bùi Văn Cơ','buivanco@gmail.com','0999222333','student','active',1,NULL,NULL,NULL,'2026-12-18 10:27:49');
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

-- Dump completed on 2026-12-19  9:13:08
